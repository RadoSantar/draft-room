// Saisonwechsel: legt die laufende Saison ins Archiv und macht die Seite leer für die neue. Anleitung: docs/saisonwechsel.md
//   node scripts/new-season.mjs 2027 --check   prüft nur und ändert nichts
//   node scripts/new-season.mjs 2027
//   --frueh erlaubt den Wechsel mehr als einen Monat vor dem Draft
// Läuft nie automatisch. Kein Text geht verloren: Zuerst wird alles kopiert und verglichen, erst dann geleert.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import '../season-config.js';

const root = new URL('../', import.meta.url);
const data = (name) => new URL(`data/${name}`, root);
const json = (name) => JSON.parse(readFileSync(data(`${name}.json`), 'utf8'));
const config = globalThis.PlaybookConfig;
const old = config.current, next = Number(process.argv[2]), target = data(`archiv/${old}/`);

globalThis.window = globalThis;
runInThisContext(readFileSync(new URL('season.js', root), 'utf8'), { filename: 'season.js' });
const S = globalThis.PlaybookSeason;

// ---------- Prüfen ----------
const problems = [];
const bracket = json('playoff-bracket'), archive = json('season-archive');
const matches = [bracket.champBracket, bracket.consBracket].flatMap((b) => Object.values(b || {}));
if (next !== old + 1) problems.push(`Die laufende Saison ist ${old}, die nächste wäre ${old + 1}. Aufruf: node scripts/new-season.mjs ${old + 1}`);
if (!S.isOver(bracket)) problems.push(`Das Finale ${old} ist noch nicht entschieden.`);
else if (matches.some((m) => !m.winner)) problems.push(`Noch nicht alle Platzierungsspiele ${old} sind entschieden.`);
if (!archive.seasons[old]) problems.push(`Awards und Rekorde ${old} fehlen in season-archive.json (scripts/archive-season.mjs).`);
const recap = existsSync(data('season-recap.json')) ? json('season-recap') : {};
const teams = json('standings').data;
if (String(recap.season) !== String(old) || !recap.recap || teams.some((t) => !recap.teams?.[t.id]?.recap)) problems.push(`Die Saison-Rückblicke ${old} sind nicht vollständig.`);
if (existsSync(target)) problems.push(`data/archiv/${old}/ gibt es schon.`);

const plan = config.seasons[next];
if (!plan) problems.push(`In season-config.js fehlt der Block für ${next}.`);
else {
  const weeks = Array.from({ length: 17 }, (_, i) => plan.weeks?.[i + 1] || '');
  // Nur die letzten Wochen reichen in den Januar
  if (weeks.some((w, i) => !new RegExp(`^\\d\\d\\.\\d\\d\\.(\\d{4})?–\\d\\d\\.\\d\\d\\.(${next}${i > 13 ? `|${next + 1}` : ''})$`).test(w))) problems.push(`Die Termine der Wochen 1 bis 17 für ${next} sind unvollständig oder haben ein falsches Jahr.`);
  for (const key of ['finalKickoff', 'offseasonFrom']) if (!(new Date(plan.events?.[key]) > new Date(`${next}-12-01`))) problems.push(`events.${key} für ${next} fehlt oder ist falsch.`);
  const draft = new Date(plan.events?.drafted);
  if (!(draft > new Date(`${next}-07-15`) && draft < new Date(plan.events?.finalKickoff))) problems.push(`events.drafted für ${next} fehlt oder ist falsch, das ist der Termin des Drafts ${next}.`);
  else if (draft - Date.now() > 31 * 864e5 && !process.argv.includes('--frueh')) problems.push(`Der Draft ist erst am ${draft.toLocaleDateString('de-CH')}. Gewechselt wird einen Monat davor.`);
  const unknown = Object.keys(plan.conferences || {}).filter((name) => !teams.some((t) => t.name === name));
  if (unknown.length) problems.push(`Diese Teams aus den Conferences ${next} gibt es ${old} nicht: ${unknown.join(', ')}. Bei einem neuen Namen zuerst die Teamnamen der Seite nachführen.`);
  const conf = Object.values(plan.conferences || {});
  if (['NFC', 'AFC'].some((c) => conf.filter((x) => x === c).length !== 5)) problems.push(`Für ${next} braucht es je fünf Teams in NFC und AFC.`);
}
if (problems.length) {
  console.error('Saisonwechsel nicht möglich:\n- ' + problems.join('\n- '));
  process.exit(1);
}
if (process.argv.includes('--check')) {
  console.log(`Alles bereit für den Wechsel von ${old} auf ${next}.`);
  process.exit(0);
}

