// Saison-Rückblick (Liga gesamt + pro Team), geschrieben von Claude, sobald die Saison vorbei ist
// (Finale entschieden). Läuft im grossen Dienstags-Sync (sync-espn.mjs) und schreibt
// data/season-recap.json:
//   { season, version, generatedAt, throughWeek, champion, headline, recap,
//     championStory: { id, name, headline, recap, motif, generatedAt },
//     teams: { [teamId]: { id, name, place, headline, recap, motif, generatedAt } } }
//
// Team-Texte: Zuerst gilt die von Hand geschriebene «Reise durch die Saison» aus data/season-stories.json
// (title, motif, text, end = [Sieg, Niederlage] im letzten Spiel, {eigene}/{gegner} = Punkte). Claude
// schreibt nur Teams, für die dort nichts steht. Diese Texte haben kein motif, daran erkennt die
// News-Seite, ob die Zeile mit der erfundenen Fankurve dazugehört.
//
// Auch der grosse Liga-Rückblick (league) und die Reise des Meisters (champion, eine Fassung je Finalist)
// stehen dort. {{finale}}, {{platz3}} usw. im Liga-Text werden nach dem letzten Spieltag durch den Baustein
// des Siegers aus league.parts ersetzt. Claude schreibt den Liga-Text nur, wenn dort nichts steht.
//
// Die Texte entstehen nur EINMAL pro Saison. Fehlt danach noch ein Teil (z.B. weil ein Claude-Call
// scheiterte oder das Guthaben leer war), holt der nächste Sync genau diesen Teil nach. Ein Bump von
// VERSION (oder SEASON_RECAP_FORCE=1) erzeugt alles neu.
//
// Lokal testen ohne API-Key:  node scripts/season-recap.mjs --print-prompts
// (baut die Fakten aus den aktuellen data/*.json, auch mitten in der Saison, und gibt die Prompts aus)

import { callClaude, championsNote } from './generate-recaps.mjs';
import { MANAGER_GENDER, managerLabel, splitHeadline as split, splitSentences, loadGags, plainRefs } from './text-tools.mjs';
import { loadArticles, refsForSeason } from './article-refs.mjs';
import { SEASON, readJsonSafe, writeJson, nowIso } from './espn-client.mjs';

const FILE = 'season-recap.json';
const STORIES_FILE = 'season-stories.json';
const VERSION = 1;
const CONCURRENCY = 3;
// Grosszügige Obergrenzen: die Länge steuert der Prompt, das Limit ist nur der Deckel. Wird es
// trotzdem erreicht, versucht callClaude() es automatisch kürzer noch einmal.
const LEAGUE_MAX_TOKENS = 16000;
const TEAM_MAX_TOKENS = 8000;

const round1 = (x) => Math.round((x || 0) * 10) / 10;
const f1 = (x) => round1(x).toFixed(1);

const LEAGUE_SYSTEM_PROMPT = `Du schreibst den grossen SAISON-RÜCKBLICK für die "Swiss League", eine private Fantasy-Football-Liga mit 10 Teams – im Stil eines reisserischen Sport-Boulevard-Jahresrückblicks: grosse Schlagzeilen-Sprache, Geschichten, Rekorde, Anekdoten, Schadenfreude und beissende Pointen. Das ist die Sonderausgabe zum Saisonende, sie darf lang und üppig sein.

FORM (exakt einhalten):
Zeile 1: Eine einzige knackige Schlagzeile für die ganze Saison (maximal 10 Wörter, OHNE Anführungszeichen, OHNE Punkt am Ende).
Dann eine Leerzeile.
Danach 6-9 Kapitel. Jedes Kapitel beginnt mit einer eigenen Zeile "### Zwischentitel" (reisserisch, kurz), danach 1-3 Absätze Fliesstext, Absätze durch Leerzeilen getrennt.
Pflicht-Kapitel (Reihenfolge frei, Titel frei): der Meister-Weg und das Finale, die grosse Enttäuschung der Saison, Rekorde & Kuriositäten (höchste/tiefste Punktzahl, grösste Klatsche, knappstes Spiel, Rekord-Einzelleistung), die Bank-Dramen (Punkte, die auf der Bank verrotteten, während das Spiel verloren ging), der Transfermarkt (Trade-Krone, Waiver-Wertung, schlimmster Deal) und ein Schlusskapitel mit einer Art Saison-Zeugnis oder Ausblick auf die Rache-Saison. Daneben 1-3 freie Kapitel zu den stärksten Storylines (Serien, Aufholjagden, Abstürze, Conference-Rennen, Fluch der Projektion …).
Länge: ungefähr 1000-1600 Wörter. Lieber eine Anekdote weniger als ein abgebrochener Schluss.

STIL: frech, schadenfroh, mitreissend, mit Boulevard-Vokabular ("Drama", "Sensation", "Blamage", "Show", "Krimi"). Der Spott zielt IMMER auf Fantasy-Entscheidungen und -Leistungen, nie persönlich auf die realen Menschen dahinter. Sprich Teams mit ihrem Teamnamen an; wenn du über die Person dahinter sprichst, nutze das angegebene Geschlecht (Managerin/sie bzw. Manager/er).

FAKTEN: Nutze NUR die gelieferten Fakten und Zahlen, erfinde keine Spiele, Spieler, Ergebnisse oder Statistiken. Pauschale Charakterisierungen müssen zur Bilanz passen. Keine technischen Begriffe wie "Datensatz", "Snapshot" oder "Netto-Bilanz". Schreib NUR Schlagzeile + Leerzeile + Kapitel, keine Einleitung wie "Hier ist der Rückblick".`;

