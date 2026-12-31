// Volle Saisonpunkte aller gedrafteten Spieler für «Was wäre möglich gewesen?» (Draft-Rückschau auf
// power-rankings.html). season-stats.json zählt nur Wochen, in denen ein Spieler bei uns in einem Kader stand.
// Hier kommen die übrigen Wochen dazu, nach UNSEREM Liga-Scoring (gleicher Abruf wie in transaction-analyses.mjs).
// Läuft nach beiden Syncs mit und macht nichts, solange keine neue Woche fertig ist. Schreibt data/draft-points.json:
// { throughWeek, points: { Spieler-ID: Punkte }, incomplete: [IDs, zu denen ESPN nichts lieferte] }
// Von Hand: node scripts/draft-points.mjs [--force]
import { pathToFileURL } from 'node:url';
import { SEASON, fetchLeagueFiltered, readJsonSafe, writeJson, nowIso } from './espn-client.mjs';

const FILE = 'draft-points.json';
const round1 = (x) => Math.round((x || 0) * 10) / 10;

// fetched: { Spieler-ID: { Woche: Punkte } }. Für Wochen im Kader gelten die Boxscore-Punkte aus dem Archiv.
export function buildDraftPoints(ids, lineupWeeks, fetched) {
  const weeks = Object.keys(lineupWeeks).map(Number).sort((a, b) => a - b);
  const points = {}, incomplete = [];
  ids.forEach((id) => {
    let total = 0, gap = false;
    weeks.forEach((wk) => {
      const own = lineupWeeks[wk][id];
      if (own) total += own[2] || 0;
      else { total += fetched[id]?.[wk] || 0; gap = true; }
    });
    points[id] = round1(total);
    if (gap && !fetched[id]) incomplete.push(id);
  });
  return { throughWeek: weeks[weeks.length - 1] || 0, points, incomplete };
}

async function fetchWeekly(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const data = await fetchLeagueFiltered(['kona_playercard'], {
      players: {
        filterIds: { value: ids.slice(i, i + 50) },
        filterStatsForTopScoringPeriodIds: { value: 25, additionalValue: ['00' + SEASON, '10' + SEASON] }
      }
    });
    (data.players || []).forEach((pe) => {
      const p = pe.player;
      (p?.stats || []).forEach((s) => {
        if (String(s.seasonId) !== String(SEASON) || s.statSourceId !== 0 || s.statSplitTypeId !== 1 || !(s.scoringPeriodId > 0)) return;
        (out[p.id] = out[p.id] || {})[s.scoringPeriodId] = round1(s.appliedTotal);
      });
    });
  }
  return out;
}

async function main() {
  const ids = (await readJsonSafe('power-rankings.json', { data: [] })).data.flatMap((t) => (t.board || []).map((p) => p.id)).filter((id) => id != null);
  const { weeks } = await readJsonSafe('weekly-lineups.json', { weeks: {} });
  const old = await readJsonSafe(FILE, null);
  const lastWeek = Math.max(0, ...Object.keys(weeks).map(Number));
  if (!ids.length || !lastWeek) return console.log('Draft-Punkte: noch keine Picks oder keine gespielte Woche.');
  const same = old && old.throughWeek === lastWeek && !old.incomplete.length && ids.every((id) => old.points[id] != null);
  if (same && !process.argv.includes('--force')) return console.log(`Draft-Punkte: Woche ${lastWeek} ist schon drin.`);
  const fetched = await fetchWeekly(ids);
  const result = buildDraftPoints(ids, weeks, fetched);
  // Gegenprobe: in Wochen im Kader müssen ESPNs Wochenpunkte dem Archiv entsprechen, sonst stimmt das Scoring nicht
  let checked = 0, off = 0;
  ids.forEach((id) => Object.keys(weeks).forEach((wk) => {
    const own = weeks[wk][id], v = fetched[id]?.[wk];
    if (own && v != null) { checked++; if (Math.abs(own[2] - v) > 0.11) off++; }
  }));
  console.log(`Draft-Punkte: ${ids.length - result.incomplete.length} von ${ids.length} Spielern vollständig, ${off} von ${checked} Kontrollwerten weichen ab.`);
  if (!checked || off / checked > 0.05) throw new Error('Wochenpunkte passen nicht zum Archiv, nichts geschrieben.');
  await writeJson(FILE, { lastUpdated: nowIso(), ...result });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error('Draft-Punkte fehlgeschlagen:', err); process.exit(1); });
}
