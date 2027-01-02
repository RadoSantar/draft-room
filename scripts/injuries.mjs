// Verletzte Spieler pro Woche (data/injuries.json), Grundlage für Draft-Rückschau, Awards, Wrapped und die Texte.
// ESPN kennt nur den heutigen Status. Darum hält der Dienstags-Sync nach jeder Woche fest, wer gefehlt hat:
// 0 Punkte, keine Bye-Woche, und der Status war kurz davor (letzter Kader-Stand) oder danach auf verletzt.
// { season, byes: { NFL-Team: Woche }, weeks: { Woche: { Spieler-ID: 'IR' | 'OUT' } },
//   dropped: { Spieler-ID: erste Woche ohne Kader, nachdem er verletzt entlassen wurde },
//   games: { Spieler-ID: verpasste Spiele total } }
// Die Wochen 2 bis 16 der Saison 2026 stammen aus den alten Ständen von roster.json, für Woche 1 gibt es keinen Status.

export const INJURIES_FILE = 'injuries.json';
// Mit diesem Status steht ein Spieler diese Woche nicht zur Verfügung (gleiche Liste in team-tips.js)
export const isOut = (status) => /^(OUT|INJURY_RESERVE|SUSPENSION)$/.test(status || '');

const SURE = ['OUT', 'INJURY_RESERVE', 'DOUBTFUL'];
const MAYBE = [...SURE, 'QUESTIONABLE', 'DAY_TO_DAY'];
const REGULAR_AVG = 5; // so viele Punkte pro Spiel macht ein Stammspieler, bei dem eine Null auffällt

// before/after: Status vor und nach der Woche. avg: Schnitt des Spielers in Wochen mit Punkten.
export function missedAs(before, after, pos, avg) {
  const kind = before === 'INJURY_RESERVE' || after === 'INJURY_RESERVE' ? 'IR' : 'OUT';
  if (SURE.includes(after) || before === 'INJURY_RESERVE') return kind;
  const maybe = MAYBE.includes(before) || MAYBE.includes(after);
  return maybe && pos !== 'K' && avg >= REGULAR_AVG ? kind : null;
}

const playersOf = (roster) => Object.fromEntries((roster || []).flatMap((t) => [...(t.starters || []), ...(t.bench || [])]).map((p) => [p.playerId, p]));

/**
 * Trägt eine fertige Woche ein. Eine schon erfasste Woche bleibt, wie sie ist: Beim ersten Lauf nach dem
 * Spieltag steht bei ESPN noch der Status vom Spiel, später schon der für die nächste Woche.
 * @param {object} store Inhalt von injuries.json
 * @param {object} o week, points { Spieler-ID: Punkte in dieser Woche, nur Spieler in Kadern }, before/after (Kader aus
 *   roster.json vor und nach der Woche), lineupWeeks (weekly-lineups.json), draftPoints (draft-points.json oder null)
 */
export function recordWeek(store, { week, points, before, after, lineupWeeks, draftPoints }) {
  const old = playersOf(before), now = playersOf(after);
  store.weeks = store.weeks || {};
  store.dropped = store.dropped || {};
  const average = (id) => {
    const vals = Object.values(lineupWeeks).map((w) => w[id]?.[2]).filter((v) => v > 0);
    return vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : 0;
  };
  if (!store.weeks[week] && Object.keys(points).length) {
    const out = {};
    Object.keys(points).forEach((id) => {
      const p = now[id] || old[id];
      if (!p || points[id] || store.byes?.[p.proTeam] === week) return;
      const kind = missedAs(old[id]?.injuryStatus, now[id]?.injuryStatus, p.pos, average(id));
      if (kind) out[id] = kind;
    });
    store.weeks[week] = out;
  }
  Object.keys(old).forEach((id) => {
    if (!now[id] && SURE.includes(old[id].injuryStatus)) store.dropped[id] = { from: points[id] == null ? week : week + 1, team: old[id].proTeam };
  });
  Object.keys(now).forEach((id) => { delete store.dropped[id]; });
  store.games = countGames(store, lineupWeeks, draftPoints);
  return store;
}

// Verpasste Spiele pro Spieler. Wer verletzt entlassen wurde und danach nirgends mehr Punkte machte (das weiss nur
// draft-points.json, also nur für gedraftete Spieler), fehlt auch in den Wochen danach.
export function countGames(store, lineupWeeks, draftPoints) {
  const games = {};
  Object.values(store.weeks).forEach((w) => Object.keys(w).forEach((id) => { games[id] = (games[id] || 0) + 1; }));
  Object.entries(store.dropped).forEach(([id, d]) => {
    if (draftPoints?.points?.[id] == null) return;
    const rostered = Object.entries(lineupWeeks).filter(([wk, w]) => w[id] && wk <= draftPoints.throughWeek).reduce((a, [, w]) => a + w[id][2], 0);
    if (Math.abs(draftPoints.points[id] - rostered) > 0.11) return;
    for (let wk = d.from; wk <= draftPoints.throughWeek; wk++) if (store.byes?.[d.team] !== wk && !store.weeks[wk]?.[id]) games[id] = (games[id] || 0) + 1;
  });
  return games;
}

// «fehlte verletzt in 3 Spielen (Wochen 4, 5, 7)» für die Texte, leer ohne Ausfall
export function missedText(store, id, from, to) {
  const weeks = Object.keys(store?.weeks || {}).map(Number).filter((w) => w >= from && w <= to && store.weeks[w][id]).sort((a, b) => a - b);
  if (!weeks.length) return '';
  return weeks.length === 1 ? `fehlte verletzt in Woche ${weeks[0]}` : `fehlte verletzt in ${weeks.length} Spielen (Wochen ${weeks.join(', ')})`;
}
