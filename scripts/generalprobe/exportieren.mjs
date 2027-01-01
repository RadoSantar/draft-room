// Kopiert einen fertigen Stand nach generalprobe/NAME und setzt Datum und Leiste ein: node exportieren.mjs STAND NAME NUMMER
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const [src, name, nr] = process.argv.slice(2), root = fileURLToPath(new URL('../../', import.meta.url)), out = join(root, 'generalprobe', name);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of readdirSync(src)) if (/\.(html|js|css)$|^manifest\.json$/.test(f) && f !== 'sw.js' || ['data', 'icons', 'vendor', 'vorschau'].includes(f)) cpSync(join(src, f), join(out, f), { recursive: true });
// Wie auf der übrigen Testseite: eigener Name, eigenes Icon, gesperrter Online-Speicher
const test = (path) => execFileSync('git', ['show', 'origin/claude/project-thread-4gud58:' + path], { cwd: root, maxBuffer: 1e8 });
writeFileSync(join(out, 'sync.js'), test('sync.js'));
for (const i of ['test-favicon.svg', 'test-wappen-192.png', 'test-wappen-512.png', 'test-wappen-apple-180.png', 'test-wappen-maskable-512.png']) writeFileSync(join(out, 'icons', i), test('testseite/icons/' + i));
const must = (ok, msg) => { if (!ok) throw new Error(name + ': ' + msg); };
const bar = readFileSync(new URL('leiste.js', import.meta.url), 'utf8').replace('/*SCHRITT*/0', nr);
writeFileSync(join(out, 'generalprobe.js'), bar);
for (const f of readdirSync(out).filter((x) => /\.(html|js)$/.test(x) || x === 'manifest.json')) {
  let t = readFileSync(join(out, f), 'utf8');
  if (f === 'shared.js') { must(t.includes("if('serviceWorker' in navigator){"), 'Service Worker nicht gefunden'); t = t.replace("if('serviceWorker' in navigator){", 'if(false){ // Generalprobe: keine Offline-Kopie'); }
  if (f.endsWith('.html')) {
    must(/<meta charset="UTF-8">/i.test(t), f + ' ohne charset');
    t = t.replace(/<meta charset="UTF-8">/i, (m) => m + '\n<script src="generalprobe.js"></script>').replace(/<script data-goatcounter[^>]*><\/script>\n?/, '');
  }
  t = t.replaceAll('Fantasy Playbook', 'Test Playbook').replaceAll('icons/wappen-', 'icons/test-wappen-').replaceAll('icons/favicon.svg', 'icons/test-favicon.svg');
  writeFileSync(join(out, f), t);
}
must(existsSync(join(out, 'start.html')), 'start.html fehlt');
console.log('generalprobe/' + name);
