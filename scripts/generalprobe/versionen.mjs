// Löst Konflikte zwischen PR 56 und der Basis, die nur die ?v=-Nummern der Skripte betreffen: Zeilen aus PR 56, höchste Nummer.
// Jeder andere Konflikt bricht ab.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2], line = /^<script src="([\w-]+\.js)\?v=(\w+)"><\/script>$/;
for (const f of readdirSync(dir, { recursive: true }).filter((x) => /\.(html|js|mjs|css|json|md|yml)$/.test(x))) {
  const old = readFileSync(join(dir, f), 'utf8');
  const t = old.replace(/^<{7} .*\n([\s\S]*?)^={7}\n([\s\S]*?)^>{7} .*\n/gm, (all, a, b) => {
    const A = a.trim().split('\n'), B = b.trim().split('\n');
    if (![...A, ...B].every((l) => line.test(l))) throw new Error('Konflikt in ' + f + ', bitte von Hand lösen:\n' + all);
    const v = Object.fromEntries(B.map((l) => line.exec(l).slice(1)));
    return A.map((l) => { const [, n, x] = line.exec(l); return l.replace(x, v[n] > x ? v[n] : x) + '\n'; }).join('');
  });
  if (t !== old) writeFileSync(join(dir, f), t);
}
