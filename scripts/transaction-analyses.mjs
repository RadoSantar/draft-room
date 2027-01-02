// Boulevard-Analysen zu Trades, Waiver-Claims und Free-Agent-Pickups (Dezember 2026).
//
// Drei Arten von Texten, alle von Claude im selben Boulevard-Stil wie die Spiel-Recaps:
// 1. Pro Transfer eine Sofort-Analyse ("0") auf Basis der bis dahin erzielten Punkte, danach
//    (bei Claims und Pickups nur, wenn das Urteil kippt oder der Spieler ein Spiel entschieden hat)
//    Nachbewertungen nach 1, 3, 5, 10 und 15 Spieltagen sowie zum Saisonende ("season") mit den
//    echten Punkten seit dem Wechsel. Wird auf power-rankings.html beim jeweiligen Eintrag aufklappbar.
// 2. Pro Woche eine Zusammenfassung über alle Transfers hinweg: wer hat die anderen abgezogen, wer
//    hat so richtig reingeschissen.
// 3. Zum Saisonende die Krönung zum Trade-König bzw. zur Trade-Königin (NUR Trades) und separat zum
//    Waiver-König bzw. zur Waiver-Königin (Claims und Pickups). Unter der Saison gibt es dazu je eine
//    laufende Bilanz (ohne Claude, reine Rechnung).
//
// Analysiert werden Trades (nur mit bekannten Spielern je Seite, siehe "legs" in transactions.json),
// Waiver-Claims und Free-Agent-Pickups - ausser Kicker und D/ST, die werden fast wöchentlich gestreamt
// und würden nur Rauschen erzeugen.
//
// Bewertungsregel ("Netto-Bilanz" einer Seite): Punkte, die die geholten Spieler im Zeitraum FÜR
// DIESES TEAM gemacht haben (Startaufstellung oder Bank, solange sie im Kader waren), minus Punkte,
// die die abgegebenen Spieler im selben Zeitraum insgesamt gemacht haben (egal wo). Bewusst ohne
// Aufstellungs-Entscheide, damit ein Trade nicht deshalb "verloren" ist, weil jemand den Neuzugang
// auf der Bank liess - das kommt aber als Fakt (Bank-Punkte) in den Text.
// Verletzungen (Andi, 2.1.2027): Jedes verletzt verpasste Spiel (injuries.json) zählt mit dem Schnitt des Spielers,
// bei Neuzugängen solange sie im Kader waren, bei Abgängen nur in Trades. Wer bei einem Claim einen Verletzten
// entlässt, gibt nichts ab, darum zählen dort nur echte Punkte. Die Gutschrift steht als "credit" neben "net".
//
// Zeitraum "nach N Spieltagen": die Wochen w .. w+N-1, wobei w die ESPN-Woche des Transfers ist
// (Waiver laufen Mittwoch, also vor den Spielen der Woche w).
//
// Daten: Wochenpunkte je Spieler über ESPNs kona_player_info (Liga-Scoring), ergänzt/überschrieben
// durch das Wochen-Aufstellungs-Archiv data/weekly-lineups.json (wer stand bei welchem Team in der
// Startaufstellung, aus den Boxscores - nur der Dienstags-Sync baut es auf).
//
// Rührt NIE team-content.json an.
import { SEASON, fetchLeagueFiltered, readJsonSafe, writeJson, nowIso } from './espn-client.mjs';
import { callClaude } from './generate-recaps.mjs';
import { MANAGER_GENDER, managerLabel, splitHeadline as split, verdictOf, decisiveWeeks } from './text-tools.mjs';
import { loadArticles, refsForColumn } from './article-refs.mjs';
import { lastSeasonTradeNote } from './last-season-trades.mjs';
import { INJURIES_FILE, missedText } from './injuries.mjs';

const CHECKPOINTS = [1, 3, 5, 10, 15];
const EXCLUDED_POS = new Set(['K', 'DST']);
const FILE = 'transaction-analyses.json';
const LINEUP_FILE = 'weekly-lineups.json';
const CONCURRENCY = 4;
const MAX_CALLS = Number(process.env.TX_ANALYSIS_MAX_CALLS || 1500);
const MAX_CONSECUTIVE_FAILURES = 5;

const round1 = (x) => Math.round((x || 0) * 10) / 10;
const fmtPts = (x) => round1(x).toFixed(1);
const fmtSigned = (x) => (x >= 0 ? '+' : '−') + Math.abs(round1(x)).toFixed(1);

// ---- Transfers aus transactions.json ----
export function extractMoves(transactions) {
  const moves = [];
  for (const t of transactions || []) {
    if (t.type === 'TRADE') {
      if (!Array.isArray(t.legs) || t.legs.length < 2) continue;
      moves.push({
        id: t.id, kind: 'TRADE', week: t.week, date: t.date, title: t.title,
        sides: t.legs.map((l) => ({ teamId: l.teamId, gainedIds: l.gainedIds || [], lostIds: l.lostIds || [], trade: true }))
      });
    } else if ((t.type === 'WAIVER' && String(t.id).startsWith('waiver-')) || (t.type === 'FREEAGENT' && String(t.id).startsWith('add-'))) {
      // Ohne pos (ältere Datenstände) lässt sich K/DST nicht ausschliessen - dann lieber weglassen,
      // der nächste Transaktions-Sync liefert das Feld nach.
      if (!t.pos || EXCLUDED_POS.has(t.pos)) continue;
      moves.push({
        id: t.id, kind: t.type, week: t.week, date: t.date, title: t.title,
        sides: [{ teamId: t.teamId, gainedIds: [t.playerId], lostIds: t.dropPlayerId != null ? [t.dropPlayerId] : [] }]
      });
    }
  }
  return moves;
}

