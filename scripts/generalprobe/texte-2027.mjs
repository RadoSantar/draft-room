// Einfache Beispieltexte für die erfundenen Wochen 2027, direkt aus den Zahlen gebaut. Aufruf nach jedem Sync: node texte-2027.mjs ORDNER
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2] + '/data/';
const read = (n) => JSON.parse(readFileSync(dir + n + '.json', 'utf8')), write = (n, v) => writeFileSync(dir + n + '.json', JSON.stringify(v));
const HINWEIS = '\n\nBeispieltext der Generalprobe. Alle Resultate der Saison 2027 sind erfunden.';
const f1 = (x) => x.toFixed(1), leer = (t) => !t || /Platzhalter|nach dem Lauf ersetzt/.test(t);
const board = read('scoreboard').data, lineups = read('weekly-lineups').weeks, recaps = read('game-recaps'), weeks = read('week-recaps'), previews = read('week-previews');
const names = Object.fromEntries(read('roster').data.flatMap((t) => [...t.starters, ...t.bench].map((p) => [p.playerId, p.name])));
const before = Object.entries(read('archiv/2026/game-recaps').data).map(([k, r]) => ({ k: k.split('-'), r }));
const best = (w, id) => Object.entries(lineups[w] || {}).filter(([, l]) => l[0] === id && l[1]).sort((a, b) => b[1][2] - a[1][2])[0];
const side = (g) => { const h = { id: g.homeId, name: g.homeName, s: g.homeScore }, a = { id: g.awayId, name: g.awayName, s: g.awayScore }; return h.s >= a.s ? [h, a] : [a, h]; };
const KOPF = [
  [30, (w, l) => `${w.name} lässt ${l.name} keine Chance`], [12, (w, l) => `${w.name} setzt sich gegen ${l.name} durch`], [0, (w, l) => `${w.name} zittert sich gegen ${l.name} zum Sieg`]
];
for (const r of Object.values(recaps.data)) {
  if (!leer(r.headline + r.recap)) continue;
  const g = board.find((x) => x.week === r.week).games.find((x) => x.homeName === r.homeName), [w, l] = side(g), [bw, bl] = [best(r.week, w.id), best(r.week, l.id)];
  const last = before.filter((x) => [w.name, l.name].includes(x.r.homeName) && [w.name, l.name].includes(x.r.awayName)).at(-1);
  r.headline = KOPF.find(([m]) => w.s - l.s >= m)[1](w, l);
  r.recap = `${w.name} gewinnt in Woche ${r.week} mit ${f1(w.s)} zu ${f1(l.s)} gegen ${l.name}.` + (!bw || !bl ? '' : `\n\nDie meisten Punkte im Siegerteam holte ${names[bw[0]]} mit ${f1(bw[1][2])}. Bei ${l.name} war es ${names[bl[0]]} mit ${f1(bl[1][2])}.`) +
    (last ? `\n\nZuletzt trafen die beiden [[2026-w${last.k[0].padStart(2, '0')}-spiel-${last.k[1]}-${last.k[2]}|in Woche ${last.k[0]} der Saison 2026]] aufeinander.` : '') + HINWEIS;
}
for (const r of Object.values(weeks.data)) {
  if (!leer(r.headline + r.recap)) continue;
  const games = board.find((x) => x.week === r.week).games.map(side), all = games.flat().sort((a, b) => b.s - a.s), close = [...games].sort((a, b) => a[0].s - a[1].s - b[0].s + b[1].s)[0];
  r.headline = `Woche ${r.week}: ${all[0].name} mit den meisten Punkten`;
  r.recap = `${all[0].name} holt in Woche ${r.week} mit ${f1(all[0].s)} Punkten am meisten, ${all.at(-1).name} mit ${f1(all.at(-1).s)} am wenigsten.\n\nAm engsten war es zwischen ${close[0].name} und ${close[1].name}, ${f1(close[0].s)} zu ${f1(close[1].s)}.\n\n` +
    games.filter((g) => g !== close).map(([w, l]) => `${w.name} schlägt ${l.name} mit ${f1(w.s)} zu ${f1(l.s)}.`).join(' ') + HINWEIS;
}
for (const p of Object.values(previews.data)) {
  if (!leer(p.headline + p.preview)) continue;
  const games = board.find((x) => x.week === p.week).games;
  p.headline = `Woche ${p.week}: ${games[0].homeName} gegen ${games[0].awayName} und vier weitere Duelle`;
  p.preview = `Auf dem Programm stehen ${games.map((g) => `${g.homeName} gegen ${g.awayName}`).join(', ')}.` + HINWEIS;
}
// Transfers: jeder noch leere Text bekommt denselben Satz
const fuelle = (x) => { for (const k in x) { if (typeof x[k] === 'object' && x[k]) fuelle(x[k]); else if (x[k] === 'Platzhalter') x[k] = 'Zwei kleine Transfers zum Start'; else if (typeof x[k] === 'string' && leer(x[k])) x[k] = 'Beispieltext der Generalprobe, der Transfer ist erfunden.'; } };
const tx = read('transaction-analyses'); fuelle(tx); write('transaction-analyses', tx);
write('game-recaps', recaps); write('week-recaps', weeks); write('week-previews', previews);
