// Baut die Testseite: kopiert die Seite nach .testseite/ und macht sie dort als Testseite erkennbar («Test Playbook»,
// eigenes App-Icon). Läuft bei jedem Deploy von selbst (wrangler.jsonc, netlify.toml), nie für die echte Seite.
// Die Dateien im Repo bleiben dabei wie auf main. So gibt es beim Mergen keine Konflikte, und nichts davon kann live gehen.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '.testseite');
// Alles andere wird mitkopiert, neue Seiten und Ordner also von selbst.
const SKIP = ['docs', 'scripts', 'supabase', 'testseite', 'node_modules', 'netlify.toml', 'wrangler.jsonc', 'package.json', 'package-lock.json'];
const REPLACE = [
  ['Fantasy Playbook', 'Test Playbook'],
  ['icons/wappen-', 'icons/test-wappen-'],
  ['icons/favicon.svg', 'icons/test-favicon.svg'],
];

rmSync(OUT, { recursive: true, force: true });
for (const name of readdirSync(ROOT)) {
  if (name.startsWith('.') || SKIP.includes(name)) continue;
  cpSync(join(ROOT, name), join(OUT, name), { recursive: true });
}

// Auch ganze Kopien der Seite in Unterordnern (generalprobe/…): überall, wo ein manifest.json liegt, kommen die Test-Icons dazu.
const all = readdirSync(OUT, { recursive: true }).map(String);
for (const f of all.filter(f => basename(f) === 'manifest.json')) {
  cpSync(join(ROOT, 'testseite/icons'), join(OUT, dirname(f), 'icons'), { recursive: true });
}

const files = all.filter(f => /\.(html|js)$/.test(f) || basename(f) === 'manifest.json');
for (const f of files) {
  const before = readFileSync(join(OUT, f), 'utf8');
  const after = REPLACE.reduce((text, [from, to]) => text.replaceAll(from, to), before);
  if (after !== before) writeFileSync(join(OUT, f), after);
}

// Knopf zur Generalprobe auf der Startseite der Test-App, solange es den Ordner generalprobe/ gibt. Nur hier, nie auf der echten Seite.
const probe = existsSync(join(OUT, 'generalprobe/1-finale/start.html'));
const KNOPF = `</header>
<style>
  .probe-knopf{display:block;background:#FFF3C4;border-bottom:1px solid #D9B93B;padding:10px 16px;}
  .probe-knopf a{display:flex;align-items:center;justify-content:center;max-width:720px;min-height:44px;margin:0 auto;padding:4px 12px;border-radius:8px;background:#3A2E00;color:#fff;font:600 16px/1.3 'Source Serif 4',Georgia,serif;text-align:center;text-decoration:none;}
  .probe-knopf a:focus-visible{outline:3px solid #B8962A;outline-offset:2px;}
</style>
<nav class="probe-knopf" aria-label="Generalprobe"><a href="generalprobe/1-finale/start.html">Generalprobe Saisonabschluss</a></nav>`;
if (probe) writeFileSync(join(OUT, 'start.html'), readFileSync(join(OUT, 'start.html'), 'utf8').replace('</header>', () => KNOPF));

// Lieber kein Update als eine Testseite, die aussieht wie die echte oder in den echten Speicher schreibt.
const read = f => readFileSync(join(OUT, f), 'utf8');
const problems = [];
if (!read('manifest.json').includes('"short_name": "Test Playbook"')) problems.push('App-Name in manifest.json nicht ersetzt');
if (!read('manifest.json').includes('icons/test-wappen-512.png')) problems.push('App-Icon in manifest.json nicht ersetzt');
if (!read('start.html').includes('<span class="title">Test Playbook</span>')) problems.push('Name im Kopf von start.html nicht ersetzt');
if (!/^\s+Content-Security-Policy: connect-src 'self'/m.test(read('_headers')) || /^\s+Content-Security-Policy:.*supabase/m.test(read('_headers'))) problems.push('Sperre für den echten Speicher fehlt in _headers');
if (probe && !read('start.html').includes('class="probe-knopf"')) problems.push('Knopf zur Generalprobe fehlt auf start.html');
if (problems.length) {
  console.error('Testseite nicht gebaut:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Testseite gebaut: ${files.length} Dateien geprüft und angepasst.`);
