// Vorschau pro Duell (Nummer 20, 2.1.2027): vor jedem Spieltag bekommt jedes Team zwei bis drei Sätze zum eigenen Spiel.
// Läuft im Dienstags-Sync nach sync-espn.mjs und liest nur die fertigen Dateien in data/, ESPN wird nicht gefragt.
// Ergebnis: data/matchup-previews.json = { lastUpdated, data: { Woche: { week, generatedAt, teams: { Team-ID: Text } } } }.
// Pro Duell schreibt Claude beide Texte, danach liest ein zweiter Aufruf sie gegen die Fakten (PROOF_PROMPT). Misslingt ein Duell, fehlt nur dieses, der nächste Lauf holt es nach.
// Von Hand: node scripts/matchup-previews.mjs [--woche N] [--print] [--fakten]
//   --print schreibt nichts, --fakten zeigt nur die Aufträge (ohne Claude), --woche N stellt den Stand vor Woche N nach.
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import { pathToFileURL } from 'node:url';
import { readJsonSafe, writeJson, nowIso } from './espn-client.mjs';
import { callClaude, requestComplete } from './generate-recaps.mjs';
import { computeLastCompletedWeek } from './sync-espn.mjs';
import { TEAM_NICKNAMES } from './text-tools.mjs';

const REGULAR_WEEKS = 15;
const MAX_TOKENS = 7900; // 2500 und 6000 waren im Probelauf vom 2.1.2027 zu knapp, Claude denkt vor dem Schreiben länger nach
const TRIES = 4;
// Ersetzt die Erzählideen der langen Texte: Themenwelten wirkten in drei Sätzen verkrampft
const ANGLE = 'Kein durchgehendes Bild, keine Themenwelt. Schreib die beiden Absätze mit unterschiedlichem Einstieg, zum Beispiel einmal mit einem Spieler und einmal mit dem letzten Duell oder mit dem, was auf dem Spiel steht.';
const OUT = { OUT: 'fällt aus', INJURY_RESERVE: 'fällt verletzt aus', SUSPENSION: 'ist gesperrt', DOUBTFUL: 'fällt wohl aus', QUESTIONABLE: 'ist fraglich' };
const POS = { DST: 'Defense', K: 'Kicker' };
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const avg = (list) => list.reduce((s, x) => s + x, 0) / list.length;

export const MATCHUP_PREVIEW_PROMPT = `Du schreibst die DUELL-VORSCHAU für die "Swiss League", eine private Fantasy-Football-Liga. Es geht um EIN Spiel, das noch nicht gespielt ist. Du schreibst ZWEI kurze Texte: einen für das erste Team, einen für das zweite. Jeder Text steht auf der Startseite seines Teams direkt beim eigenen Spiel. Er soll sich anfühlen, als hätte die Redaktion nur für dieses Team geschrieben.

FORM (exakt einhalten): genau zwei Absätze, getrennt durch eine Leerzeile. Der erste Absatz gehört dem ersten Team, der zweite dem zweiten. Pro Absatz 2 bis 3 Sätze, zusammen 35 bis 55 Wörter. Keine Schlagzeile, keine Überschrift, kein Teamname mit Doppelpunkt davor.

INHALT:
- Jeder Absatz nennt das eigene Team und den Gegner mit vollem Namen und erzählt das Spiel aus der Sicht des eigenen Teams: Was steht für dieses Team auf dem Spiel, wovor muss es sich hüten, worauf darf es hoffen?
- Such dir pro Absatz EINEN Aufhänger und höchstens zwei Zahlen. Lass alles andere weg, das ist keine Statistik-Liste.
- Die beiden Absätze brauchen verschiedene Aufhänger. Wer beide liest, darf nichts doppelt lesen.
- Ein Ausfall oder ein Spieler in Form ist oft spannender als die Bilanz.
- Kein Siegertipp und keine Prognose des Resultats.
- Erfinde nichts über den Spielverlauf, das Spiel hat noch nicht stattgefunden. Bei "fraglich" ist offen, ob der Spieler spielt.
- Nenne frühere Spiele immer mit ihrer Woche ("in Woche 9"), nie "letzte Woche" oder "Vorwoche", wenn es nicht wirklich das letzte Spiel war. Revanche kann nur wollen, wer das frühere Duell verloren hat.
- Nenne einen Gegner nur bei dem Spiel, das wirklich gegen ihn war. Die Punkte vom letzten Spiel hat ein Spieler gegen den dortigen Gegner geholt, nicht gegen den jetzigen.
- Niemand ist "Favorit", "Tabellenführer" oder "abgestiegen", wenn es nicht in den Fakten steht.
- Nur die Spitznamen dieser zwei Teams, und jeder nur für sein eigenes Team.
- "Finale" und "Endspiel" nur, wenn es wirklich das Finale ist.
- Spieler beim ersten Mal mit Vor- und Nachnamen. "Mahomes" allein ist verwirrend, weil auch ein Team so heisst.

TON: Sprich wie ein frecher Kumpel aus der Liga, der sich auskennt. Man liest den Text in zehn Sekunden am Handy und muss jeden Satz sofort verstehen. Kurze, klare Sätze. HÖCHSTENS EIN Bild oder Vergleich pro Absatz, und nur eines, das wirklich passt. Keine Themenwelt (kein Wetter, keine Küche, kein Gericht, kein Theater) durch den Text ziehen, das wirkt hier verkrampft. Der Witz kommt aus der Lage des Teams. Keine Reporterfloskeln wie taumelt, Packung, Abreibung, Schmach, Waffen, liefern müssen, Zitterpartie, mit breiter Brust. Steh auf der Seite des eigenen Teams: lieber anfeuern und warnen als auslachen.

BEISPIEL mit erfundenen Teams, nur für den Ton:
Gut: Team Alpha hat Team Beta in Woche 4 schon einmal geschlagen, mit mageren drei Punkten. Seither ist Beta nicht schlechter geworden, und Max Muster fällt auch noch aus. Wer jetzt seinen besten Ersatzmann auf der Bank vergisst, erklärt das am Montag der ganzen Liga.
Schlecht: Team Alpha zieht als Sturmtief über die Liga, doch am Horizont droht das Tiefdruckgebiet Max Muster.`;