const TEAM_SYSTEM_PROMPT = `Du schreibst den persönlichen SAISON-RÜCKBLICK EINES Teams der "Swiss League", einer privaten Fantasy-Football-Liga – im Stil einer reisserischen Sport-Boulevard-Reportage: die individuelle Reise dieses Teams durch die Saison, mit niederschmetternden Niederlagen, Aufbäumen gegen stärkere Gegner, peinlichen Klatschen gegen Schwächere, Serien, Wendepunkten, Helden und Totalausfällen.

FORM (exakt einhalten):
Zeile 1: Eine einzige knackige Schlagzeile über die Saison DIESES Teams (maximal 10 Wörter, OHNE Anführungszeichen, OHNE Punkt am Ende).
Dann eine Leerzeile.
Danach 5-7 Absätze Fliesstext (durch Leerzeilen getrennt), chronologisch oder als Spannungsbogen erzählt: Saisonstart, Wendepunkte, die bitterste Niederlage, der schönste Sieg (gern gegen ein stärkeres Team), die peinlichste Pleite (gern gegen ein schwächeres Team), Helden und Enttäuschungen im Kader, Transfers, Playoffs/Platzierung, und ein bissiges Schluss-Zeugnis.
Länge: ungefähr 450-700 Wörter.

STIL: bissig, witzig, mitreissend, spannend, mit Boulevard-Vokabular. Der Spott zielt IMMER auf Fantasy-Entscheidungen und -Leistungen, nie persönlich auf die reale Person. Sprich über die Person dahinter mit dem angegebenen Geschlecht (Managerin/sie bzw. Manager/er) – nie falsch gendern.

FAKTEN: Nutze NUR die gelieferten Fakten und Zahlen, erfinde keine Spiele, Spieler oder Ergebnisse. "Stärker"/"schwächer" bezieht sich auf die Endbilanz des Gegners, wie angegeben. Keine technischen Begriffe wie "Datensatz" oder "Netto-Bilanz". Schreib NUR Schlagzeile + Leerzeile + Fliesstext.`;

// ---------- Fakten ----------

function decided(g) { return g && (g.winner === 'HOME' || g.winner === 'AWAY' || g.winner === 'TIE'); }

function sideOf(g, teamId) {
  if (g.homeId === teamId) return { pts: g.homeScore, oppId: g.awayId, oppName: g.awayName, oppPts: g.awayScore, won: g.winner === 'HOME', tie: g.winner === 'TIE' };
  if (g.awayId === teamId) return { pts: g.awayScore, oppId: g.homeId, oppName: g.homeName, oppPts: g.homeScore, won: g.winner === 'AWAY', tie: g.winner === 'TIE' };
  return null;
}

function bracketGames(bracket) {
  const out = [];
  const add = (m) => { if (m && m.teamA && m.teamB) out.push(m); };
  const cb = bracket?.champBracket || {};
  ['semiA', 'semiB', 'final', 'thirdPlace'].forEach((k) => add(cb[k]));
  Object.values(bracket?.consBracket || {}).forEach(add);
  return out;
}

// Endplatzierung 1-10: Finale/Platz-3-Spiel/Platzierungsspiele, sonst Seed.
export function finalPlacements(bracket) {
  const place = {};
  (bracket?.seeds || []).forEach((s) => { place[s.id] = s.seed; });
  const set = (m, hi, lo) => {
    if (!m || !m.winner || !m.teamA || !m.teamB) return;
    const w = m.winner === 'A' ? m.teamA : m.teamB;
    const l = m.winner === 'A' ? m.teamB : m.teamA;
    place[w.id] = hi; place[l.id] = lo;
  };
  const cb = bracket?.champBracket || {};
  set(cb.final, 1, 2);
  set(cb.thirdPlace, 3, 4);
  const cons = bracket?.consBracket || {};
  set(cons.place56, 5, 6);
  set(cons.place78, 7, 8);
  set(cons.place910, 9, 10);
  return place;
}

export function isSeasonOver(bracket) {
  return !!bracket?.champBracket?.final?.winner;
}

/**
 * Baut alle Fakten für Liga- und Team-Rückblick aus den Sync-Daten.
 * @param {object} d - { scoreboard, standings, confSnapshot, bracket, seasonStats, lineups, analyses, weekRecaps, gameRecaps, leagueHistory, teamNames, playerName }
 */
