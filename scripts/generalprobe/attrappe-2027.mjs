// Vorladen mit node --import: ESPN und Claude für die erfundenen ersten Wochen der Saison 2027. Gleiche Kader wie am Ende der Saison 2026.
// PROBE_WOCHE: letzte gespielte Woche (0 = direkt nach dem Draft). Alles ist fest gewürfelt, jeder Lauf ergibt dieselben Resultate.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { POS_MAP, TEAM_ABBR } from '../scoring.mjs';

const done = Number(process.env.PROBE_WOCHE), root = new URL('../../data/', import.meta.url);
const old = (n) => JSON.parse(readFileSync(new URL(`archiv/2026/${n}.json`, root), 'utf8'));
const roster = old('roster').data, board2026 = old('scoreboard').data;
const ranks = JSON.parse(readFileSync(new URL('league-history.json', root), 'utf8')).seasons[2026].finalStandings;
const back = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [v, Number(k)]));
const posId = back(POS_MAP), proId = back(TEAM_ABBR);
let seed = 2027;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const half = (x) => Math.round(x * 2) / 2;

// ---- Spieler: die Projektion vom Saisonende 2026 deckt nur noch wenige Wochen ab, hier je Position auf eine ganze Saison hochgerechnet ----
const SAISON = { QB: 340, RB: 225, WR: 225, TE: 175, K: 140, DST: 125 }; // Schnitt aller Starter
const factor = Object.fromEntries(Object.entries(SAISON).map(([pos, v]) => { const own = roster.flatMap((t) => t.starters).filter((p) => p.pos === pos); return [pos, v * own.length / own.reduce((a, p) => a + (p.proj || 0), 0)]; }));
// ESPN liefert nach der Saison keinen brauchbaren ADP mehr. Hier zählt, wann ein Spieler 2026 gedraftet wurde.
const pick = Object.fromEntries(old('power-rankings').data.flatMap((t) => t.board.map((p) => [p.id, p.ov])));
const players = {};
const add = (id, p, free) => { players[id] = { id: Number(id), name: p.name, pos: p.pos, proTeam: p.proTeam, adp: pick[id] || 230, proj: Math.max(SAISON[p.pos] * 0.4, (p.proj || 0) * factor[p.pos]), free }; };
old('suggestion-history').entries.forEach((e) => add(e.player.id, e.player, true));
roster.forEach((t) => [...t.starters, ...t.bench].forEach((p) => add(p.playerId, p, false)));
const squad = Object.fromEntries(roster.map((t) => [t.id, [...t.starters, ...t.bench].map((p) => p.playerId)]));
// Zwei kleine Transfers, damit auch diese Seiten etwas zeigen: Ein Bankspieler kommt erst in Woche 2 bzw. 3 dazu, vorher steht an seiner
// Stelle ein Free Agent. Am Schluss hat jedes Team genau den Kader von 2026.
const moves = [];
for (const [week, day] of [[2, 15], [3, 22]]) for (const t of roster) {
  if (moves.some((m) => m.week === week || m.teamId === t.id)) continue;
  const inn = t.bench.map((p) => players[p.playerId]).filter((p) => !['K', 'DST'].includes(p.pos)).sort((a, b) => a.proj - b.proj).find((p) => Object.values(players).some((f) => f.free && f.pos === p.pos && !moves.some((m) => m.out === f.id)));
  if (inn) moves.push({ week, teamId: t.id, inn: inn.id, out: Object.values(players).find((f) => f.free && f.pos === inn.pos && !moves.some((m) => m.out === f.id)).id, at: Date.UTC(2027, 8, day, 8) });
}
const squadIn = (id, week) => squad[id].map((p) => { const m = moves.find((x) => x.inn === p && x.week > week); return m ? m.out : p; });
const gone = moves.filter((m) => m.at <= Date.now()), now = gone.length ? Math.max(...gone.map((m) => m.week)) : 1;

