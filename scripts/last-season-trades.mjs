// Trades der letzten Saison für die Texte der laufenden. Quelle ist data/archiv/<Vorjahr>/, das gibt es erst nach einem
// Saisonwechsel. Ohne diesen Ordner liefert alles hier null bzw. '', und die Texte bleiben wie bisher.
import { SEASON, readJsonSafe } from './espn-client.mjs';

const EVEN = 10; // bis zu so vielen Punkten Unterschied gilt ein Trade als ausgeglichen
const LAST_SEASON_RULE = 'Sag immer dazu, dass das letzte Saison war, die Wochen gehören nicht zur laufenden Saison.';

/** better: Team, das mehr vom Trade hatte, '' bei ausgeglichen, null ohne Abrechnung */
export function buildTrades({ transactions = [], moves = {}, standings = [] }, year) {
  const names = Object.fromEntries(standings.map((t) => [t.id, t.name]));
  const trades = transactions.filter((t) => t.type === 'TRADE' && t.legs?.length > 1 && t.legs.every((l) => names[l.teamId])).map((t) => {
    // Jüngste Abrechnung, nach dem Finale ist das die vom Saisonende
    const last = Object.values(moves[t.id]?.entries || {}).filter((e) => e.sides?.length > 1).sort((a, b) => b.endWeek - a.endWeek)[0];
    const [first, second] = last ? last.sides.slice().sort((a, b) => b.net - a.net) : [];
    const gap = last ? first.net - second.net : 0;
    return { week: t.week, teams: t.legs.map((l) => names[l.teamId]), detail: t.detail, gap, better: last ? (gap > EVEN ? names[first.teamId] : '') : null };
  });
  return trades.length ? { year, trades } : null;
}

async function load() {
  const year = Number(SEASON) - 1, dir = `archiv/${year}/`;
  const [tx, analyses, standings] = await Promise.all([
    readJsonSafe(dir + 'transactions.json', {}), readJsonSafe(dir + 'transaction-analyses.json', {}), readJsonSafe(dir + 'standings.json', {})
  ]);
  return buildTrades({ transactions: tx.data, moves: analyses.moves, standings: standings.data }, year);
}
export const lastSeasonTrades = await load();

const between = (last, a, b) => last.trades.filter((t) => t.teams.includes(a) && t.teams.includes(b)).sort((x, y) => y.gap - x.gap);
function tradeText(t) {
  const verdict = t.better ? ` Mehr davon hatte ${t.better}.` : t.better === '' ? ' Der Tausch war unter dem Strich ausgeglichen.' : '';
  return `in Woche ${t.week}: ${t.detail}${verdict}`;
}

/** Spielbericht und Vorschau: der einseitigste Trade der letzten Saison zwischen den beiden Gegnern, oder null */
export function findLastSeasonTradeFact(game, last = lastSeasonTrades) {
  const trade = last && between(last, game.homeName, game.awayName)[0];
  return trade ? `Trade-Vorgeschichte aus der letzten Saison (${last.year}): Diese beiden Teams haben Spieler getauscht, ${tradeText(trade)} ${LAST_SEASON_RULE}` : null;
}

/** Analyse und Kolumne zu neuen Trades. pairs: [[Team, Team], …] */
export function lastSeasonTradeNote(pairs, last = lastSeasonTrades) {
  if (!last) return '';
  const earlier = [...new Set(pairs.flatMap(([a, b]) => between(last, a, b).slice(0, 2)))].map((t) => `- ${t.teams.join(' und ')} ${tradeText(t)}`);
  const records = [...new Set(pairs.flat())].map((team) => {
    const mine = last.trades.filter((t) => t.teams.includes(team)), judged = mine.filter((t) => t.better !== null);
    if (!mine.length) return `- ${team}: kein Trade.`;
    const won = judged.filter((t) => t.better === team).length, lost = judged.filter((t) => t.better && t.better !== team).length;
    return `- ${team}: Anzahl Trades ${mine.length}, davon gewonnen ${won}, verloren ${lost}.`;
  });
  return `\n\nVORGESCHICHTE AUS DER LETZTEN SAISON (${last.year}), nur aufgreifen, wenn sie die Geschichte besser macht:\n${[...earlier, ...records].join('\n')}\n${LAST_SEASON_RULE}`;
}
