// Nach dem Sync der Generalprobe: Beispieltexte einsetzen und die Transferbilanz richtigstellen. Aufruf:
//   node nachbearbeiten.mjs ORDNER ORDNER_VORHER
// Die Attrappe kennt Punkte nur von Spielern in einem Kader. Darum zählt von ihr nur der Unterschied zwischen Woche 16
// (ORDNER_VORHER) und Woche 17, dazu kommt die echte Bilanz nach Woche 16.
import { readFileSync, writeFileSync } from 'node:fs';
import { spielText, wochenText, kolumne, krone, waiverKrone } from './texte.mjs';
const [dir, before] = process.argv.slice(2), here = new URL('../../data/', import.meta.url);
const read = (d, n) => JSON.parse(readFileSync(d instanceof URL ? new URL(n + '.json', d) : `${d}/data/${n}.json`, 'utf8'));
const write = (n, v) => writeFileSync(`${dir}/data/${n}.json`, JSON.stringify(v));
const round = (x) => Math.round(x * 10) / 10;

const games = read(dir, 'game-recaps');
Object.values(games.data).filter((r) => r.week === 17).forEach((r) => Object.assign(r, spielText(r.homeName)));
if (Object.values(games.data).filter((r) => r.week === 17).length !== 5) throw new Error('Nicht alle fünf Spielberichte da');
write('game-recaps', games);
const weeks = read(dir, 'week-recaps');
Object.assign(weeks.data[17], wochenText);
write('week-recaps', weeks);

const tx = read(dir, 'transaction-analyses'), mock = read(before, 'transaction-analyses'), real = read(here, 'transaction-analyses');
Object.assign(tx.weeks[17], kolumne);
Object.assign(tx.crown, krone);
for (const key of ['tradeBalance', 'waiverBalance']) {
  const of = (s, id) => s[key].find((b) => b.teamId === id) || { net: 0 };
  tx[key].forEach((b) => { const r = of(real, b.teamId); b.net = round(r.net + b.net - of(mock, b.teamId).net); b.avg = round(b.net / b.moves); if (r.best) Object.assign(b, { best: r.best, worst: r.worst }); });
  tx[key].sort((x, y) => y.avg - x.avg || y.net - x.net);
}
if (tx.tradeBalance[0].teamId !== tx.crown.teamId) throw new Error('Trade-Krone passt nicht zur Bilanz');
Object.assign(tx.crown, { net: tx.tradeBalance[0].net, avg: tx.tradeBalance[0].avg });
const w = tx.waiverBalance[0], frau = ['Buhaaner', 'Queen of Chaos', 'Sherlock Mahomes'].includes(w.name);
Object.assign(tx.waiverCrown, waiverKrone(w.name), { teamId: w.teamId, name: w.name, title: frau ? 'Waiver-Königin' : 'Waiver-König', net: w.net, avg: w.avg, moves: w.moves });
// Abrechnung zum Saisonende nur dort, wo die Punkte aller Beteiligten bekannt sind
const lineups = read(dir, 'weekly-lineups').weeks, trades = new Map(read(dir, 'transactions').data.map((t) => [t.id, t]));
let kept = 0;
Object.entries(tx.moves).forEach(([id, m]) => {
  if (!m.entries.season || real.moves[id]?.entries.season) return;
  const t = trades.get(id), ids = t ? (t.legs ? t.legs.flatMap((l) => l.gainedIds) : [t.playerId, t.dropPlayerId].filter((x) => x != null)) : [];
  let known = ids.length > 0;
  for (let w = m.week; w <= 17; w++) if (ids.some((p) => !lineups[w][p])) known = false;
  if (known) kept++; else delete m.entries.season;
});
console.log(`Texte eingesetzt, ${kept} Abrechnungen zum Saisonende`);
write('transaction-analyses', tx);