export function buildSeasonFacts(d) {
  const { scoreboard, standings, confSnapshot, bracket, seasonStats, lineups, analyses, weekRecaps, gameRecaps, leagueHistory, teamNames, playerName, gags } = d;
  const teamIds = standings.map((s) => s.id);
  const standById = Object.fromEntries(standings.map((s) => [s.id, s]));
  const confById = Object.fromEntries((confSnapshot?.teams || []).map((t) => [t.id, t]));
  const seedById = Object.fromEntries((bracket?.seeds || []).map((s) => [s.id, s]));
  const place = finalPlacements(bracket);
  const name = (id) => teamNames[id] || standById[id]?.name || ('Team ' + id);
  const record = (id) => { const s = standById[id]; return s ? `${s.wins}-${s.losses}${s.ties ? '-' + s.ties : ''}` : '?'; };
  const playoffWeeks = new Set(bracketGames(bracket).map((m) => m.week));

  // Alle entschiedenen Spiele
  const games = [];
  scoreboard.forEach((wk) => (wk.games || []).forEach((g) => { if (decided(g)) games.push({ ...g, week: wk.week }); }));
  const regGames = games.filter((g) => !g.playoffTier && !playoffWeeks.has(g.week));
  const throughWeek = games.length ? Math.max(...games.map((g) => g.week)) : 0;

  // Rekorde
  const teamScores = [];
  games.forEach((g) => {
    teamScores.push({ id: g.homeId, pts: g.homeScore, opp: g.awayName, oppPts: g.awayScore, week: g.week, won: g.winner === 'HOME' });
    teamScores.push({ id: g.awayId, pts: g.awayScore, opp: g.homeName, oppPts: g.homeScore, week: g.week, won: g.winner === 'AWAY' });
  });
  const byPts = [...teamScores].sort((a, b) => b.pts - a.pts);
  const margins = games.map((g) => ({ g, m: Math.abs(g.homeScore - g.awayScore) }));
  const desc = (s) => `${name(s.id)} ${f1(s.pts)} gegen ${s.opp} (${f1(s.oppPts)}) in Woche ${s.week}`;
  const gameDesc = ({ g, m }) => {
    const homeWon = g.winner === 'HOME';
    const w = homeWon ? [g.homeName, g.homeScore] : [g.awayName, g.awayScore];
    const l = homeWon ? [g.awayName, g.awayScore] : [g.homeName, g.homeScore];
    return `Woche ${g.week}: ${w[0]} ${f1(w[1])} – ${f1(l[1])} ${l[0]} (Differenz ${f1(m)})`;
  };
  const records = {
    highest: byPts.slice(0, 3).map(desc),
    lowest: byPts.slice(-3).reverse().map(desc),
    blowouts: [...margins].sort((a, b) => b.m - a.m).slice(0, 3).map(gameDesc),
    closest: [...margins].sort((a, b) => a.m - b.m).slice(0, 3).map(gameDesc),
    highestLoss: teamScores.filter((s) => !s.won).sort((a, b) => b.pts - a.pts).slice(0, 2).map(desc),
    lowestWin: teamScores.filter((s) => s.won).sort((a, b) => a.pts - b.pts).slice(0, 2).map(desc),
    topPlayerWeeks: (seasonStats?.records?.topWeeklyPerformances || []).slice(0, 5)
      .map((p) => `${p.name} (${p.pos}, ${p.team}) ${f1(p.points)} Pkt in Woche ${p.week}`)
  };

  // Kader aus dem Lineup-Archiv: Punkte als Starter pro Team und Spieler, Bank-Dramen
  const starterPts = {}; // teamId -> pid -> {pts, weeks}
  const benchByTeamWeek = {}; // teamId -> week -> [{pid, pts}]
  Object.entries(lineups?.weeks || {}).forEach(([wk, map]) => {
    Object.entries(map).forEach(([pid, [tid, started, pts]]) => {
      if (started) {
        const t = (starterPts[tid] = starterPts[tid] || {});
        const p = (t[pid] = t[pid] || { pts: 0, weeks: 0 });
        p.pts += pts || 0; p.weeks += 1;
      } else if ((pts || 0) > 0) {
        ((benchByTeamWeek[tid] = benchByTeamWeek[tid] || {})[wk] = benchByTeamWeek[tid][wk] || []).push({ pid, pts });
      }
    });
  });
  const benchDramas = [];
  games.forEach((g) => {
    [g.homeId, g.awayId].forEach((tid) => {
      const s = sideOf(g, tid);
      if (!s || s.won || s.tie) return;
      const margin = s.oppPts - s.pts;
      const bench = (benchByTeamWeek[tid]?.[g.week] || []).sort((a, b) => b.pts - a.pts)[0];
      if (bench && bench.pts > margin) {
        benchDramas.push({ teamId: tid, week: g.week, text: `Woche ${g.week}: ${name(tid)} verliert ${f1(s.pts)}–${f1(s.oppPts)} gegen ${s.oppName}, während ${playerName(bench.pid)} mit ${f1(bench.pts)} Pkt auf der Bank sass (Rückstand nur ${f1(margin)})`, gap: bench.pts - margin });
      }
    });
  });
  benchDramas.sort((a, b) => b.gap - a.gap);

  const mvps = (tid, n) => Object.entries(starterPts[tid] || {})
    .sort((a, b) => b[1].pts - a[1].pts).slice(0, n)
    .map(([pid, p]) => `${playerName(pid)} ${f1(p.pts)} Pkt in ${p.weeks} Einsätzen`);

  // Transfers
  const tradeBal = Object.fromEntries((analyses?.tradeBalance || []).map((b) => [b.teamId ?? b.id, b]));
  const waiverBal = Object.fromEntries((analyses?.waiverBalance || []).map((b) => [b.teamId ?? b.id, b]));
  const signedPts = (x) => `${x >= 0 ? '+' : '−'}${f1(Math.abs(x))}`;
  const balLine = (b) => `${b.name}: im Schnitt ${signedPts(b.net / b.moves)} Pkt pro Transfer (${b.moves} ${b.moves === 1 ? 'Transfer' : 'Transfers'}, total ${signedPts(b.net)} Pkt${b.credit ? `, davon ${signedPts(b.credit)} gutgeschrieben` : ''})`;

  // Chronik aus den Wochen-Schlagzeilen
  const chronicle = Object.values(weekRecaps || {}).sort((a, b) => a.week - b.week)
    .map((w) => `Woche ${w.week}: ${String(w.headline || '').replace(/^Woche\s+\d+:\s*/i, '')}`);

  // Playoffs
  const playoffLines = bracketGames(bracket).filter((m) => m.winner).map((m) =>
    `${m.label} (Woche ${m.week}): ${m.teamA.name} ${f1(m.scoreA)} – ${f1(m.scoreB)} ${m.teamB.name} → Sieg ${m.winner === 'A' ? m.teamA.name : m.teamB.name}`);
  const champId = Object.keys(place).find((id) => place[id] === 1);

  // Pro Team
  const teams = {};
  teamIds.forEach((tid) => {
    const ss = seasonStats?.teams?.[tid] || {};
    const log = games.filter((g) => g.homeId === tid || g.awayId === tid).sort((a, b) => a.week - b.week).map((g) => {
      const s = sideOf(g, tid);
      const oppStand = standById[s.oppId];
      const own = standById[tid];
      const tags = [];
      const m = Math.abs(s.pts - s.oppPts);
      if (oppStand && own) {
        if (oppStand.wins >= own.wins + 3) tags.push('Gegner mit klar besserer Endbilanz');
        if (oppStand.wins <= own.wins - 3) tags.push('Gegner mit klar schlechterer Endbilanz');
      }
      if (m >= 40) tags.push(s.won ? 'Kantersieg' : 'Klatsche');
      else if (m < 5) tags.push('Krimi');
      if (playoffWeeks.has(g.week) || g.playoffTier) tags.push('Playoffs/Platzierung');
      return `W${g.week}: ${s.won ? 'S' : s.tie ? 'U' : 'N'} ${f1(s.pts)}–${f1(s.oppPts)} vs ${s.oppName} (Endbilanz ${record(s.oppId)})${tags.length ? ' [' + tags.join(', ') + ']' : ''}`;
    });
    const recapSnippets = Object.values(gameRecaps || {})
      .filter((r) => r.homeName === name(tid) || r.awayName === name(tid))
      .sort((a, b) => a.week - b.week)
      .map((r) => { const text = plainRefs(r.recap); const m = text.slice(60).search(/[a-zäöüß0-9]{3}[.!?]["“]?\s+[A-ZÄÖÜ"„]/); const first = m >= 0 ? text.slice(0, 60 + m + 4).trim() : text; return `W${r.week}: ${first.length > 240 ? first.slice(0, 240).replace(/\s+\S*$/, '') + ' …' : first}`; });
    const st = standById[tid] || {};
    teams[tid] = {
      id: tid,
      name: name(tid),
      gender: MANAGER_GENDER[name(tid)] || null,
      label: managerLabel(name(tid)),
      place: place[tid] || null,
      seed: seedById[tid]?.seed || null,
      qualTag: seedById[tid]?.qualTag || null,
      conf: confById[tid] ? `${confById[tid].conf} Platz ${confById[tid].rank}` : null,
      record: record(tid),
      pf: st.pointsFor, pa: st.pointsAgainst,
      pfRank: [...standings].sort((a, b) => b.pointsFor - a.pointsFor).findIndex((s) => s.id === tid) + 1,
      paRank: [...standings].sort((a, b) => b.pointsAgainst - a.pointsAgainst).findIndex((s) => s.id === tid) + 1,
      stats: ss,
      log,
      mvps: mvps(tid, 4),
      benchDramas: benchDramas.filter((b) => b.teamId === tid).slice(0, 3).map((b) => b.text),
      trade: tradeBal[tid] ? balLine(tradeBal[tid]) : null,
      waiver: waiverBal[tid] ? balLine(waiverBal[tid]) : null,
      recapSnippets,
      gags: (gags?.teams?.[name(tid)] || []).map((g) => g.gag)
    };
  });

  return {
    season: SEASON, throughWeek, seasonOver: isSeasonOver(bracket),
    champion: champId && isSeasonOver(bracket) ? name(Number(champId)) : null,
    placements: Object.entries(place).sort((a, b) => a[1] - b[1]).map(([id, p]) => `${p}. ${name(Number(id))}`),
    // Frühere Meister (ohne die laufende Saison), damit die Texte keine Titel erfinden.
    pastChampions: Object.entries(leagueHistory?.seasons || {})
      .filter(([y, x]) => Number(y) < Number(SEASON) && x.champion)
      .map(([y, x]) => ({ year: Number(y), team: x.champion })),
    regularSeasonGames: regGames.length,
    records, benchDramas: benchDramas.slice(0, 5).map((b) => b.text),
    chronicle, playoffLines,
    crown: analyses?.crown || null,
    tradeBalance: (analyses?.tradeBalance || []).map(balLine),
    waiverBalance: (analyses?.waiverBalance || []).slice(0, 4).map(balLine),
    waiverWorst: (analyses?.waiverBalance || []).slice(-2).map(balLine),
    teams
  };
}