// ---- Wochen-Aufstellungs-Archiv: { weeks: { "<wk>": { "<playerId>": [teamId, started(0/1), pts] } } } ----
async function updateLineupArchive(throughWeek, fetchBoxscore) {
  const archive = await readJsonSafe(LINEUP_FILE, { weeks: {} });
  let changed = false;
  for (let wk = 1; wk <= throughWeek; wk++) {
    if (archive.weeks[wk]) continue;
    const byTeam = await fetchBoxscore(wk);
    const entries = {};
    Object.entries(byTeam || {}).forEach(([teamId, side]) => {
      (side.starters || []).forEach((p) => { entries[p.playerId] = [Number(teamId), 1, round1(p.points)]; });
      (side.bench || []).forEach((p) => { entries[p.playerId] = [Number(teamId), 0, round1(p.points)]; });
    });
    if (!Object.keys(entries).length) {
      console.warn(`Aufstellungs-Archiv: Woche ${wk} lieferte keine Daten, wird beim nächsten Lauf erneut versucht.`);
      continue;
    }
    archive.weeks[wk] = entries;
    changed = true;
  }
  if (changed) await writeJson(LINEUP_FILE, { lastUpdated: nowIso(), weeks: archive.weeks });
  return archive;
}

// ---- Wochenpunkte je Spieler ----
// Weg 1: Liga-Endpunkt mit view=kona_playercard (Punkte nach UNSEREM Liga-Scoring). Die erste
// Version mit view=kona_player_info + filterIds lieferte am 8.12.2026 live einen 400er.
// Weg 2 (Rückfall): öffentlicher leaguedefaults-Endpunkt (ESPN-Standard-Scoring, PPR) - hier
// nachweislich funktionierend. Die Abweichung zum Liga-Scoring betrifft nur Wochen, in denen ein
// Spieler bei keinem Team im Kader war: für gerosterte Wochen gelten ohnehin die echten Boxscore-
// Punkte aus dem Aufstellungs-Archiv (siehe ptsOf in makeStatsHelpers).
const DEFAULTS_URL = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${SEASON}/segments/0/leaguedefaults/3?view=kona_player_info`;

function collectWeekly(data, out) {
  (data.players || []).forEach((pe) => {
    const p = pe.player;
    if (!p) return;
    const weeks = (out[p.id] = out[p.id] || {});
    (p.stats || []).forEach((s) => {
      if (String(s.seasonId) !== String(SEASON) || s.statSourceId !== 0 || s.statSplitTypeId !== 1 || !(s.scoringPeriodId > 0)) return;
      weeks[s.scoringPeriodId] = round1(s.appliedTotal);
    });
  });
}

async function fetchWeeklyPoints(ids) {
  const out = {};
  let useLeague = true;
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    if (useLeague) {
      try {
        const data = await fetchLeagueFiltered(['kona_playercard'], {
          players: {
            filterIds: { value: chunk },
            filterStatsForTopScoringPeriodIds: { value: 25, additionalValue: ['00' + SEASON, '10' + SEASON] }
          }
        });
        collectWeekly(data, out);
        continue;
      } catch (e) {
        console.warn('Wochenpunkte über Liga-Endpunkt nicht abrufbar, nutze öffentlichen Endpunkt (Standard-Scoring):', e.message);
        useLeague = false;
      }
    }
    const res = await fetch(DEFAULTS_URL, { headers: { 'x-fantasy-filter': JSON.stringify({ players: { filterIds: { value: chunk } } }) } });
    if (!res.ok) throw new Error(`Wochenpunkte-Fetch fehlgeschlagen (${res.status})`);
    collectWeekly(await res.json(), out);
  }
  console.log(`Wochenpunkte für ${Object.keys(out).length} von ${ids.length} Spielern geladen (${useLeague ? 'Liga-Scoring' : 'Standard-Scoring'}).`);
  return out;
}

// ---- Kennzahlen ----
export function makeStatsHelpers(points, lineups, injuries) {
  const ptsOf = (pid, wk) => {
    const lu = lineups.weeks[wk]?.[pid];
    if (lu) return lu[2];
    const v = points[pid]?.[wk];
    return v == null ? null : v;
  };
  const teamOf = (pid, wk) => lineups.weeks[wk]?.[pid]?.[0] ?? null;
  const startedFor = (pid, wk, teamId) => {
    const lu = lineups.weeks[wk]?.[pid];
    return !!(lu && lu[0] === teamId && lu[1] === 1);
  };
  const hasLineups = (wk) => !!lineups.weeks[wk];

  function before(pid, w) {
    const vals = [];
    for (let wk = 1; wk < w; wk++) { const v = ptsOf(pid, wk); if (v != null) vals.push({ wk, v }); }
    const total = vals.reduce((a, x) => a + x.v, 0);
    const last3 = [];
    for (let wk = Math.max(1, w - 3); wk < w; wk++) { const v = ptsOf(pid, wk); last3.push(v == null ? '–' : fmtPts(v)); }
    return { games: vals.length, total: round1(total), avg: vals.length ? round1(total / vals.length) : null, last3 };
  }

  // Gutschrift für verletzt verpasste Spiele: Anzahl Spiele mal Schnitt der gespielten Spiele bis endWeek
  const isHurt = (pid, wk) => !!injuries?.weeks?.[wk]?.[pid];
  function creditFor(pid, w, endWeek, counts) {
    const played = [];
    let missed = 0;
    for (let wk = 1; wk <= endWeek; wk++) {
      if (isHurt(pid, wk)) { if (wk >= w && counts(wk)) missed++; } else if (ptsOf(pid, wk)) played.push(ptsOf(pid, wk));
    }
    return { missed, credit: missed && played.length ? round1(missed * played.reduce((a, v) => a + v, 0) / played.length) : 0 };
  }

  function sideWindow(side, w, endWeek) {
    const gained = side.gainedIds.map((pid) => {
      let total = 0, onTeam = 0, started = 0, games = 0;
      for (let wk = w; wk <= endWeek; wk++) {
        const v = ptsOf(pid, wk);
        if (v == null) continue;
        games++;
        total += v;
        // Ohne Aufstellungs-Archiv für diese Woche: Punkte zählen fürs neue Team (Näherung).
        if (!hasLineups(wk) || teamOf(pid, wk) === side.teamId) {
          onTeam += v;
          if (startedFor(pid, wk, side.teamId)) started += v;
        }
      }
      const endTeam = teamOf(pid, endWeek);
      return { pid, total: round1(total), onTeam: round1(onTeam), started: round1(started), bench: round1(onTeam - started), games, ...creditFor(pid, w, endWeek, (wk) => !hasLineups(wk) || teamOf(pid, wk) === side.teamId), stillOnTeam: !hasLineups(endWeek) || endTeam === side.teamId };
    });
    const lost = side.lostIds.map((pid) => {
      let total = 0, games = 0;
      for (let wk = w; wk <= endWeek; wk++) { const v = ptsOf(pid, wk); if (v != null) { total += v; games++; } }
      return { pid, total: round1(total), games, ...creditFor(pid, w, endWeek, () => !!side.trade), endTeamId: teamOf(pid, endWeek) };
    });
    const credit = round1(gained.reduce((a, g) => a + g.credit, 0) - lost.reduce((a, l) => a + l.credit, 0));
    const net = round1(gained.reduce((a, g) => a + g.onTeam, 0) - lost.reduce((a, l) => a + l.total, 0) + credit);
    return { gained, lost, net, credit };
  }

  // « (fehlte verletzt in Woche 5)» oder leer
  const hurt = (pid, from, to) => { const t = missedText(injuries, pid, from, to); return t ? ` (${t})` : ''; };
  return { before, sideWindow, ptsOf, hurt };
}

// Greifbare Aufschlüsselung einer Bilanz für die Prompts: was die Neuzugänge brachten vs. was die
// Abgänge im selben Zeitraum anderswo machten. Claude soll das so (konkret) erzählen statt eine
// abstrakte "Netto-Bilanz" zu nennen - siehe Regel im MOVE_SYSTEM_PROMPT.
function breakdown(win, team, info) {
  const credits = (list) => {
    const c = list.filter((x) => x.credit).map((x) => `${fmtPts(x.credit)} Pkt für ${x.missed === 1 ? '1 verletzt verpasstes Spiel' : `${x.missed} verletzt verpasste Spiele`} von ${info(x.pid).name}`);
    return c.length ? ` (dazu gutgeschrieben: ${c.join(', ')})` : '';
  };
  const g = round1(win.gained.reduce((a, x) => a + x.onTeam, 0));
  const l = round1(win.lost.reduce((a, x) => a + x.total, 0));
  return `${team}: Neuzugänge brachten ${fmtPts(g)} Pkt fürs Team${credits(win.gained)}, die Abgänge machten im selben Zeitraum ${fmtPts(l)} Pkt${credits(win.lost)} (Differenz ${fmtSigned(win.net)}${win.credit ? ', mit Gutschrift' : ''})`;
}

// Wer nach dem Transfer bei seinem neuen Team verletzt gefehlt hat, für die Anzeige beim Transfer
export function missedPlayers(move, endWeek, stats, info) {
  if (move.week > endWeek) return [];
  return move.sides.flatMap((s) => stats.sideWindow(s, move.week, endWeek).gained.filter((g) => g.missed)
    .map((g) => ({ name: info(g.pid).name, teamId: s.teamId, games: g.missed, credit: g.credit })));
}

// ---- Prompts ----
const CREDIT_RULE = `Steht bei einem Transfer "gutgeschrieben", sind das keine echten Punkte: Für Spiele, die ein Spieler verletzt verpasst hat, zählt in der Wertung sein Schnitt. Behaupte nie, er habe diese Punkte erzielt. Kippt erst die Gutschrift das Urteil, sag das offen dazu.`;
const MOVE_SYSTEM_PROMPT = `Du schreibst kurze, reisserische Boulevard-Analysen zu Transfers (Trades, Waiver-Claims, Free-Agent-Pickups) in der "Swiss League", einer privaten Fantasy-Football-Liga unter Freunden - im selben Stil wie die Spiel-Recaps der Liga: wie eine Boulevard-Sportredaktion, frech, zugespitzt, schadenfroh, mit Spott und Sarkasmus, aber nie gemein oder persönlich beleidigend. Wer einen Volltreffer landet, wird gefeiert; wer danebengreift, wird genüsslich ausgelacht.