// Gegenlesen (Probelauf vom 2.1.2027: «Favorit» ohne Beleg, Punkte gegen den falschen Gegner, falsche Zahl verbleibender Spiele)
const PROOF_PROMPT = `Du prüfst zwei kurze Vorschautexte zu einem Fantasy-Football-Spiel gegen die gelieferten Fakten. Suche nur Aussagen, die den Fakten widersprechen oder die etwas Nachprüfbares behaupten, das dort nicht steht: Punkte, Wochen, Gegner (hat der Spieler die Punkte wirklich gegen dieses Team geholt?), Sieger früherer Duelle, Bilanz, Platz, Serien, Anzahl verbleibender Spiele, Favoritenrolle, Verletzungen. Auch falsch: ein Satz, der beim falschen Team steht, oder ein Satz, der auf Deutsch keinen Sinn ergibt.
Erlaubt und kein Fehler sind Meinungen, Bilder, Übertreibungen, Anfeuern, Hoffnungen und gerundete Umschreibungen wie "knapp" oder "deutlich", wenn sie zum Resultat passen.
Antworte nur mit OK, wenn alles stimmt. Sonst pro Fehler eine Zeile: das Zitat, dann in einem Satz, was daran falsch ist.`;
async function proofread(raw, facts) {
  const answer = await requestComplete(`FAKTEN:\n${facts}\n\nTEXTE:\n${raw}`, PROOF_PROMPT, MAX_TOKENS);
  return /^\W*OK\b/.test(answer) ? '' : answer;
}

/* ---- Fakten ---- */

const sideOf = (g, id) => (g.homeId === id ? { my: g.homeScore, them: g.awayScore, opp: g.awayName, oppId: g.awayId } : { my: g.awayScore, them: g.homeScore, opp: g.homeName, oppId: g.homeId });
const verb = (x) => (x.my > x.them ? 'gewonnen' : x.my < x.them ? 'verloren' : 'unentschieden gespielt');

function gamesBefore(d, week, id) {
  return d.scoreboard.filter((w) => w.week < week).flatMap((w) => w.games
    .filter((g) => g.winner && g.winner !== 'UNDECIDED' && (g.homeId === id || g.awayId === id)).map((g) => ({ week: w.week, ...sideOf(g, id) })));
}
export function recordOf(games) {
  const r = games.filter((g) => g.week <= REGULAR_WEEKS), n = (f) => r.filter(f).length, t = n((g) => g.my === g.them);
  return `${n((g) => g.my > g.them)}-${n((g) => g.my < g.them)}${t ? '-' + t : ''}`;
}
function streakText(games) {
  if (!games.length) return '';
  const last = Math.sign(games.at(-1).my - games.at(-1).them);
  let n = 0;
  while (n < games.length && Math.sign(games[games.length - 1 - n].my - games[games.length - 1 - n].them) === last) n++;
  return last && n >= 2 ? `Aktuelle Serie: ${n} ${last > 0 ? 'Siege' : 'Niederlagen'} in Folge.` : '';
}