// ---- Draft: jeder holt genau seinen Kader, nach ADP, in der Reihenfolge der Endplatzierung (Letzter zuerst), jede Runde gedreht ----
const order = [...ranks].sort((a, b) => b.rank - a.rank).map((r) => roster.find((t) => t.name === r.name).id);
const queue = Object.fromEntries(Object.keys(squad).map((id) => [id, [...squadIn(Number(id), 1)].sort((a, b) => players[a].adp - players[b].adp)]));
const picks = [];
for (let r = 1; Object.values(queue).some((q) => q.length); r++) {
  let rp = 0;
  (r % 2 ? order : [...order].reverse()).forEach((id) => { if (queue[id].length) picks.push({ teamId: id, playerId: queue[id].shift(), roundId: r, roundPickNumber: ++rp, overallPickNumber: picks.length + 1 }); });
}

// ---- Spielplan: die Paarungen von 2026 in anderer Reihenfolge, Heim und Auswärts vertauscht ----
const lineups = {}, totals = {}, points = {};
for (let w = 1; w <= 3; w++) {
  lineups[w] = {}; totals[w] = {}; points[w] = {};
  Object.keys(players).sort((a, b) => a - b).forEach((id) => { points[w][id] = half(players[id].proj / 17 * (0.4 + rnd() * 1.2)); });
  roster.forEach((t) => {
    const start = new Set(t.starters.map((p) => p.playerId));
    totals[w][t.id] = 0;
    squadIn(t.id, w).forEach((id) => {
      const v = points[w][id];
      lineups[w][id] = [t.id, start.has(id) ? 1 : 0, v];
      if (start.has(id)) totals[w][t.id] += v;
    });
  });
}
const schedule = [];
for (let w = 1; w <= 15; w++) board2026.find((x) => x.week === (w + 6) % 15 + 1).games.forEach((g) => {
  const h = g.awayId, a = g.homeId, hs = w <= done ? totals[w][h] : 0, as = w <= done ? totals[w][a] : 0;
  schedule.push({ matchupPeriodId: w, playoffTierType: 'NONE', winner: w > done ? 'UNDECIDED' : hs === as ? 'TIE' : hs > as ? 'HOME' : 'AWAY', home: { teamId: h, totalPoints: hs }, away: { teamId: a, totalPoints: as } });
});
function record(id) {
  const r = { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, streakType: null, streakLength: 0 };
  schedule.filter((g) => g.matchupPeriodId <= done && [g.home.teamId, g.away.teamId].includes(id)).forEach((g) => {
    const [me, you] = g.home.teamId === id ? [g.home, g.away] : [g.away, g.home], d = me.totalPoints - you.totalPoints;
    const [key, type] = d > 0 ? ['wins', 'WIN'] : d < 0 ? ['losses', 'LOSS'] : ['ties', 'TIE'];
    r[key]++; r.pointsFor += me.totalPoints; r.pointsAgainst += you.totalPoints;
    r.streakLength = r.streakType === type ? r.streakLength + 1 : 1; r.streakType = type;
  });
  return r;
}
// Zwischenstände vom Wochenende, wie sie sonst der Live-Schnappschuss sammelt
if (done) writeFileSync(new URL('live-snapshots.json', root), JSON.stringify({ week: done, snapshots: [0.45, 0.85].map((part, i) => ({
  at: new Date(Date.UTC(2027, 8, 12 + (done - 1) * 7 + i, i ? 6 : 20, 20)).toISOString(),
  games: schedule.filter((g) => g.matchupPeriodId === done).map((g) => ({ homeId: g.home.teamId, homeScore: half(g.home.totalPoints * (part + rnd() * 0.15)), awayId: g.away.teamId, awayScore: half(g.away.totalPoints * (part + rnd() * 0.15)) }))
})) }));