Regeln:
- Nutze NUR die mitgelieferten Fakten und Zahlen. Erfinde keine Spieler-Stats, Verletzungen, Zitate, Hintergründe oder Ereignisse.
- Steht bei einem Spieler "fehlte verletzt", ist das Pech und kein Fehlgriff: Nenne die Verletzung als Grund für fehlende Punkte und spotte höchstens über das Schicksal, nie über die Entscheidung oder den Verletzten. Andere Verletzungen und Diagnosen nie erwähnen.
- ${CREDIT_RULE}
- Die Teams sind die Hauptfiguren. Bei jedem Team steht, ob es eine Managerin oder einen Manager hat - verwende die passenden Pronomen und Bezeichnungen ("die Managerin von ...", "er", "sie").
- Schweizer Rechtschreibung: "ss" statt "ß".
- Fliesstext ohne Überschrift, ohne Aufzählung, ohne Einleitung wie "Hier ist", keine Anführungszeichen um den ganzen Text.
- Die Bewertung eines Transfers ist immer: was die Neuzugänge fürs Team gebracht haben, verglichen mit dem, was die Abgänge im selben Zeitraum anderswo gemacht haben. Erzähl das GREIFBAR ("Neuzugang X brachte 30 Punkte, der abgeschobene Y schenkte der Konkurrenz derweil 45 ein"). Verwende NIE Begriffe wie "Netto-Bilanz", "Bilanz von +15" oder "steht bei −21" - die Differenz als nackte Zahl versteht niemand.
- Zahlen sparsam und gezielt einsetzen (die 1-2 aussagekräftigsten), nicht alles aufzählen.`;

function playerLabel(info, pid) {
  const i = info(pid);
  return `${i.name} (${i.pos}${i.proTeam ? ', ' + i.proTeam : ''})`;
}

function kindLabel(move, teamNames) {
  if (move.kind === 'TRADE') return `Trade zwischen ${move.sides.map((s) => managerLabel(teamNames[s.teamId])).join(' und ')}`;
  const who = managerLabel(teamNames[move.sides[0].teamId]);
  return move.kind === 'WAIVER' ? `Waiver-Claim von ${who}` : `Free-Agent-Pickup von ${who}`;
}

function beforeLine(info, stats, pid, w) {
  const b = stats.before(pid, w);
  const i = info(pid);
  const paper = [];
  if (i.adp != null && i.adp < 999) paper.push(`wird im Draft durchschnittlich als Nummer ${Math.round(i.adp)} gewählt`);
  if (w <= 1 || !b.games) return `${playerLabel(info, pid)}: noch keine Punkte in dieser Saison${paper.length ? ' (' + paper.join(', ') + ')' : ''}.`;
  return `${playerLabel(info, pid)}: bis dahin ${b.games} Spiele, ${fmtPts(b.total)} Pkt total, Ø ${fmtPts(b.avg)} pro Spiel, letzte Wochen: ${b.last3.join(' / ')}${stats.hurt(pid, 1, w - 1)}.`;
}

// Beteiligte Teams je Trade als Paare, für die Vorgeschichte aus der letzten Saison
function tradePairs(trades, teamNames) {
  return trades.flatMap((m) => m.sides.flatMap((a, i) => m.sides.slice(i + 1).map((b) => [teamNames[a.teamId], teamNames[b.teamId]])));
}

function initialPrompt(move, teamNames, info, stats) {
  const lines = [`Art: ${kindLabel(move, teamNames)}`, `Zeitpunkt: Woche ${move.week} (${move.date})`, ''];
  move.sides.forEach((s) => {
    const team = teamNames[s.teamId];
    lines.push(`${team} holt:`);
    s.gainedIds.forEach((pid) => lines.push('- ' + beforeLine(info, stats, pid, move.week)));
    if (s.lostIds.length) {
      lines.push(`${team} gibt dafür ab:`);
      s.lostIds.forEach((pid) => lines.push('- ' + beforeLine(info, stats, pid, move.week)));
    } else if (move.kind !== 'TRADE') {
      lines.push(`${team} gibt dafür niemanden ab (freier Kaderplatz).`);
    }
    if (move.kind === 'TRADE') return; // bei Trades ist "abgeben" der anderen Seite bereits enthalten
  });
  const task = move.kind === 'TRADE'
    ? 'Schreib 3-5 Sätze als Sofort-Analyse des Trades: wer hat auf dem Papier (Punkte bis jetzt) den besseren Deal gemacht, wer wurde womöglich über den Tisch gezogen? Klare Prognose, aber als Einschätzung formuliert - die echte Abrechnung folgt erst in den nächsten Wochen.'
    : 'Schreib 2-4 Sätze als Sofort-Analyse dieses Neuzugangs: cleverer Griff oder Verzweiflungstat? Vergleiche mit dem abgegebenen Spieler, falls einer abgegeben wurde. Klare Prognose, aber als Einschätzung formuliert.';
  const history = move.kind === 'TRADE' ? lastSeasonTradeNote(tradePairs([move], teamNames)) : '';
  return lines.join('\n') + history + '\n\n' + task;
}

function checkpointPrompt(move, teamNames, info, stats, label, endWeek, previousText, reason = '') {
  const lines = [`Art: ${kindLabel(move, teamNames)}`, `Transfer in Woche ${move.week} (${move.date}). Abrechnung ${label} (Wochen ${move.week}-${endWeek}).`, ''];
  const nets = [];
  move.sides.forEach((s) => {
    const team = teamNames[s.teamId];
    const win = stats.sideWindow(s, move.week, endWeek);
    nets.push({ team, teamId: s.teamId, net: win.net, credit: win.credit });
    lines.push(`${team} - geholt:`);
    win.gained.forEach((g) => {
      let line = `- ${playerLabel(info, g.pid)}: ${fmtPts(g.onTeam)} Pkt für ${team} in ${g.games} Spielen${stats.hurt(g.pid, move.week, endWeek)}`;
      if (g.onTeam > 0) line += ` (davon ${fmtPts(g.started)} in der Startaufstellung, ${fmtPts(g.bench)} auf der Bank verschenkt)`;
      if (!g.stillOnTeam) line += `; inzwischen nicht mehr im Kader von ${team}`;
      lines.push(line + '.');
    });
    if (move.kind !== 'TRADE') {
      win.lost.forEach((l) => {
        const where = l.endTeamId != null ? `inzwischen bei ${teamNames[l.endTeamId]}` : 'aktuell ohne Team (Free Agent)';
        lines.push(`${team} - abgegeben: ${playerLabel(info, l.pid)}: ${fmtPts(l.total)} Pkt seither${stats.hurt(l.pid, move.week, endWeek)}, ${where}.`);
      });
    }
    lines.push(`Abrechnung ${breakdown(win, team, info)}.`, '');
  });
  if (move.kind === 'TRADE') {
    const sorted = nets.slice().sort((a, b) => b.net - a.net);
    lines.push(`Wer liegt vorne: ${sorted[0].team} hat bisher klar mehr vom Trade als ${sorted[sorted.length - 1].team}${nets.some((n) => n.credit) ? ' (Gutschriften eingerechnet)' : ''}.`);
  }
  if (reason) lines.push('', `Anlass für diese Nachbewertung: ${reason}`);
  if (previousText) lines.push('', `Frühere Einschätzung zu diesem Transfer (darfst du aufgreifen, z.B. "damals hiess es noch..."): ${previousText}`);
  const task = label === 'zum Saisonende'
    ? 'Schreib 2-4 Sätze als endgültiges Urteil über diesen Transfer: Volltreffer, Nullnummer oder Katastrophe?'
    : 'Schreib 2-4 Sätze als Zwischenabrechnung: hat sich der Transfer bisher gelohnt? Klares Urteil, mit dem auffälligsten Detail (z.B. Bank-Punkte, Abgang trifft beim neuen Team).';
  return { prompt: lines.join('\n') + '\n\n' + task, sides: nets.map(({ teamId, net, credit }) => ({ teamId, net, ...(credit ? { credit } : {}) })) };
}

const WEEK_SYSTEM_PROMPT = `Du schreibst die wöchentliche Transfer-Kolumne der "Swiss League", einer privaten Fantasy-Football-Liga unter Freunden - im Stil einer reisserischen Boulevard-Sportzeitung: grosse Schlagzeilen-Sprache, frech, schadenfroh, zugespitzt, aber nie gemein oder persönlich beleidigend. Thema: wer hat die anderen abgezogen, und wer hat so richtig danebengegriffen - im Zentrum stehen die Trades. Welchen Stoff du verwenden sollst, steht jeweils am Ende unter AUFGABE.