/**
 * Setzt das passende Ende in eine geschriebene Saisonreise ein. null, solange das letzte Spiel des
 * Teams (Finale, Platz 3 oder Platzierungsspiel) nicht entschieden ist.
 */
export function finishStory(story, teamId, bracket) {
  const cb = bracket?.champBracket || {}, cons = bracket?.consBracket || {};
  const m = [cb.final, cb.thirdPlace, cons.place56, cons.place78, cons.place910]
    .find((x) => x?.teamA?.id === teamId || x?.teamB?.id === teamId);
  if (!story?.text || !story.end || !m || (m.winner !== 'A' && m.winner !== 'B')) return null;
  const isA = m.teamA.id === teamId;
  const end = story.end[(m.winner === 'A') === isA ? 0 : 1];
  const own = f1(isA ? m.scoreA : m.scoreB), opp = f1(isA ? m.scoreB : m.scoreA);
  return {
    place: finalPlacements(bracket)[teamId], headline: story.title, motif: story.motif,
    recap: `${story.text}\n\n${end}`.replaceAll('{eigene}', own).replaceAll('{gegner}', opp)
  };
}

// Platzhalter eines entschiedenen Spiels. {held} ist der beste Starter des Siegers.
function matchVars(m, lineupWeek, playerName) {
  if (!m || (m.winner !== 'A' && m.winner !== 'B')) return null;
  const isA = m.winner === 'A', team = isA ? m.teamA : m.teamB;
  const [win, lose] = isA ? [m.scoreA, m.scoreB] : [m.scoreB, m.scoreA];
  const top = Object.entries(lineupWeek || {}).filter(([, p]) => p[0] === team.id && p[1]).sort((a, b) => b[1][2] - a[1][2])[0];
  return { team, diff: win - lose, vars: { sieg: f1(win), niederlage: f1(lose), differenz: f1(win - lose), ...(top ? { held: playerName(top[0]), heldPunkte: f1(top[1][2]) } : {}) } };
}
// Setzt die Platzhalter ein. Ein Satz, für den ein Wert fehlt, fällt weg.
function fill(text, vars) {
  return text.split('\n').map((line) => (/\{\w+\}/.test(line)
    ? splitSentences(line).filter((s) => [...s.matchAll(/\{(\w+)\}/g)].every((m) => vars[m[1]] != null)).join(' ').replace(/\{(\w+)\}/g, (all, k) => vars[k])
    : line)).join('\n');
}
// Hat der letzte Spieltag einen Saisonrekord gebrochen, den der geschriebene Text nennt?
function lateRecords(parts, scoreboard, lineupWeek, week, teamNames, playerName) {
  const sides = [], margins = [];
  scoreboard.forEach((wk) => (wk.games || []).forEach((g) => {
    if (!decided(g)) return;
    sides.push({ week: wk.week, team: g.homeName, pts: g.homeScore }, { week: wk.week, team: g.awayName, pts: g.awayScore });
    margins.push({ week: wk.week, team: g.winner === 'AWAY' ? g.awayName : g.homeName, pts: Math.abs(g.homeScore - g.awayScore) });
  }));
  const broken = (list, sign) => {
    const best = (l) => l.slice().sort((a, b) => sign * (b.pts - a.pts))[0];
    const now = best(list.filter((x) => x.week === week)), before = best(list.filter((x) => x.week < week));
    return now && before && sign * (now.pts - before.pts) > 0 ? { team: now.team, punkte: f1(now.pts) } : null;
  };
  const star = Object.entries(lineupWeek || {}).filter(([, p]) => p[1]).sort((a, b) => b[1][2] - a[1][2])[0];
  const hits = {
    hoch: broken(sides, 1), klatsche: broken(margins, 1), knapp: broken(margins, -1), tief: broken(sides, -1),
    spieler: star && star[1][2] > parts.spielerRekord ? { name: playerName(star[0]), team: teamNames[star[1][0]], punkte: f1(star[1][2]) } : null
  };
  return Object.entries(hits).filter(([, v]) => v).map(([k, v]) => fill(parts.nachtrag[k], v)).join('\n\n');
}