// Spieler im aktuellen Kader mit ihrem Schnitt als Starter dieses Teams
function players(d, week, id) {
  const roster = d.roster ? [...(d.roster.find((t) => t.id === id)?.starters || []), ...(d.roster.find((t) => t.id === id)?.bench || [])]
    : Object.entries(d.lineups[week - 1] || {}).filter(([, v]) => v[0] === id).map(([pid]) => ({ playerId: pid, ...d.players[pid] }));
  return roster.filter((p) => p.playerId != null && p.name).map((p) => {
    const weeks = Object.keys(d.lineups).map(Number).filter((w) => w < week).sort((a, b) => a - b);
    const started = weeks.map((w) => d.lineups[w][p.playerId]).filter((v) => v && v[0] === id && v[1]).map((v) => v[2] || 0);
    const last = d.lineups[week - 1]?.[p.playerId];
    return { name: p.name, pos: POS[p.pos] || p.pos, team: p.proTeam, proj: p.proj, status: p.injuryStatus, starts: started.length, avg: started.length ? avg(started) : 0, last: last && last[0] === id && last[1] ? last[2] || 0 : null };
  });
}

function teamLines(d, week, id, name) {
  const games = gamesBefore(d, week, id), out = [];
  if (!games.length) {
    const names = players(d, week, id).filter((p) => p.proj > 0).sort((a, b) => b.proj - a.proj).slice(0, 4).map((p) => `${p.name} (${p.pos})`);
    return [`${name}: noch kein Spiel in dieser Saison, Bilanz 0-0.`, ...(names.length ? [`Die grössten Hoffnungsträger im Kader: ${names.join(', ')}.`] : [])];
  }
  const conf = d.conf?.find((t) => t.id === id);
  out.push(`${name}: Bilanz ${recordOf(games)}${week > REGULAR_WEEKS ? ' in der regulären Saison' : ''}${conf ? `, Platz ${conf.rank} in der ${conf.conf}` : ''}.`);
  const all = avg(games.map((g) => g.my));
  out.push(`Im Schnitt ${f1(all)} Punkte pro Spiel${games.length >= 6 ? `, in den letzten drei Spielen ${f1(avg(games.slice(-3).map((g) => g.my)))}` : ''}.`);
  const l = games.at(-1), stage = l.week > REGULAR_WEEKS ? playoffDuel(d, l.week, id, l.oppId)?.[1].label : '';
  out.push(`Letztes Spiel (Woche ${l.week}${stage ? ', ' + stage : ''}): ${f1(l.my)}:${f1(l.them)} gegen ${l.opp} ${verb(l)}.`);
  out.push(streakText(games));
  const list = players(d, week, id), fit = (p) => !/OUT|RESERVE|SUSP|DOUBT/.test(p.status || '') && !(p.team && d.byes?.[p.team] === week);
  const top = list.filter((p) => p.starts >= 3 && fit(p)).sort((a, b) => b.avg - a.avg).slice(0, 3);
  if (top.length) out.push(`Beste Starter im Kader: ${top.map((p) => `${p.name} (${p.pos}) mit ${f1(p.avg)} Punkten im Schnitt`).join(', ')}.`);
  const hot = list.filter((p) => p.last != null && fit(p)).sort((a, b) => b.last - a.last)[0];
  if (hot && hot.last >= 20) out.push(`Stärkster Starter in Woche ${l.week} gegen ${l.opp}: ${hot.name} (${hot.pos}) mit ${f1(hot.last)} Punkten.`);
  const missing = list.filter((p) => p.starts >= 3 && p.avg >= 8).sort((a, b) => b.avg - a.avg);
  const notes = missing.filter((p) => OUT[p.status]).slice(0, 3).map((p) => `${p.name} (${p.pos}, sonst ${f1(p.avg)} Punkte im Schnitt) ${OUT[p.status]}`)
    .concat(missing.filter((p) => p.team && d.byes?.[p.team] === week).slice(0, 3).map((p) => `${p.name} (${p.pos}, sonst ${f1(p.avg)} Punkte im Schnitt) hat spielfrei`));
  if (notes.length) out.push(`Personal, Stand Dienstag: ${notes.join('; ')}.`);
  const p = d.picture?.find((t) => t.id === id);
  if (p && week <= REGULAR_WEEKS) {
    out.push(p.status === 'eliminated' ? 'Die Playoffs sind nicht mehr möglich.' : p.clinched ? 'Der Playoff-Platz ist schon sicher.'
      : p.status === 'in' ? 'Stünde jetzt in den Playoffs, der Platz ist aber noch nicht sicher.' : p.winsBehind ? `Liegt ${p.winsBehind} ${p.winsBehind === 1 ? 'Sieg' : 'Siege'} hinter dem letzten Playoff-Platz.` : '');
  }
  return out.filter(Boolean);
}

