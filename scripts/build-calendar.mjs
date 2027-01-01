// Schreibt data/liga.ics, den abonnierbaren Kalender der Liga.
// Termine kommen aus season-config.js, Duelle aus data/scoreboard.json.
// Läuft im ESPN-Sync mit. Nach einer Änderung an den Terminen einmal von Hand starten:
//   node scripts/build-calendar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import '../calendar.js';
import '../season-config.js';

const root = new URL('../', import.meta.url);
const scoreboard = JSON.parse(readFileSync(new URL('data/scoreboard.json', root), 'utf8')).data;
const { season } = globalThis.PlaybookConfig;
const { events, ics } = globalThis.PlaybookCalendar;
const list = events(season.weeks, season.events, scoreboard);
writeFileSync(new URL('data/liga.ics', root), ics(list));
console.log(`data/liga.ics: ${list.length} Termine`);
