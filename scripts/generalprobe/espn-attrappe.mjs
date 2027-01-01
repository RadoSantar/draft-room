// Vorladen mit node --import: ersetzt ESPN und Claude für die Generalprobe. Der echte Sync läuft damit unverändert durch,
// mit erfundenen Resultaten der Woche 17. Es geht keine einzige Anfrage ins Netz.
import { readFileSync, existsSync, appendFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import { RESULTATE, ZWISCHENSTAENDE } from './resultate.mjs';
import { POS_MAP, TEAM_ABBR } from '../scoring.mjs';

const root = new URL('../../', import.meta.url);
const json = (n) => JSON.parse(readFileSync(new URL(`data/${n}.json`, root), 'utf8'));
// Beim Start gelesen, bevor der Sync die Dateien überschreibt
const scoreboard = json('scoreboard').data, standings = json('standings').data, power = json('power-rankings').data, roster = json('roster').data;
const lineups = json('weekly-lineups').weeks, draftPoints = json('draft-points').points;
globalThis.__probeTx = json('transactions').data;
globalThis.window = globalThis;
runInThisContext(readFileSync(new URL('lineups.js', root), 'utf8'));
const players = { ...globalThis.PlaybookLineups.buildPlayers(power, roster, globalThis.__probeTx) };
delete globalThis.window;
const posId = Object.fromEntries(Object.entries(POS_MAP).map(([k, v]) => [v, Number(k)]));
const teamId = Object.fromEntries(Object.entries(TEAM_ABBR).map(([k, v]) => [v, Number(k)]));
json('suggestion-history').entries.forEach((e) => { players[e.player.id] = { ...e.player, free: true }; });
power.forEach((t) => t.board.forEach((p) => { players[p.id] = { ...players[p.id], name: p.name, pos: p.pos, proTeam: p.team, adp: p.adp, proj: p.proj }; }));
const squad = {};
roster.forEach((t) => { squad[t.id] = [...t.starters, ...t.bench]; squad[t.id].forEach((p) => { players[p.playerId] = { ...p, free: false }; }); });
// Transfers seit dem letzten Sync, damit Kader und Aufstellungen dazu passen
globalThis.__probeTx.forEach((t) => {
  const m = /(?:holt|auf) (.+?) \((\w+), (\w+)\)/.exec(t.detail);
  if (m && t.playerId != null && !players[t.playerId]?.pos) players[t.playerId] = { name: m[1], pos: m[2], proTeam: m[3], adp: 170, proj: null };
  if (t.week !== 17 || !['WAIVER', 'FREEAGENT'].includes(t.type)) return;
  const own = squad[t.teamId];
  if (!own.some((p) => p.playerId === t.playerId)) own.push({ ...players[t.playerId], playerId: t.playerId });
  if (t.dropPlayerId != null) squad[t.teamId] = own.filter((p) => p.playerId !== t.dropPlayerId);
});

// ---- Woche 17: Spielerpunkte, die genau das gewünschte Teamtotal ergeben ----
let seed = 17;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const half = (x) => Math.round(x * 2) / 2;
const BASE = { QB: 27, RB: 15, WR: 14, TE: 10, K: 8, DST: 7 };
if (!lineups[17] && !process.env.PROBE_VORHER) {
  const week = (lineups[17] = {});
  RESULTATE.forEach((g) => [['homeId', 'homeScore'], ['awayId', 'awayScore']].forEach(([id, score]) => {
    const t = roster.find((x) => x.id === g[id]), start = t.starters.filter((p) => squad[t.id].some((x) => x.playerId === p.playerId));
    const raw = start.map((p) => BASE[p.pos] * (0.45 + rnd() * 1.1)), sum = raw.reduce((a, b) => a + b, 0);
    const pts = raw.map((x) => half(x / sum * g[score]));
    pts[pts.indexOf(Math.max(...pts))] += g[score] - pts.reduce((a, b) => a + b, 0);
    start.forEach((p, i) => { week[p.playerId] = [t.id, 1, pts[i]]; });
    squad[t.id].filter((p) => !start.some((x) => x.playerId === p.playerId)).forEach((p) => { week[p.playerId] = [t.id, 0, p.injuryStatus === 'INJURY_RESERVE' ? 0 : half(BASE[p.pos] * rnd())]; });
  }));
}
// Zwischenstände vom Wochenende, wie sie der Live-Schnappschuss sammelt
if (existsSync(new URL('data/live-snapshots.json', root))) {
  const live = json('live-snapshots');
  const { writeFileSync } = await import('node:fs');
  if (live.week === 17 && !live.probe) writeFileSync(new URL('data/live-snapshots.json', root), JSON.stringify({ ...live, probe: true, snapshots: [...live.snapshots, ...ZWISCHENSTAENDE] }));
}

const tier = (g) => g.playoffTier || 'NONE';
const schedule = scoreboard.flatMap(({ week, games }) => games.map((g) => {
  if (week === 17 && process.env.PROBE_VORHER) return { matchupPeriodId: week, playoffTierType: tier(g), winner: 'UNDECIDED', home: { teamId: g.homeId, totalPoints: 0 }, away: { teamId: g.awayId, totalPoints: 0 } };
  const r = week === 17 ? RESULTATE.find((x) => x.homeId === g.homeId && x.awayId === g.awayId) : g;
  if (!r) throw new Error('Paarung ohne erfundenes Resultat: ' + g.homeName + ' – ' + g.awayName);
  return { matchupPeriodId: week, playoffTierType: tier(g), winner: week === 17 ? (r.homeScore > r.awayScore ? 'HOME' : 'AWAY') : g.winner,
    home: { teamId: g.homeId, totalPoints: r.homeScore }, away: { teamId: g.awayId, totalPoints: r.awayScore } };
}));
const projStats = (pos, v) => ({ QB: { 24: v * 10 }, RB: { 24: v * 10 }, WR: { 24: v * 10 }, TE: { 24: v * 10 }, K: { 86: v }, DST: { 210: 17, 120: 340, 127: 5100, 99: v } })[pos];
const player = (id) => {
  const p = players[id];
  if (!p) return null;
  return { id: Number(id), fullName: p.name, defaultPositionId: posId[p.pos], proTeamId: teamId[p.proTeam], injuryStatus: p.injuryStatus || undefined,
    ownership: { averageDraftPosition: p.adp }, stats: p.proj == null ? [] : [{ statSourceId: 1, statSplitTypeId: 0, seasonId: 2026, stats: projStats(p.pos, p.proj) }] };
};
const entry = (id, slot, pts) => ({ lineupSlotId: slot, playerPoolEntry: { appliedStatTotal: pts, player: player(id) } });
const side = (week, tid) => ({ teamId: tid, rosterForCurrentScoringPeriod: { entries: Object.entries(lineups[week] || {}).filter(([, l]) => l[0] === tid).map(([id, l]) => entry(id, l[1] ? 0 : 20, l[2])) } });

// Wochenpunkte: bekannte Wochen aus dem Archiv. Was einem gedrafteten Spieler zum bekannten Total fehlt, kommt in eine Woche ohne Kader.
function weekly(id) {
  const weeks = Object.keys(lineups).map(Number), own = weeks.filter((w) => lineups[w][id]);
  const stats = own.map((w) => ({ w, v: lineups[w][id][2] }));
  const gap = weeks.find((w) => w < 17 && !lineups[w][id]);
  if (draftPoints[id] != null && gap) stats.push({ w: gap, v: half(draftPoints[id] - own.filter((w) => w < 17).reduce((a, w) => a + lineups[w][id][2], 0)) });
  return { player: { id, stats: stats.map(({ w, v }) => ({ seasonId: 2026, statSourceId: 0, statSplitTypeId: 1, scoringPeriodId: w, appliedTotal: v })) } };
}

function espn(url, filter) {
  const views = url.searchParams.getAll('view'), week = Number(url.searchParams.get('scoringPeriodId'));
  if (views.includes('mRoster')) return { teams: standings.map((t) => ({ id: t.id, name: t.name,
    roster: { entries: squad[t.id].map((p) => entry(p.playerId, 0, 0)) },
    record: { overall: { wins: t.wins, losses: t.losses, ties: t.ties, pointsFor: t.pointsFor, pointsAgainst: t.pointsAgainst, streakType: t.streakType, streakLength: t.streakLength } } })) };
  if (views.includes('mScoreboard')) return { schedule };
  if (views.includes('mDraftDetail')) return { draftDetail: { picks: power.flatMap((t) => t.board.map((p) => ({ teamId: t.id, playerId: p.id, roundId: p.r, roundPickNumber: p.rp, overallPickNumber: p.ov }))) } };
  if (views.includes('mBoxscore')) return { schedule: schedule.filter((g) => g.matchupPeriodId === week).map((g) => ({ ...g, home: side(week, g.home.teamId), away: side(week, g.away.teamId) })) };
  if (views.includes('mTransactions2')) return { transactions: [] }; // Transfers bleiben, wie sie sind (siehe bauen.mjs)
  if (views.includes('kona_playercard')) return { players: filter.players.filterIds.value.map(weekly) };
  if (views.includes('kona_player_info')) {
    const want = filter.players.filterIds?.value;
    if (want) return { players: want.map((id) => ({ player: player(id) })).filter((x) => x.player) };
    const slot = { 0: 'QB', 2: 'RB', 4: 'WR', 6: 'TE', 17: 'K', 16: 'DST' }[filter.players.filterSlotIds.value[0]];
    return { players: Object.keys(players).filter((id) => players[id].free && players[id].pos === slot).map((id) => ({ player: player(id) })) };
  }
  throw new Error('Attrappe kennt diese ESPN-Abfrage nicht: ' + url);
}

const { schreibe } = await import('./texte.mjs');
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input);
  if (url.host === 'lm-api-reads.fantasy.espn.com') return Response.json(espn(url, JSON.parse(init.headers?.['x-fantasy-filter'] || '{}')));
  if (url.host === 'api.anthropic.com') {
    const body = JSON.parse(init.body), prompt = body.messages[0].content;
    if (process.env.PROBE_PROMPTS) appendFileSync(process.env.PROBE_PROMPTS, '\n\n########\n' + prompt);
    return Response.json({ content: [{ type: 'text', text: schreibe(prompt, body.system) }], stop_reason: 'end_turn' });
  }
  throw new Error('In der Generalprobe gesperrt: ' + url);
};
