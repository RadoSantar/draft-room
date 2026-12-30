// Schreibt data/liga.ics, den abonnierbaren Kalender der Liga.
// Termine kommen aus shared.js (WEEK_DATES, SEASON_EVENTS), Duelle aus data/scoreboard.json.
// Läuft im ESPN-Sync mit. Nach einer Änderung an den Terminen in shared.js einmal von Hand starten:
//   node scripts/build-calendar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import '../calendar.js';

const root = new URL('../', import.meta.url);
const shared = readFileSync(new URL('shared.js', root), 'utf8');
function literal(name) {
  const m = new RegExp(`var ${name} = (\\{[\\s\\S]*?\\});`).exec(shared);
  if (!m) throw new Error(`${name} fehlt in shared.js`);
  return Function(`return ${m[1]}`)();
}
const scoreboard = JSON.parse(readFileSync(new URL('data/scoreboard.json', root), 'utf8')).data;
const { events, ics } = globalThis.PlaybookCalendar;
const list = events(literal('WEEK_DATES'), literal('SEASON_EVENTS'), scoreboard);
writeFileSync(new URL('data/liga.ics', root), ics(list));
console.log(`data/liga.ics: ${list.length} Termine`);