/**
 * Setzt die Resultate des letzten Spieltags in den geschriebenen Liga-Rückblick und die Reise des
 * Meisters ein. null, solange nicht alle fünf Spiele entschieden sind.
 */
export function finishLeague(stories, { bracket, scoreboard, lineups, teamNames, playerName }) {
  const { league } = stories || {}, cb = bracket?.champBracket || {}, cons = bracket?.consBracket || {};
  if (!league?.text) return null;
  const week = cb.final?.week, lineupWeek = lineups?.weeks?.[week];
  const slots = { finale: cb.final, platz3: cb.thirdPlace, platz5: cons.place56, platz7: cons.place78, platz9: cons.place910 };
  const parts = {};
  for (const [slot, m] of Object.entries(slots)) {
    const v = matchVars(m, lineupWeek, playerName);
    const text = v && league.parts[slot][v.team.name];
    if (!text) return null;
    parts[slot] = fill(text, v.vars);
  }
  const final = matchVars(cb.final, lineupWeek, playerName), champ = final.team;
  parts.ton = fill(league.parts.ton[final.diff <= 5 ? 'knapp' : final.diff >= 40 ? 'klar' : 'mittel'], final.vars);
  parts.schluss = league.parts.schluss[champ.name];
  parts.nachtrag = lateRecords(league.parts, scoreboard, lineupWeek, week, teamNames, playerName);
  const story = stories.champion?.[champ.name];
  return {
    throughWeek: week, champion: champ.name, headline: league.title,
    recap: league.text.replace(/\{\{(\w+)\}\}/g, (all, k) => parts[k]).replace(/\n{3,}/g, '\n\n'),
    championStory: story ? { id: champ.id, name: champ.name, headline: story.title, motif: story.motif, recap: fill(story.text, final.vars) } : null
  };
}