FORM (exakt einhalten):
Zeile 1: Eine knackige Schlagzeile (maximal 8 Wörter, OHNE Anführungszeichen, OHNE Punkt am Ende).
Dann eine Leerzeile.
Danach 4-6 Sätze Fliesstext als EIN zusammenhängender Erzählbogen (keine Aufzählung) in 2 bis 4 kurzen Absätzen, getrennt durch Leerzeilen (der erste Absatz ist EIN Satz und erscheint fett): die 2-4 auffälligsten Geschichten der Woche - Gewinner feiern, Verlierer genüsslich auslachen.

Regeln: Nutze NUR die mitgelieferten Fakten und Zahlen, erfinde nichts. Die Schlagzeile darf zuspitzen, muss aber durch die Fakten gedeckt sein (kein "jeden Trade verloren", wenn einer gewonnen wurde). Bei jedem Team steht, ob es eine Managerin oder einen Manager hat - verwende die passenden Pronomen. Schweizer Rechtschreibung ("ss" statt "ß").
Die Bewertung eines Transfers ist immer: was die Neuzugänge fürs Team gebracht haben, verglichen mit dem, was die Abgänge im selben Zeitraum anderswo gemacht haben. Erzähl das GREIFBAR ("Neuzugang X brachte 30 Punkte, der abgeschobene Y schenkte der Konkurrenz derweil 45 ein"). Verwende NIE Begriffe wie "Netto-Bilanz", "Bilanz von +15" oder "steht bei −21" - die Differenz als nackte Zahl versteht niemand.
Steht bei einem Spieler "fehlte verletzt", ist das Pech und kein Fehlgriff: Nenne die Verletzung als Grund für fehlende Punkte und spotte höchstens über das Schicksal, nie über die Entscheidung oder den Verletzten. Andere Verletzungen und Diagnosen nie erwähnen.
${CREDIT_RULE}
`;

function crownSystemPrompt(titleM, titleF, what) {
  return `Du schreibst für die "Swiss League", eine private Fantasy-Football-Liga unter Freunden, die grosse Saisonend-Krönung zum ${titleM} bzw. zur ${titleF} - gewertet werden ausschliesslich ${what}. Stil: reisserische Boulevard-Sportzeitung, pompös, feierlich übertrieben, frech und schadenfroh gegenüber den grössten Versagern, aber nie gemein oder persönlich beleidigend.