function playoffDuel(d, week, a, b) {
  const has = (x, id) => x.teamA?.id === id || x.teamB?.id === id;
  return [...Object.entries(d.bracket?.champBracket || {}), ...Object.entries(d.bracket?.consBracket || {})].find(([, x]) => x?.week === week && has(x, a) && has(x, b));
}
function stakes(d, week, g) {
  if (week <= REGULAR_WEEKS) return `Reguläre Saison, Woche ${week} von ${REGULAR_WEEKS}. ${week === REGULAR_WEEKS ? 'Es ist das letzte Spiel der regulären Saison.' : `Mit diesem Spiel sind es noch ${REGULAR_WEEKS - week + 1} Spiele in der regulären Saison.`}`;
  const duel = playoffDuel(d, week, g.homeId, g.awayId);
  if (!duel) return 'Ein Spiel nach der regulären Saison.';
  const [key, x] = duel;
  if (key === 'final') return 'Das FINALE: Der Sieger ist Meister und bekommt den Champions Ring.';
  if (/^semi/.test(key)) return 'Ein HALBFINALE: Der Sieger steht im Finale, der Verlierer spielt um Platz 3.';
  return `Platzierungsspiel nach der regulären Saison (${x.label}). Der Titel ist für beide nicht mehr möglich.${week === 17 ? ' Es ist für beide das letzte Spiel der Saison.' : ''}`;
}

/** Auftrag für ein Duell. Nur Zahlen, die hier stehen, darf der Text nennen. */
export function buildMatchupPrompt(d, week, g) {
  const duels = gamesBefore(d, week, g.homeId).filter((x) => x.oppId === g.awayId);
  const h2h = duels.length
    ? 'Bisherige Duelle in dieser Saison: ' + duels.map((x) => `Woche ${x.week} ${x.my === x.them ? `${f1(x.my)}:${f1(x.them)} unentschieden` : x.my > x.them ? `${g.homeName} gewann ${f1(x.my)}:${f1(x.them)}` : `${g.awayName} gewann ${f1(x.them)}:${f1(x.my)}`}`).join(', ') + '.'
    : 'Es ist das erste Duell der beiden in dieser Saison.';
  return `Woche ${week}, noch nicht gespielt: ${g.homeName} gegen ${g.awayName}.\n${stakes(d, week, g)}\n${h2h}\n\n`
    + `ERSTES TEAM\n${teamLines(d, week, g.homeId, g.homeName).join('\n')}\n\nZWEITES TEAM\n${teamLines(d, week, g.awayId, g.awayName).join('\n')}\n\n`
    + `Schreibe jetzt die zwei Absätze: zuerst den für ${g.homeName}, dann den für ${g.awayName}.`;
}

// Was der allgemeine Faktencheck nicht wissen kann: Spitznamen fremder Teams und ein Finale, das keines ist
export function previewIssue(raw, g, final) {
  const parts = raw.split(/\n\s*\n/);
  for (const [team, n] of Object.entries(TEAM_NICKNAMES)) {
    const nick = n.text.replace(/^(?:die|der|das) /, '');
    const text = raw.replaceAll(team, '');
    if (team !== g.homeName && team !== g.awayName && new RegExp(`\\b${nick}\\b`).test(text)) return `"${nick}" ist der Spitzname von ${team}, das Team spielt hier nicht mit.`;
  }
  if (!final && parts.some((p) => /(?<!Halb)\b(?:Finale|Finals?|Endspiel|Saisonfinale)\b/.test(p))) return 'Dieses Spiel ist kein Finale, auch nicht im übertragenen Sinn.';
  return '';
}

/** Trennt die Antwort in die zwei Texte. Fehlt einer oder gehört er zum falschen Team, gilt das Duell als misslungen. */
export function splitPreview(raw, g) {
  const parts = raw.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (parts.length !== 2) throw new Error(`zwei Absätze erwartet, ${parts.length} bekommen`);
  parts.forEach((p, i) => {
    const own = i ? g.awayName : g.homeName;
    if (!p.includes(own)) throw new Error(`${own} kommt im eigenen Text nicht vor`);
    if (p.split(' ').length < 15) throw new Error(`Text für ${own} ist zu kurz`);
  });
  return { [g.homeId]: parts[0], [g.awayId]: parts[1] };
}

