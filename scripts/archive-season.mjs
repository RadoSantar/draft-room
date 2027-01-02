// Speichert nach dem Finale Awards, Rekorde und Endstand der Saison fest in data/season-archive.json, damit sie
// bleiben, wenn die neue Saison die übrigen Daten überschreibt. Läuft nach jedem Dienstags-Sync mit und macht
// nichts, solange das Finale offen ist. Gerechnet wird in season.js, Format siehe dort («Saison-Archiv»).
// Von Hand: node scripts/archive-season.mjs [--print]   (--print schreibt nichts)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const FILE = new URL('data/season-archive.json', root);
const json = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, root), 'utf8'));

globalThis.window = globalThis;
for (const file of ['season.js', 'lineups.js']) runInThisContext(readFileSync(new URL(file, root), 'utf8'), { filename: file });
const S = globalThis.PlaybookSeason, L = globalThis.PlaybookLineups;

const bracket = json('playoff-bracket');
if (!S.isOver(bracket)) {
  console.log('Finale noch offen, nichts zu archivieren.');
} else {
  const year = Number(process.env.ESPN_SEASON || /SEASON = process\.env\.ESPN_SEASON \|\| '(\d{4})'/.exec(readFileSync(new URL('scripts/espn-client.mjs', root), 'utf8'))[1]);
  const standings = json('standings').data, scoreboard = json('scoreboard').data, seasonStats = json('season-stats');
  const power = json('power-rankings').data;
  const lineups = { weeks: json('weekly-lineups').weeks, players: L.buildPlayers(power, json('roster').data, json('transactions').data) };
  lineups.injuries = json('injuries');
  const d = { bracket, standings, scoreboard, seasonStats, power, analyses: json('transaction-analyses'), lineups };
  const monthFile = existsSync(new URL('data/month-awards.json', root)) ? json('month-awards') : {};
  const monthAwards = S.monthSummary(d, monthFile, year);
  const own = {};
  S.closeSeason(own, year, standings, S.seasonSummary(year, scoreboard, standings, seasonStats), bracket);
  const entry = {
    teams: Object.fromEntries(standings.map((t) => [t.id, t.name])),
    season: own.seasons[year], hallOfFame: own.hallOfFame, awards: S.awards(d), weekAwards: S.weekAwards(d), monthAwards, records: S.records(d),
  };
  const archive = existsSync(FILE) ? json('season-archive') : { seasons: {} };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Neues Jahr, aber noch die alten Resultate: ein Jahr darf nie die Werte des Vorjahres übernehmen
  if (archive.seasons[year - 1] && same(archive.seasons[year - 1].season, entry.season)) {
    console.log(`${year}: Resultate sind noch die von ${year - 1}, nichts archiviert.`);
  } else if (process.argv.includes('--print')) {
    console.log(JSON.stringify(entry, null, 2));
  } else if (same(archive.seasons[year], entry)) {
    console.log(`${year}: Archiv ist aktuell.`);
  } else {
    archive.seasons[year] = entry;
    writeFileSync(FILE, JSON.stringify(archive, null, 2) + '\n');
    console.log(`${year}: ${entry.awards.length} Awards und ${entry.records.length} Rekorde archiviert.`);
  }
}