const projStats = (pos, v) => ({ K: { 86: v }, DST: { 210: 17, 120: 340, 127: 5100, 99: v } }[pos] || { 24: v * 10 });
const player = (p) => ({ id: p.id, fullName: p.name, defaultPositionId: posId[p.pos], proTeamId: proId[p.proTeam], injuryStatus: 'ACTIVE',
  ownership: { averageDraftPosition: p.adp }, stats: [{ statSourceId: 1, statSplitTypeId: 0, seasonId: 2027, stats: projStats(p.pos, p.proj) }] });
const entry = (id, slot, pts) => ({ lineupSlotId: slot, playerPoolEntry: { appliedStatTotal: pts, player: player(players[id]) } });
const side = (w, s) => ({ ...s, rosterForCurrentScoringPeriod: { entries: squadIn(s.teamId, w).map((id) => entry(id, lineups[w][id][1] ? 0 : 20, lineups[w][id][2])) } });

function espn(url, filter) {
  if (!url.pathname.includes('/seasons/2027/')) throw new Error('Falsche Saison abgefragt: ' + url);
  const views = url.searchParams.getAll('view'), week = Number(url.searchParams.get('scoringPeriodId'));
  if (views.includes('mRoster')) return { teams: roster.map((t) => ({ id: t.id, name: t.name, roster: { entries: squadIn(t.id, now).map((id) => entry(id, 0, 0)) }, record: { overall: record(t.id) } })) };
  if (views.includes('mScoreboard')) return { schedule };
  if (views.includes('mDraftDetail')) return { draftDetail: { picks } };
  if (views.includes('mBoxscore')) return { schedule: schedule.filter((g) => g.matchupPeriodId === week).map((g) => (week <= done ? { ...g, home: side(week, g.home), away: side(week, g.away) } : g)) };
  if (views.includes('mTransactions2')) return { transactions: gone.filter((m) => m.week === week).map((m) => ({ id: `probe-${m.week}`, type: 'WAIVER', executionType: 'PROCESS', status: 'EXECUTED', teamId: m.teamId, scoringPeriodId: m.week, processDate: m.at,
    items: [{ type: 'ADD', playerId: m.inn, toTeamId: m.teamId }, { type: 'DROP', playerId: m.out, fromTeamId: m.teamId }] })) };
  if (views.includes('kona_playercard')) return { players: filter.players.filterIds.value.map((id) => ({ player: { id, stats: [1, 2, 3].filter((w) => w <= done && points[w][id] != null).map((w) => ({ seasonId: 2027, statSourceId: 0, statSplitTypeId: 1, scoringPeriodId: w, appliedTotal: points[w][id] })) } })) };
  if (views.includes('kona_player_info')) {
    const want = filter.players.filterIds?.value;
    if (want) return { players: want.filter((id) => players[id]).map((id) => ({ player: player(players[id]) })) };
    const slot = { 0: 'QB', 2: 'RB', 4: 'WR', 6: 'TE', 17: 'K', 16: 'DST' }[filter.players.filterSlotIds.value[0]];
    return { players: Object.values(players).filter((p) => p.free && p.pos === slot).map((p) => ({ player: player(p) })) };
  }
  throw new Error('Attrappe kennt diese ESPN-Abfrage nicht: ' + url);
}
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input);
  if (url.host === 'lm-api-reads.fantasy.espn.com') return Response.json(espn(url, JSON.parse(init.headers?.['x-fantasy-filter'] || '{}')));
  if (url.host === 'api.anthropic.com') {
    if (process.env.PROBE_PROMPTS) appendFileSync(process.env.PROBE_PROMPTS, '\n\n########\n' + JSON.parse(init.body).messages[0].content);
    return Response.json({ content: [{ type: 'text', text: 'Platzhalter\n\nWird nach dem Lauf ersetzt.' }], stop_reason: 'end_turn' }); // siehe texte-2027.mjs
  }
  throw new Error('In der Generalprobe gesperrt: ' + url);
};