FORM (exakt einhalten):
Zeile 1: Eine knackige Schlagzeile (maximal 9 Wörter, OHNE Anführungszeichen, OHNE Punkt am Ende), die den Titel "${titleM}" bzw. "${titleF}" passend zum Geschlecht enthält.
Dann eine Leerzeile.
Danach 5-7 Sätze Fliesstext in 3 bis 4 kurzen Absätzen, getrennt durch Leerzeilen (der erste Absatz ist EIN Satz und erscheint fett): Krönung der Siegerin bzw. des Siegers mit dem besten Transfer als Beweisstück, kurzer Blick aufs Podest, und zum Schluss Spott für das Schlusslicht mit seinem schlimmsten Fehlgriff.

Regeln: Nutze NUR die mitgelieferten Fakten und Zahlen, erfinde nichts. Bei jedem Team steht, ob es eine Managerin oder einen Manager hat - verwende die passenden Pronomen und Titel. Steht bei einem Spieler "fehlte verletzt", ist das Pech und kein Fehlgriff: Nenne die Verletzung als Grund für fehlende Punkte und spotte höchstens über das Schicksal, nie über die Entscheidung oder den Verletzten. Andere Verletzungen und Diagnosen nie erwähnen. ${CREDIT_RULE} Schweizer Rechtschreibung ("ss" statt "ß").`;
}

function splitHeadline(raw) {
  const { headline, body } = split(raw);
  return { headline, recap: body };
}

// ---- Hauptlauf ----
/**
 * @param {Object} o
 * @param {'daily'|'full'} o.mode - daily: nur Sofort-Analysen neuer Transfers (täglicher Transaktions-
 *   Sync). full: zusätzlich Aufstellungs-Archiv, Nachbewertungen, Wochen-Kolumnen, Bilanz und Krönung
 *   (Dienstags-Sync).
 * @param {Array} o.transactions - Inhalt von transactions.json (data)
 * @param {Object} o.teamNames - teamId -> Name
 * @param {number} o.lastCompletedWeek
 * @param {number} o.finalWeek - letzte Woche der Saison inkl. Playoffs
 * @param {Function} o.playerInfo - playerId -> { name, pos, proTeam, adp, proj }
 * @param {Function} [o.fetchBoxscore] - week -> { teamId: { starters, bench } } (nur full)
 */
export async function runTransactionAnalyses({ mode, transactions, teamNames, lastCompletedWeek, finalWeek, playerInfo, fetchBoxscore }) {
  const store = await readJsonSafe(FILE, { moves: {}, weeks: {}, crown: null, balance: [] });
  store.moves = store.moves || {};
  store.weeks = store.weeks || {};
  const moves = extractMoves(transactions);
  console.log(`Transfer-Analysen: ${moves.length} auswertbare Transfers (${mode}).`);
  if (!moves.length) return;

  const lineups = mode === 'full' && fetchBoxscore
    ? await updateLineupArchive(lastCompletedWeek, fetchBoxscore)
    : await readJsonSafe(LINEUP_FILE, { weeks: {} });

  const allIds = [...new Set(moves.flatMap((m) => m.sides.flatMap((s) => [...s.gainedIds, ...s.lostIds])))];
  let points;
  try {
    points = await fetchWeeklyPoints(allIds);
  } catch (e) {
    console.error('Transfer-Analysen übersprungen - Wochenpunkte nicht abrufbar:', e.message);
    return;
  }
  const stats = makeStatsHelpers(points, lineups, await readJsonSafe(INJURIES_FILE, null));

  // TEXTS_VERSION erhöhen, wenn sich die Schreibregeln für Sofort-Analysen/Nachbewertungen ändern:
  // dann werden ALLE vorhandenen Texte neu geschrieben (v2, 8.12.2026: greifbare Formulierung statt
  // abstrakter "Netto-Bilanz").
  const TEXTS_VERSION = 2;
  if (store.textsVersion !== TEXTS_VERSION) {
    Object.values(store.moves).forEach((e) => { e.entries = {}; });
    store.textsVersion = TEXTS_VERSION;
  }
  const info = (pid) => playerInfo(pid) || { name: 'Spieler #' + pid, pos: '?', proTeam: '' };

  // Fortschritt zwischendurch sichern, damit ein Abbruch mitten im (grossen) Nachholen nichts verliert.
  let dirty = 0;
  const save = async () => { store.lastUpdated = nowIso(); await writeJson(FILE, store); dirty = 0; };

  let calls = 0;
  let consecutiveFailures = 0;
  const canCall = () => !!process.env.ANTHROPIC_API_KEY && calls < MAX_CALLS && consecutiveFailures < MAX_CONSECUTIVE_FAILURES;
  async function generate(prompt, system, maxTokens, opts = {}) {
    calls++;
    try {
      const text = await callClaude(prompt, system, maxTokens, opts);
      consecutiveFailures = 0;
      return text;
    } catch (e) {
      consecutiveFailures++;
      console.error('Transfer-Analyse fehlgeschlagen:', e.message);
      if (consecutiveFailures === MAX_CONSECUTIVE_FAILURES) console.error(`${MAX_CONSECUTIVE_FAILURES} Fehler in Folge - weitere Claude-Aufrufe in diesem Lauf werden ausgelassen.`);
      return null;
    }
  }

  // Zuletzt geschriebene Transfer-Texte, damit sich Floskeln nicht wiederholen (Nummer 15).
  const recentMoveTexts = Object.values(store.moves).flatMap((e) => Object.values(e.entries || {})).filter((e) => e.text)
    .sort((a, b) => String(b.generatedAt).localeCompare(String(a.generatedAt))).slice(0, 20).map((e) => e.text);
  const moveOpts = () => ({ recent: recentMoveTexts });
  const rememberText = (text) => { recentMoveTexts.unshift(text); recentMoveTexts.length = Math.min(recentMoveTexts.length, 20); };
  const scoreboard = mode === 'full' ? (await readJsonSafe('scoreboard.json', { data: [] })).data : [];

  // Nummer 16: Trades behalten alle Stufen. Bei Claims und Pickups lohnt sich eine neue Bewertung nur,
  // wenn das Urteil kippt oder der Geholte seit der letzten Bewertung ein Spiel entschieden hat.
  function reasonForUpdate(move, entry, endWeek) {
    if (move.kind === 'TRADE') return { due: true, text: '' };
    const side = move.sides[0];
    const now = verdictOf(stats.sideWindow(side, move.week, endWeek).net);
    const last = Object.values(entry.entries).filter((e) => e.endWeek && e.endWeek < endWeek).sort((a, b) => b.endWeek - a.endWeek)[0];
    // Neu gerechnet statt last.sides, weil ältere Bewertungen noch keine Gutschrift enthalten
    const before = last ? verdictOf(stats.sideWindow(side, move.week, last.endWeek).net) : 'offen';
    const decided = decisiveWeeks(side, last ? last.endWeek + 1 : move.week, endWeek, lineups, scoreboard, stats.ptsOf);
    const parts = [], unlucky = side.gainedIds.some((pid) => stats.hurt(pid, move.week, endWeek));
    if (now !== before) parts.push(before === 'offen' ? (now === 'gut' ? 'Der Transfer zahlt sich inzwischen klar aus.' : unlucky ? 'Der Transfer hat sich bisher nicht ausgezahlt, auch wegen der Verletzung.' : 'Der Transfer ist inzwischen klar ein Fehlgriff.') : now === 'offen' ? 'Der klare Vorsprung oder Rückstand von früher ist weg, das Urteil ist wieder offen.' : now === 'gut' ? 'Das Urteil ist gekippt: aus dem Fehlgriff wurde ein Treffer.' : unlucky ? 'Das Urteil ist gekippt, auch wegen der Verletzung.' : 'Das Urteil ist gekippt: aus dem Treffer wurde ein Fehlgriff.');
    decided.forEach((d) => parts.push(`In Woche ${d.week} hat ${info(d.pid).name} mit ${fmtPts(d.points)} Punkten das Spiel gegen ${d.opponent} entschieden (Vorsprung am Ende ${fmtPts(d.margin)}).`));
    return { due: parts.length > 0, text: parts.join(' ') };
  }

  // Pro Transfer der Reihe nach (damit jede Nachbewertung die vorige Einschätzung kennt),
  // mehrere Transfers parallel.
  async function processMove(move) {
    const entry = (store.moves[move.id] = store.moves[move.id] || { entries: {} });
    Object.assign(entry, { week: move.week, kind: move.kind, title: move.title });
    const latestText = () => {
      const keys = Object.keys(entry.entries).filter((k) => k !== 'season').map(Number).sort((a, b) => b - a);
      return keys.length ? entry.entries[keys[0]].text : null;
    };

    if (!entry.entries['0'] && canCall()) {
      const text = await generate(initialPrompt(move, teamNames, info, stats), MOVE_SYSTEM_PROMPT, 1500, moveOpts());
      if (text) { rememberText(text); entry.entries['0'] = { text, generatedAt: nowIso() }; dirty++; console.log('Sofort-Analyse:', move.title); }
    }
    if (mode !== 'full' || !entry.entries['0']) return;

    for (const n of CHECKPOINTS) {
      const endWeek = move.week + n - 1;
      if (endWeek >= finalWeek) break; // ab hier übernimmt die Saisonend-Abrechnung
      if (endWeek > lastCompletedWeek) break;
      if (entry.entries[n] || !canCall()) continue;
      const label = n === 1 ? 'nach 1 Spieltag' : `nach ${n} Spieltagen`;
      const why = reasonForUpdate(move, entry, endWeek);
      if (!why.due) continue;
      const { prompt, sides } = checkpointPrompt(move, teamNames, info, stats, label, endWeek, latestText(), why.text);
      const text = await generate(prompt, MOVE_SYSTEM_PROMPT, 1500, moveOpts());
      if (text) { rememberText(text); entry.entries[n] = { text, endWeek, sides, generatedAt: nowIso() }; dirty++; console.log(`Nachbewertung (${n}):`, move.title); }
    }
    const finale = lastCompletedWeek >= finalWeek && !entry.entries.season && finalWeek >= move.week && canCall() ? reasonForUpdate(move, entry, finalWeek) : null;
    if (finale?.due) {
      const { prompt, sides } = checkpointPrompt(move, teamNames, info, stats, 'zum Saisonende', finalWeek, latestText(), finale.text);
      const text = await generate(prompt, MOVE_SYSTEM_PROMPT, 1500, moveOpts());
      if (text) { rememberText(text); entry.entries.season = { text, endWeek: finalWeek, sides, generatedAt: nowIso() }; dirty++; }
    }
    if (dirty >= 20) await save();
  }

  const sortedMoves = moves.slice().sort((a, b) => a.week - b.week);
  let cursor = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < sortedMoves.length) {
      const move = sortedMoves[cursor++];
      await processMove(move);
    }
  }));

  if (mode === 'full') {
    // ---- Laufende Bilanzen je Team (reine Rechnung) ----
    // Getrennt nach Trades (zählen allein fürs Rennen um die Trade-Krone) und Waiver-Claims/Pickups
    // (eigene Wertung). Teams ohne Transfer der jeweiligen Art erscheinen in der Tabelle nicht.
    const balanceThrough = Math.min(lastCompletedWeek, finalWeek);
    const computeBalance = (filter) => {
      const byTeam = {};
      moves.forEach((m) => {
        if (m.week > balanceThrough || !filter(m)) return;
        m.sides.forEach((s) => {
          const { net, credit } = stats.sideWindow(s, m.week, balanceThrough);
          const extra = credit ? { credit } : {};
          const hurt = s.gainedIds.map((pid) => { const t = stats.hurt(pid, m.week, balanceThrough); return t && info(pid).name + t; }).filter(Boolean).join(', ');
          const b = (byTeam[s.teamId] = byTeam[s.teamId] || { teamId: s.teamId, name: teamNames[s.teamId], net: 0, credit: 0, moves: 0, best: null, worst: null });
          b.net = round1(b.net + net);
          b.credit = round1(b.credit + credit);
          b.moves++;
          if (!b.best || net > b.best.net) b.best = { id: m.id, title: m.title, net, ...extra };
          if (!b.worst || net < b.worst.net) b.worst = { id: m.id, title: m.title, net, ...extra, ...(hurt ? { hurt } : {}) };
        });
      });
      // Gewertet wird der Schnitt pro Transfer, damit viele Transfers weder Vorteil noch Nachteil sind (Andi, 1.1.2027)
      return Object.values(byTeam).sort((x, y) => y.net / y.moves - x.net / x.moves || y.net - x.net).map((b) => ({ ...b, avg: round1(b.net / b.moves) }));
    };
    store.tradeBalance = computeBalance((m) => m.kind === 'TRADE');
    store.waiverBalance = computeBalance((m) => m.kind !== 'TRADE');
    delete store.balance;
    moves.forEach((m) => {
      if (!store.moves[m.id]) return;
      const list = missedPlayers(m, balanceThrough, stats, info);
      if (list.length) store.moves[m.id].hurt = list; else delete store.moves[m.id].hurt;
    });
    store.balanceThroughWeek = balanceThrough;
    dirty++;

    // ---- Wochen-Kolumnen ----
    // Gab es in der Woche Trades, geht es NUR um Trades (die neuen plus fällige Langzeit-Abrechnungen
    // früherer Trades). Ohne Trades bekommt Claude zwei Stoffquellen - Rückblick auf die bisherigen
    // Trades und die übrigen Transfers der Woche - und nimmt die stärkere Geschichte (Rückblick bevorzugt).
    // WEEKS_VERSION erhöhen, wenn sich die Regeln ändern: dann werden alle Kolumnen neu geschrieben.
    const WEEKS_VERSION = 3;
    if (store.weeksVersion !== WEEKS_VERSION) { store.weeks = {}; store.weeksVersion = WEEKS_VERSION; dirty++; }
    const isTrade = (m) => m.kind === 'TRADE';
    const moveLines = (m, w, lines) => {
      lines.push(`* ${kindLabel(m, teamNames)}:`);
      m.sides.forEach((s) => {
        const win = stats.sideWindow(s, m.week, w);
        win.gained.forEach((g) => {
          const b = stats.before(g.pid, m.week);
          lines.push(`  - ${teamNames[s.teamId]} holt ${playerLabel(info, g.pid)} (vorher Ø ${b.avg == null ? '–' : fmtPts(b.avg)}): diese Woche ${fmtPts(g.onTeam)} Pkt für das Team, davon ${fmtPts(g.started)} in der Startaufstellung${stats.hurt(g.pid, m.week, w)}.`);
        });
        if (!isTrade(m)) win.lost.forEach((l) => lines.push(`  - abgegeben: ${playerLabel(info, l.pid)}: diese Woche ${fmtPts(l.total)} Pkt${stats.hurt(l.pid, m.week, w)}.`));
        lines.push(`  - Nach dem ersten Spieltag: ${breakdown(win, teamNames[s.teamId], info)}.`);
      });
    };
    for (let w = 1; w <= Math.min(lastCompletedWeek, finalWeek); w++) {
      if (store.weeks[w] || !canCall()) continue;
      const weekTrades = moves.filter((m) => m.week === w && isTrade(m));
      const weekOthers = moves.filter((m) => m.week === w && !isTrade(m));
      const milestonesOf = (filter) => {
        const out = [];
        moves.forEach((m) => {
          const n = w - m.week + 1;
          if (filter(m) && m.week < w && [3, 5, 10, 15].includes(n)) m.sides.forEach((s) => { const win = stats.sideWindow(s, m.week, w); out.push({ m, s, n, win, net: win.net }); });
        });
        return out.sort((x, y) => Math.abs(y.net) - Math.abs(x.net)).slice(0, 6);
      };
      const tradeMilestones = milestonesOf(isTrade);
      const teams = new Set();
      const lines = [`Woche ${w}.`, ''];
      let focus;
      if (weekTrades.length) {
        focus = 'trades';
        lines.push('Trades dieser Woche (mit Punkten bis dahin und dem ersten Spieltag danach):');
        weekTrades.forEach((m) => { moveLines(m, w, lines); m.sides.forEach((s) => teams.add(teamNames[s.teamId])); });
        if (tradeMilestones.length) {
          lines.push('', 'Langzeit-Abrechnungen früherer Trades, die diese Woche fällig wurden:');
          tradeMilestones.forEach((x) => { lines.push(`* ${x.m.title} (Woche ${x.m.week}), nach ${x.n} Spieltagen: ${breakdown(x.win, teamNames[x.s.teamId], info)}.`); teams.add(teamNames[x.s.teamId]); });
        }
        const history = lastSeasonTradeNote(tradePairs(weekTrades, teamNames));
        if (history) lines.push(history.slice(1));
        lines.push('', 'AUFGABE: Schreib die Kolumne NUR über die Trades. Waiver-Claims und Pickups kommen nicht vor.');
      } else {
        focus = 'mixed';
        const earlierTrades = moves.filter((m) => isTrade(m) && m.week < w);
        const otherMilestones = milestonesOf((m) => !isTrade(m));
        if (!earlierTrades.length && !weekOthers.length && !otherMilestones.length) continue;
        lines.push('In dieser Woche gab es KEINE Trades.');
        if (earlierTrades.length) {
          lines.push('', 'STOFF A - Rückblick: Stand aller bisherigen Trades nach dieser Woche (je Seite seit dem Trade):');
          earlierTrades.forEach((m) => {
            const parts = m.sides.map((s) => { teams.add(teamNames[s.teamId]); return breakdown(stats.sideWindow(s, m.week, w), teamNames[s.teamId], info); });
            lines.push(`* ${m.title} (Woche ${m.week}): ${parts.join('; ')}.`);
          });
          tradeMilestones.forEach((x) => lines.push(`  (Diese Woche fällig: ${x.m.title} nach ${x.n} Spieltagen.)`));
        }
        if (weekOthers.length || otherMilestones.length) {
          lines.push('', 'STOFF B - Übrige Transfers (Waiver-Claims und Pickups) dieser Woche:');
          weekOthers.forEach((m) => { moveLines(m, w, lines); m.sides.forEach((s) => teams.add(teamNames[s.teamId])); });
          if (otherMilestones.length) {
            lines.push('Langzeit-Abrechnungen früherer Claims/Pickups, die diese Woche fällig wurden:');
            otherMilestones.forEach((x) => { lines.push(`* ${x.m.title} (Woche ${x.m.week}), nach ${x.n} Spieltagen: ${breakdown(x.win, teamNames[x.s.teamId], info)}.`); teams.add(teamNames[x.s.teamId]); });
          }
        }
        lines.push('', 'AUFGABE: Wähle EINEN Schwerpunkt. Bevorzugt STOFF A (Rückblick, wie sich die bisherigen Trades entwickelt haben: wer lacht inzwischen, wer weint), sofern er eine echte Geschichte hergibt. Nur wenn der Rückblick langweilig ist oder fehlt, nimm STOFF B. Nicht beides vermischen.');
      }
      lines.push('', 'Managerinnen/Manager: ' + [...teams].map(managerLabel).join('; ') + '.');
      const raw = await generate(lines.join('\n'), WEEK_SYSTEM_PROMPT, 3000, {
        headline: true, refs: refsForColumn(await loadArticles(), [...teams], w), recent: Object.values(store.weeks).sort((a, b) => b.week - a.week).slice(0, 12).map((x) => `${x.headline}\n\n${x.recap}`)
      });
      if (!raw) continue;
      try {
        store.weeks[w] = { week: w, focus, ...splitHeadline(raw), generatedAt: nowIso() };
        dirty++;
        console.log('Transfer-Kolumne generiert für Woche', w, `(${focus})`);
      } catch (e) {
        console.error('Transfer-Kolumne Woche', w, ':', e.message);
      }
    }

    // ---- Krönungen zum Saisonende: Trade-Krone (nur Trades) und Waiver-Krone (Claims/Pickups) ----
    const crowns = [
      { key: 'crown', balance: store.tradeBalance, what: 'Trades', titleF: 'Trade-Königin', titleM: 'Trade-König' },
      { key: 'waiverCrown', balance: store.waiverBalance, what: 'Waiver-Claims und Free-Agent-Pickups (ohne K/D-ST)', titleF: 'Waiver-Königin', titleM: 'Waiver-König' }
    ];
    for (const c of crowns) {
      if (lastCompletedWeek < finalWeek || store[c.key] || !c.balance.length || !canCall()) continue;
      const lines = [`Saisonende nach Woche ${finalWeek}. Bilanz aller Teams aus ihren ${c.what} (Netto-Punkte vom Transfer bis Saisonende). Gewertet wird der SCHNITT PRO TRANSFER, nicht das Total. Gesucht: ${c.titleM} bzw. ${c.titleF} der Saison.`];
      c.balance.forEach((b, i) => {
        lines.push(`${i + 1}. ${managerLabel(b.name)}: im Schnitt ${fmtSigned(b.avg)} Pkt pro Transfer (${b.moves === 1 ? '1 Transfer' : `${b.moves} Transfers`}, total ${fmtSigned(b.net)} Pkt${b.credit ? `, davon ${fmtSigned(b.credit)} gutgeschrieben für verletzt verpasste Spiele` : ''}). Bester: ${b.best?.title} (${fmtSigned(b.best?.net)}). Schlimmster: ${b.worst?.title} (${fmtSigned(b.worst?.net)})${b.worst?.hurt ? ', dabei ' + b.worst.hurt : ''}.`);
      });
      const raw = await generate(lines.join('\n'), crownSystemPrompt(c.titleM, c.titleF, c.what), 4000, { headline: true });
      if (!raw) continue;
      try {
        const winner = c.balance[0];
        store[c.key] = { ...splitHeadline(raw), teamId: winner.teamId, name: winner.name, title: MANAGER_GENDER[winner.name] === 'f' ? c.titleF : c.titleM, net: winner.net, avg: winner.avg, moves: winner.moves, generatedAt: nowIso() };
        dirty++;
      } catch (e) {
        console.error('Krönung:', e.message);
      }
    }
  }

  if (dirty) await save();
  console.log(`Transfer-Analysen fertig (${calls} Claude-Aufrufe).`);
}