function statLines(s) {
  const out = [];
  if (s.longestWinStreak != null) out.push(`längste Siegesserie ${s.longestWinStreak}, längste Niederlagenserie ${s.longestLossStreak}`);
  if (s.upsetWins != null) out.push(`Aussenseiter-Siege ${s.upsetWins}`);
  if (s.closeWins != null) out.push(`knappe Siege ${s.closeWins}, knappe Niederlagen ${s.closeLosses}`);
  if (s.blowoutWins != null) out.push(`Kantersiege ${s.blowoutWins}, Klatschen kassiert ${s.blowoutLosses}`);
  if (s.weeksAsHighScorer != null) out.push(`${s.weeksAsHighScorer}× Wochen-Topscorer, ${s.weeksAsLowScorer}× schwächstes Team der Woche`);
  if (s.benchGapTotal != null) out.push(`${f1(s.benchGapTotal)} Pkt saisonübergreifend durch suboptimale Aufstellung liegen gelassen`);
  return out.join('; ');
}

export function leaguePrompt(f) {
  const lines = [];
  lines.push(`SAISON ${f.season} – ${f.seasonOver ? 'abgeschlossen' : 'Zwischenstand nach Woche ' + f.throughWeek}`);
  if (f.champion) lines.push(`MEISTER: ${f.champion}`);
  lines.push(championsNote(f.pastChampions).trim());
  lines.push('', 'ENDPLATZIERUNG:', ...f.placements);
  if (f.playoffLines.length) lines.push('', 'PLAYOFFS & PLATZIERUNGSSPIELE:', ...f.playoffLines);
  lines.push('', 'TEAMS (Bilanz Regular Season, Punkte, Conference, Statistik):');
  Object.values(f.teams).sort((a, b) => (a.place || 99) - (b.place || 99)).forEach((t) => {
    lines.push(`- ${t.label}: Platz ${t.place ?? '?'}, Bilanz ${t.record}, ${f1(t.pf)} Pkt erzielt (Rang ${t.pfRank}), ${f1(t.pa)} kassiert (Rang ${t.paRank} meiste Gegenpunkte), ${t.conf || ''}${t.qualTag ? ', ' + t.qualTag : ''}. ${statLines(t.stats)}. Top-Spieler: ${t.mvps.slice(0, 2).join(', ') || '–'}`);
  });
  lines.push('', 'REKORDE:');
  lines.push('Höchste Punktzahlen: ' + f.records.highest.join(' | '));
  lines.push('Tiefste Punktzahlen: ' + f.records.lowest.join(' | '));
  lines.push('Grösste Klatschen: ' + f.records.blowouts.join(' | '));
  lines.push('Knappste Spiele: ' + f.records.closest.join(' | '));
  lines.push('Meiste Punkte und trotzdem verloren: ' + f.records.highestLoss.join(' | '));
  lines.push('Wenigste Punkte und trotzdem gewonnen: ' + f.records.lowestWin.join(' | '));
  if (f.records.topPlayerWeeks.length) lines.push('Beste Einzelleistungen: ' + f.records.topPlayerWeeks.join(' | '));
  if (f.benchDramas.length) lines.push('', 'BANK-DRAMEN (Bankspieler hätte das Spiel gedreht):', ...f.benchDramas);
  lines.push('', 'TRANSFERMARKT:');
  if (f.crown) lines.push(`Trade-Krone: ${f.crown.name} (${f.crown.title})`);
  if (f.tradeBalance.length) lines.push('Trade-Wertung nach Schnitt pro Trade (Punkte der Neuzugänge minus Punkte der Abgänge, verletzt verpasste Spiele zählen mit dem Schnitt des Spielers, diese Gutschrift sind keine echten Punkte): ' + f.tradeBalance.join(' | '));
  if (f.waiverBalance.length) lines.push('Waiver-Wire-Wertung nach Schnitt pro Transfer (mit derselben Gutschrift), Spitze: ' + f.waiverBalance.join(' | '));
  if (f.waiverWorst.length) lines.push('Waiver-Wire-Wertung, Schluss: ' + f.waiverWorst.join(' | '));
  if (f.chronicle.length) lines.push('', 'CHRONIK – die Schlagzeilen jeder Woche:', ...f.chronicle);
  lines.push('', 'Schreib jetzt den Saison-Rückblick im geforderten Format.');
  return lines.join('\n');
}

