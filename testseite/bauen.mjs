// Baut die Testseite: kopiert die Seite nach .testseite/ und macht sie dort als Testseite erkennbar («Test Playbook»,
// eigenes App-Icon). Läuft bei jedem Deploy von selbst (wrangler.jsonc, netlify.toml), nie für die echte Seite.
// Die Dateien im Repo bleiben dabei wie auf main. So gibt es beim Mergen keine Konflikte, und nichts davon kann live gehen.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Lieber kein Update als eine Testseite, die aussieht wie die echte oder in den echten Speicher schreibt.
const read = f => readFileSync(join(OUT, f), 'utf8');
const problems = [];
if (!read('manifest.json').includes('"short_name": "Test Playbook"')) problems.push('App-Name in manifest.json nicht ersetzt');
if (!read('manifest.json').includes('icons/test-wappen-512.png')) problems.push('App-Icon in manifest.json nicht ersetzt');
if (!read('start.html').includes('<span class="title">Test Playbook</span>')) problems.push('Name im Kopf von start.html nicht ersetzt');
if (!/^\s+Content-Security-Policy: connect-src 'self'/m.test(read('_headers')) || /^\s+Content-Security-Policy:.*supabase/m.test(read('_headers'))) problems.push('Sperre für den echten Speicher fehlt in _headers');
if (problems.length) {
  console.error('Testseite nicht gebaut:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Testseite gebaut: ${files.length} Dateien geprüft und angepasst.`);