// ---------- Archivieren ----------
const files = readdirSync(data('')).filter((f) => f.endsWith('.json') && !config.sharedFiles.includes(f.slice(0, -5)));
mkdirSync(target, { recursive: true });
for (const f of files) {
  copyFileSync(data(f), new URL(f, target));
  if (!readFileSync(data(f)).equals(readFileSync(new URL(f, target)))) throw new Error(`Kopie von ${f} stimmt nicht, abgebrochen. Es wurde nichts geleert.`);
}
// Die Texte kennen frühere Meister und Rekorde nur aus league-history.json. Einträge von Hand haben Vorrang.
writeFileSync(data('league-history.json'), JSON.stringify(S.withArchive(json('league-history'), archive), null, 2) + '\n');

// ---------- Leeren ----------
// Bis zum ersten Sync nach dem Draft stehen die Teams mit 0-0 da, damit Team-Seite und Suche sie kennen
const start = teams.map(({ id, name }) => ({ id, name, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, streakType: null, streakLength: 0 }));
const emptyMatch = (m) => ({ ...m, teamA: null, teamB: null, scoreA: null, scoreB: null, winner: null });
const emptyRound = (r) => Object.fromEntries(Object.entries(r).map(([k, m]) => [k, emptyMatch(m)]));
const gags = json('running-gags').teams;
const empty = {
  // Vom nächsten Sync neu geschrieben
  scoreboard: { data: [] }, standings: { data: start }, roster: { data: [] }, transactions: { data: [] }, 'power-rankings': { data: [] },
  'playoff-picture': { throughWeek: 0, teams: [] },
  'playoff-bracket': { throughWeek: 0, seeds: [], champBracket: emptyRound(bracket.champBracket), consBracket: emptyRound(bracket.consBracket) },
  'rostered-ids': { ids: [] }, 'waiver-trends': { added: [], dropped: [] },
  // Wächst Woche für Woche. Bliebe es stehen, hielte der Sync alles für erledigt.
  'game-recaps': { data: {} }, 'week-recaps': { data: {} }, 'week-previews': { data: {} },
  'season-stats': { teams: {}, players: {}, records: { topWeeklyPerformances: [] }, weeksArchived: [] },
  'season-personality': { weeksArchived: [], teams: {} }, 'power-rating': { weeksApplied: [], ratings: {} },
  'power-rankings-history': { snapshots: [] }, 'conference-standings-history': { snapshots: [] },
  'suggestion-history': { entries: [] }, 'weekly-lineups': { weeks: {} }, 'live-snapshots': { week: null, snapshots: [] },
  'transaction-analyses': { moves: {}, weeks: {}, crown: null, tradeBalance: [], waiverBalance: [] },
  // Von Hand geschrieben, für die neue Saison neu anlegen. Running Gags dürfen weiterleben.
  'team-content': [],
  'running-gags': { teams: Object.fromEntries(Object.entries(gags).map(([t, list]) => [t, list.map((g) => ({ ...g, weeks: [] }))])) }
};
// Fehlen diese, rechnen und schreiben die Skripte sie neu
const gone = ['season-recap', 'season-stories', 'wrapped-story', 'draft-points'];
for (const f of files) {
  const name = f.slice(0, -5);
  if (empty[name]) writeFileSync(data(f), JSON.stringify(empty[name]));
  else if (gone.includes(name)) rmSync(data(f));
  else console.warn(`ACHTUNG: ${f} ist hier nicht bekannt und bleibt stehen. Prüfen, ob die Datei zur Saison gehört, und hier ergänzen.`);
}

// ---------- Umstellen ----------
const file = new URL('season-config.js', root);
writeFileSync(file, readFileSync(file, 'utf8').replace(`var CURRENT = ${old};`, `var CURRENT = ${next};`));
const version = /shared\.js\?v=(\w+)/.exec(readFileSync(new URL('start.html', root), 'utf8'))[1];
for (const f of readdirSync(root).filter((x) => x.endsWith('.html'))) {
  const page = new URL(f, root);
  writeFileSync(page, readFileSync(page, 'utf8').replaceAll(`?v=${version}"`, `?v=saison${next}"`));
}
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/build-calendar.mjs', root))], { stdio: 'inherit' });
console.log(`${files.length} Dateien liegen in data/archiv/${old}/. Laufende Saison ist ${next}.`);