async function loadData(week, live) {
  const read = async (name, fallback) => readJsonSafe(name + '.json', fallback);
  const d = {
    scoreboard: (await read('scoreboard', { data: [] })).data, lineups: (await read('weekly-lineups', { weeks: {} })).weeks,
    byes: (await read('injuries', {})).byes || {}, bracket: await read('playoff-bracket', {}), roster: null, picture: null
  };
  d.conf = (await read('conference-standings-history', { snapshots: [] })).snapshots.find((s) => s.key === `week-${Math.min(week - 1, REGULAR_WEEKS)}`)?.teams;
  const roster = (await read('roster', { data: [] })).data;
  if (live) {
    d.roster = roster;
    const picture = await read('playoff-picture', {});
    if (picture.throughWeek === week - 1) d.picture = picture.teams;
  } else {
    // Nachgestellte Woche: Kader aus der Aufstellung der Vorwoche, ohne Verletzungen und Playoff-Stand
    globalThis.window = globalThis;
    runInThisContext(readFileSync(new URL('../lineups.js', import.meta.url), 'utf8'));
    d.players = globalThis.PlaybookLineups.buildPlayers((await read('power-rankings', { data: [] })).data, roster, (await read('transactions', { data: [] })).data);
  }
  return d;
}

async function main() {
  const args = process.argv.slice(2), option = args.indexOf('--woche'), print = args.includes('--print'), onlyFacts = args.includes('--fakten');
  const { data: scoreboard } = await readJsonSafe('scoreboard.json', { data: [] });
  const next = computeLastCompletedWeek(scoreboard) + 1, week = option >= 0 ? Number(args[option + 1]) : next;
  const games = scoreboard.find((w) => w.week === week)?.games || [];
  if (!games.length || (week === next && games.some((g) => g.winner !== 'UNDECIDED'))) { console.log('Keine kommenden Spiele, keine Duell-Vorschauen.'); return; }
  const d = await loadData(week, week === next);
  if (onlyFacts) { games.forEach((g) => console.log(buildMatchupPrompt(d, week, g) + '\n\n----\n')); return; }
  if (!process.env.ANTHROPIC_API_KEY) { console.log('Kein ANTHROPIC_API_KEY, keine Duell-Vorschauen.'); return; }

  const file = await readJsonSafe('matchup-previews.json', { data: {} });
  const entry = (!print && file.data[week]) || { week, teams: {} };
  const recent = Object.values(file.data).sort((a, b) => b.week - a.week).slice(0, 2).flatMap((w) => Object.values(w.teams));
  let written = 0;
  // Alle Duelle gleichzeitig: nacheinander dauerte der Probelauf über fünf Minuten
  await Promise.all(games.map(async (g) => {
    if (entry.teams[g.homeId] && entry.teams[g.awayId]) return;
    try {
      const facts = buildMatchupPrompt(d, week, g), final = playoffDuel(d, week, g.homeId, g.awayId)?.[0] === 'final';
      let texts = null, note = '';
      for (let i = 1; !texts; i++) {
        const raw = await callClaude(facts + note, MATCHUP_PREVIEW_PROMPT, MAX_TOKENS, {
          recent, facts, angle: ANGLE,
          checks: { words: [70, 110], records: { [g.homeName]: [recordOf(gamesBefore(d, week, g.homeId))], [g.awayName]: [recordOf(gamesBefore(d, week, g.awayId))] } }
        });
        try {
          const issue = previewIssue(raw, g, final);
          if (issue) throw new Error(issue);
          const split = splitPreview(raw, g), wrong = await proofread(raw, facts);
          if (wrong) throw new Error(wrong);
          texts = split;
        } catch (e) {
          if (i === TRIES) throw e;
          console.log(`Duell-Vorschau, Versuch ${i}: ${e.message}`);
          note = `\n\nDEIN LETZTER VERSUCH:\n${raw}\n\nDARAN WAR FALSCH:\n${e.message}\n\nSchreib beide Absätze noch einmal und verbessere diese Stellen.`;
        }
      }
      Object.assign(entry.teams, texts);
      written++;
      console.log(`Duell-Vorschau Woche ${week}: ${g.homeName} gegen ${g.awayName}${print ? `\n${texts[g.homeId]}\n\n${texts[g.awayId]}\n` : ''}`);
    } catch (e) {
      console.error(`Duell-Vorschau ${g.homeName} gegen ${g.awayName} fehlgeschlagen:`, e.message);
    }
  }));
  if (!written || print) return;
  entry.generatedAt = nowIso();
  await writeJson('matchup-previews.json', { lastUpdated: nowIso(), data: { ...file.data, [week]: entry } });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