export function teamPrompt(f, t) {
  const lines = [];
  lines.push(`TEAM: ${t.label}`);
  lines.push(`SAISON ${f.season} – ${f.seasonOver ? 'abgeschlossen' : 'Zwischenstand nach Woche ' + f.throughWeek}${f.champion ? ', Meister: ' + f.champion : ''}`);
  lines.push(championsNote(f.pastChampions).trim());
  lines.push(`Endplatzierung: ${t.place ?? '?'} von 10${t.seed ? ` (Seed ${t.seed} nach der Regular Season${t.qualTag ? ', ' + t.qualTag : ''})` : ''}`);
  lines.push(`Bilanz Regular Season: ${t.record}; ${f1(t.pf)} Pkt erzielt (Rang ${t.pfRank} von 10), ${f1(t.pa)} Pkt kassiert (Rang ${t.paRank} bei den meisten Gegenpunkten)${t.conf ? '; ' + t.conf : ''}`);
  const sl = statLines(t.stats);
  if (sl) lines.push('Statistik: ' + sl);
  lines.push('', 'SPIELE (S=Sieg, N=Niederlage; Endbilanz des Gegners in Klammern):', ...t.log);
  if (t.mvps.length) lines.push('', 'MEISTE PUNKTE ALS STARTER: ' + t.mvps.join(' | '));
  if (t.benchDramas.length) lines.push('', 'BANK-DRAMEN:', ...t.benchDramas);
  if (t.trade || t.waiver) {
    lines.push('', 'TRANSFERS (Punkte der Neuzugänge minus Punkte der Abgänge):');
    if (t.trade) lines.push('Trades: ' + t.trade + (f.crown && f.crown.name === t.name ? ' – trägt die Trade-Krone!' : ''));
    if (t.waiver) lines.push('Waiver/Free Agents: ' + t.waiver);
  }
  if (t.recapSnippets.length) lines.push('', 'AUS DEN SPIEL-RECAPS (je der erste Satz, als Stimmungsbild):', ...t.recapSnippets);
  if (t.gags?.length) lines.push('', 'RUNNING GAGS DER SAISON (haben wir schon erzählt, spiel auf ein bis zwei davon an und dreh sie weiter):', ...t.gags.map((g) => '- ' + g));
  lines.push('', `Schreib jetzt den Saison-Rückblick für ${t.name} im geforderten Format.`);
  return lines.join('\n');
}

function splitHeadline(raw) {
  const { headline, body } = split(raw);
  return { headline, recap: body };
}

