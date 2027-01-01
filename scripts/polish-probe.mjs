// Nur zum Ausprobieren: schreibt Texte früherer Wochen neu und zeigt sie vor und nach der Schlussredaktion. Speichert nichts.
import { readJsonSafe, writeJson, fetchLeague } from './espn-client.mjs';
import { backfillRecaps, computeLastCompletedWeek } from './sync-espn.mjs';
import { polishRuns } from './generate-recaps.mjs';
const weeks = process.argv.slice(2).map(Number);
const scoreboard = (await readJsonSafe('scoreboard.json', { data: [] })).data;
const standings = (await readJsonSafe('standings.json', { data: [] })).data;
const draft = await fetchLeague(['mDraftDetail']);
const draftRoundByPlayerId = Object.fromEntries((draft.draftDetail?.picks || []).map((p) => [p.playerId, p.roundId]));
for (const week of weeks) {
  for (const f of ['game-recaps.json', 'week-recaps.json']) {
    const s = await readJsonSafe(f, { data: {} });
    for (const [k, v] of Object.entries(s.data)) if (v.week === week) delete s.data[k];
    await writeJson(f, s);
  }
  await backfillRecaps({ scoreboard, standings, lastCompletedWeek: Math.max(week + 1, computeLastCompletedWeek(scoreboard)), draftRoundByPlayerId });
}
for (const r of polishRuns) console.log('@@RUN ' + JSON.stringify(r));
