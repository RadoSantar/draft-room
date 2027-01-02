// Hält am Spieltag live-daten/woche.json aktuell: Aufstellungen (Liga-Login nötig), dazu Punkte, Verlauf der Siegchance und
// «Zuletzt gepunktet». Läuft in .github/workflows/live-aufstellungen.yml. Den Rest holt der Browser selbst (live-echt.js).
// Aufruf: node scripts/live-aufstellungen.mjs einmal | bis <ISO-Zeit>
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fetchLeague, readJsonSafe, SEASON } from './espn-client.mjs';
import '../live-punkte.js';
import '../live-echt.js';

const { LivePunkte: P, PlaybookLiveEcht: L } = globalThis;
const FILE = 'live-daten/woche.json';
const BENCH = [20, 21]; // Bank und IR
const CHECK_MS = 2 * 60e3, SAVE_MS = 10 * 60e3, JOB_MS = 5.4 * 3600e3;
const started = Date.now();
const [mode, until] = process.argv.slice(2);
const end = mode === 'bis' ? Date.parse(until) : 0;

const scoreboard = (await readJsonSafe('scoreboard.json', { data: [] })).data;
const names = {};
scoreboard.forEach((w) => w.games.forEach((g) => { names[g.homeId] = g.homeName; names[g.awayId] = g.awayName; }));
const bracket = await readJsonSafe('playoff-bracket.json', {});
const playoff = [bracket.champBracket, bracket.consBracket].flatMap((b) => Object.values(b || {})).filter((g) => g && g.teamA && g.teamB);
function labelOf(week, a, b) {
  const g = playoff.find((x) => x.week === week && [x.teamA.id, x.teamB.id].includes(a) && [x.teamA.id, x.teamB.id].includes(b));
  return g ? g.label : 'Woche ' + week;
}
// Erste Woche mit einem offenen Spiel
const week = scoreboard.map((w) => ({ n: w.week, open: w.games.some((g) => g.winner === 'UNDECIDED') })).filter((w) => w.open).map((w) => w.n).sort((a, b) => a - b)[0];
if (!week) { console.log('Keine offene Woche.'); process.exit(0); }

let old = null;
try { old = JSON.parse(await readFile(FILE, 'utf8')); } catch { /* erster Lauf */ }
if (old && old.week !== week) old = null;
let feed = old?.feed || [], history = old?.history || null, lastPoints = old?.points || null, savedLineups = JSON.stringify(old?.lineups || null), savedAt = 0;

async function round() {
  const data = await fetchLeague(['mBoxscore', 'mMatchupScore'], week);
  const games = data.schedule.filter((g) => g.matchupPeriodId === week && g.home?.teamId && g.away?.teamId);
  const lineups = {}, official = {};
  for (const side of games.flatMap((g) => [g.home, g.away])) {
    const starters = (side.rosterForCurrentScoringPeriod?.entries || []).filter((e) => !BENCH.includes(e.lineupSlotId));
    lineups[side.teamId] = starters.map((e) => e.playerId);
    official[side.teamId] = starters.reduce((s, e) => s + (e.playerPoolEntry?.appliedStatTotal || 0), 0);
  }
  // Reihenfolge wie im Spielplan der Seite: Titelspiele zuerst
  const order = scoreboard.find((w) => w.week === week).games;
  const file = { season: SEASON, week, duels: order.map((g) => ({ label: labelOf(week, g.homeId, g.awayId), homeId: g.homeId, home: names[g.homeId], awayId: g.awayId, away: names[g.awayId] })), lineups };
  const [players, nfl] = await Promise.all([L.fetchPlayers(SEASON, week, L.ids(file)), L.fetchGames(week)]);
  const at = Date.now(), stand = L.build(file, players, nfl, at);
  const diff = stand.duels.flatMap((d) => [d.home, d.away]).map((t) => [t.name, t.points, Math.round(official[t.id] * 10) / 10]).filter((x) => Math.abs(x[1] - x[2]) > 0.05);
  const live = Object.values(nfl).some((g) => g.state === 'in');
  console.log(new Date(at).toISOString(), live ? 'live' : 'Pause', diff.length ? 'Abweichung (selbst/offiziell): ' + diff.map((x) => x.join(' ')).join(', ') : 'Punkte gleich wie offiziell');
  if (lastPoints) feed = L.gains(lastPoints, stand, at).concat(feed).slice(0, 12);
  lastPoints = L.pointsOf(players);
  const lineupChanged = JSON.stringify(lineups) !== savedLineups;
  if (!lineupChanged && savedAt && (!live || at - savedAt < SAVE_MS)) return;
  history = stand.duels.map((d, i) => [...(history?.[i] || []), [at, Math.round(P.chance(d.home, d.away) * 1000) / 1000]]);
  // Gilt bis 12 Stunden nach dem letzten Spiel der Woche
  const lastGame = Math.max(...Object.values(nfl).map((g) => g.start));
  await mkdir('live-daten', { recursive: true });
  await writeFile(FILE, JSON.stringify({ ...file, at, until: lastGame + 12 * 3600e3, points: lastPoints, players, games: nfl, feed, history }));
  savedLineups = JSON.stringify(lineups);
  savedAt = at;
  push();
}
function git(...args) { return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString(); }
function push() {
  git('add', FILE);
  try { git('diff', '--cached', '--quiet'); return; } catch { /* es gibt Änderungen */ }
  git('commit', '-q', '-m', 'Live-Daten');
  for (let i = 0; i < 4; i++) {
    try { git('push', '-q', 'origin', 'HEAD:' + process.env.GITHUB_REF_NAME); return; }
    catch { git('pull', '-q', '--rebase', 'origin', process.env.GITHUB_REF_NAME); }
  }
  console.error('Push nicht gelungen, nächster Versuch beim nächsten Speichern.');
}

let failures = 0;
for (;;) {
  try { await round(); failures = 0; }
  catch (e) { failures++; console.error('Runde fehlgeschlagen:', e.message); if (!end || failures > 30) process.exit(1); }
  if (Date.now() + CHECK_MS > end || Date.now() - started > JOB_MS) break;
  await new Promise((r) => setTimeout(r, CHECK_MS));
}