async function pool(items, n, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

/**
 * Wird vom grossen Sync aufgerufen. Erzeugt die Rückblicke erst, wenn das Finale entschieden ist,
 * und holt danach fehlende Teile nach.
 */
export async function runSeasonRecap({ scoreboard, standings, bracket, teamNames, playerInfo }) {
  if (!isSeasonOver(bracket) && !process.env.SEASON_RECAP_FORCE) return;
  const existing = await readJsonSafe(FILE, null);
  const fresh = !existing || existing.version !== VERSION || existing.season !== SEASON || process.env.SEASON_RECAP_FORCE;
  const store = fresh ? { season: SEASON, version: VERSION, teams: {} } : existing;
  store.teams = store.teams || {};

  // Geschriebene Saisonreisen brauchen keinen Claude-Aufruf und kommen deshalb zuerst.
  const stories = await readJsonSafe(STORIES_FILE, null);
  const written = String(stories?.season) === String(SEASON);
  const playerName = (pid) => playerInfo(Number(pid))?.name || ('Spieler #' + pid);
  if (written) {
    let added = 0;
    if (!store.recap) {
      const done = finishLeague(stories, { bracket, scoreboard, lineups: await readJsonSafe('weekly-lineups.json', { weeks: {} }), teamNames, playerName });
      if (done) {
        const { championStory, ...league } = done;
        Object.assign(store, league, championStory && { championStory: { ...championStory, generatedAt: nowIso() } });
        added += 1;
        console.log('Liga-Rückblick eingesetzt, Meister:', done.champion);
      } else if (stories.league?.text) console.log('Liga-Rückblick wartet, bis alle Spiele des letzten Spieltags entschieden sind.');
    }
    standings.forEach(({ id }) => {
      if (store.teams[id]?.recap) return;
      const name = teamNames[id];
      const done = finishStory(stories.stories?.[name], id, bracket);
      if (done) { store.teams[id] = { id, name, ...done, generatedAt: nowIso() }; added += 1; }
    });
    if (added) {
      store.generatedAt = nowIso();
      await writeJson(FILE, store);
      console.log(`Geschriebene Rückblicke eingesetzt: ${added}.`);
    }
  }

  const missingTeams = standings.map((s) => s.id).filter((id) => !store.teams[id]?.recap);
  if (store.recap && !missingTeams.length) return;
  if (!process.env.ANTHROPIC_API_KEY) { console.log('Saison-Rückblick: kein ANTHROPIC_API_KEY, Rest übersprungen.'); return; }

  const facts = buildSeasonFacts({
    scoreboard, standings, bracket, teamNames,
    confSnapshot: ((await readJsonSafe('conference-standings-history.json', { snapshots: [] })).snapshots || []).slice(-1)[0],
    seasonStats: await readJsonSafe('season-stats.json', {}),
    lineups: await readJsonSafe('weekly-lineups.json', { weeks: {} }),
    analyses: await readJsonSafe('transaction-analyses.json', {}),
    weekRecaps: (await readJsonSafe('week-recaps.json', { data: {} })).data,
    gameRecaps: (await readJsonSafe('game-recaps.json', { data: {} })).data,
    leagueHistory: await readJsonSafe('league-history.json', { seasons: {} }),
    gags: await loadGags(),
    playerName
  });

  const articles = await loadArticles();
  const save = async () => {
    store.generatedAt = nowIso();
    store.throughWeek = facts.throughWeek;
    store.champion = facts.champion;
    await writeJson(FILE, store);
  };

  if (!store.recap && !(written && stories.league?.text)) {
    try {
      const { headline, recap } = splitHeadline(await callClaude(leaguePrompt(facts), LEAGUE_SYSTEM_PROMPT, LEAGUE_MAX_TOKENS, { headline: true, polish: false, refs: refsForSeason(articles), checks: { words: [900, 1700] } }));
      store.headline = headline; store.recap = recap;
      console.log('Saison-Rückblick (Liga) geschrieben:', headline);
      await save();
    } catch (e) {
      console.error('Saison-Rückblick (Liga) fehlgeschlagen:', e.message);
    }
  }

  await pool(missingTeams, CONCURRENCY, async (tid) => {
    const t = facts.teams[tid];
    if (!t) return;
    try {
      const { headline, recap } = splitHeadline(await callClaude(teamPrompt(facts, t), TEAM_SYSTEM_PROMPT, TEAM_MAX_TOKENS, { headline: true, polish: false, refs: refsForSeason(articles, t.name), recent: Object.values(store.teams).filter((x) => !x.motif).map((x) => `${x.headline}\n\n${x.recap}`), checks: { words: [400, 750] } }));
      store.teams[tid] = { id: tid, name: t.name, place: t.place, headline, recap, generatedAt: nowIso() };
      console.log(`Saison-Rückblick ${t.name} geschrieben:`, headline);
    } catch (e) {
      console.error(`Saison-Rückblick ${t.name} fehlgeschlagen:`, e.message);
    }
  });
  if (store.recap || Object.keys(store.teams).length) await save();
}

// ---------- CLI: Prompts mit den aktuellen Daten ansehen ----------
if (import.meta.url === `file://${process.argv[1]}` && process.argv.includes('--print-prompts')) {
  const sb = (await readJsonSafe('scoreboard.json', { data: [] })).data;
  const standings = (await readJsonSafe('standings.json', { data: [] })).data;
  const bracket = await readJsonSafe('playoff-bracket.json', {});
  const roster = (await readJsonSafe('roster.json', { data: [] })).data;
  const names = {};
  roster.forEach((t) => [...(t.starters || []), ...(t.bench || [])].forEach((p) => { names[p.playerId] = p.name; }));
  const facts = buildSeasonFacts({
    scoreboard: sb, standings, bracket,
    teamNames: Object.fromEntries(standings.map((s) => [s.id, s.name])),
    confSnapshot: ((await readJsonSafe('conference-standings-history.json', { snapshots: [] })).snapshots || []).slice(-1)[0],
    seasonStats: await readJsonSafe('season-stats.json', {}),
    lineups: await readJsonSafe('weekly-lineups.json', { weeks: {} }),
    analyses: await readJsonSafe('transaction-analyses.json', {}),
    weekRecaps: (await readJsonSafe('week-recaps.json', { data: {} })).data,
    gameRecaps: (await readJsonSafe('game-recaps.json', { data: {} })).data,
    leagueHistory: await readJsonSafe('league-history.json', { seasons: {} }),
    gags: await loadGags(),
    playerName: (pid) => names[pid] || ('Spieler #' + pid)
  });
  console.log(leaguePrompt(facts));
  console.log('\n==========\n');
  const tid = Number(process.argv[process.argv.indexOf('--print-prompts') + 1]) || standings[0].id;
  console.log(teamPrompt(facts, facts.teams[tid]));
}
