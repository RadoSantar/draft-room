// Einmalige Abfrage für die Auswertung der Tipps (Nummer 9), von Andi am 2.1.2027 freigegeben: Rohwerte pro Woche und
// Wochen-Projektionen 2026, auch für nie aufgestellte Free Agents. Nur der öffentliche ESPN-Zugang, ohne Liga-Cookie.
import { gzipSync } from 'node:zlib';
const SEASON = 2026, SLOT = { QB: 0, RB: 2, WR: 4, TE: 6, K: 17, DST: 16 }, LIMIT = { QB: 70, RB: 140, WR: 200, TE: 90, K: 50, DST: 32 };
const r = (x) => Math.round(x * 100) / 100, out = [];
for (const pos of Object.keys(SLOT)) {
  const filter = { players: { filterSlotIds: { value: [SLOT[pos]] }, sortPercOwned: { sortPriority: 1, sortAsc: false }, limit: LIMIT[pos], offset: 0,
    filterStatsForTopScoringPeriodIds: { value: 18, additionalValue: ['00' + SEASON, '10' + SEASON] } } };
  const res = await fetch(`https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${SEASON}/segments/0/leaguedefaults/3?view=kona_player_info`, { headers: { 'x-fantasy-filter': JSON.stringify(filter) } });
  if (!res.ok) throw new Error(pos + ' ' + res.status);
  const players = (await res.json()).players || [];
  console.log(pos, players.length);
  players.forEach(({ player: p }) => out.push({ id: p.id, name: p.fullName, pos, team: p.proTeamId, inj: p.injuryStatus, own: r(p.ownership?.percentOwned || 0),
    stats: (p.stats || []).filter((s) => s.seasonId === SEASON).map((s) => [s.statSourceId, s.statSplitTypeId, s.scoringPeriodId, Object.fromEntries(Object.entries(s.stats || {}).filter(([, v]) => v).map(([k, v]) => [k, r(v)]))]) }));
}
const b = gzipSync(JSON.stringify(out), { level: 9 }).toString('base64');
console.log('GROESSE', b.length);
for (let i = 0; i < b.length; i += 4000) console.log('DATEN ' + b.slice(i, i + 4000));
