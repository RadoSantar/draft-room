#!/usr/bin/env node
/* Automatische Prüfung vor dem Livegang (Nummer 55): öffnet alle Seiten in Handy-Breite und meldet Fehler, leere
   Bereiche und überlappende oder abgeschnittene Texte. Anleitung: docs/automatische-pruefung.md

   node scripts/check-site.mjs                              Dateien in diesem Ordner prüfen
     --url https://…/        statt der lokalen Dateien eine Adresse prüfen, z.B. die Testseite
     --datum 2027-01-12      so tun, als wäre dieser Tag (auch mit Uhrzeit: 2027-01-12T08:00)
     --daten ORDNER          Dateien aus ORDNER ersetzen jene in data/, der Rest bleibt
     --seiten start,team     nur Seiten, deren Adresse eines dieser Wörter enthält
     --breiten 390,320       Handy-Breiten
     --team "TM06"           Team für den Durchgang «mit gewähltem Team»
     --alle-artikel          alle News-Artikel statt nur der neuesten
     --bericht ORDNER        Ablage für bericht.md und Bilder (Standard: pruefung/)

   Endet mit Code 1, wenn etwas gefunden wurde, und mit 2, wenn die Prüfung selbst nicht laufen konnte.
   Online-Speicher und Besucherstatistik sind immer gesperrt: Die Prüfung speichert und zählt nichts. Gelesen wird nur
   bei ESPN (Free Agents, ADP). Antwortet ESPN nicht, ist das ein Hinweis und kein Fund. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LATEST_ARTICLES = 12;
const PARALLEL = 4;
/* Dateien, die erst im Lauf der Saison entstehen und nach dem Saisonwechsel wieder fehlen. Die Seiten kommen ohne sie aus. */
const MAY_BE_MISSING = ['season-recap', 'season-stories', 'draft-points', 'wrapped-story', 'matchup-previews', 'forecast-review'].map(n => 'data/' + n + '.json');
/* Alte Adressen, die nur weiterleiten. power-rankings.html zeigt mit ?view=transfers weiter den Transfermarkt. */
const FORWARDS = ['my-team.html', 'draft-board.html', 'draft-reihenfolge.html', 'power-rankings.html'];
/* Diese Meldungen sind richtig, wenn ESPN nicht antwortet */
const NEEDS_ESPN = /Lade (alle Positionen|Live-Daten)|Live-Daten konnten nicht geladen werden|Free Agents konnten nicht geladen werden/;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ics': 'text/calendar' };

const { values: opt } = parseArgs({ options: {
  url: { type: 'string' }, datum: { type: 'string' }, daten: { type: 'string' }, seiten: { type: 'string' },
  breiten: { type: 'string', default: '390,320' }, team: { type: 'string', default: 'Buhaaner' },
  'alle-artikel': { type: 'boolean', default: false }, bericht: { type: 'string', default: join(ROOT, 'pruefung') }
} });

function stop(msg){ console.error(msg); process.exit(2); }
const date = opt.datum ? new Date(opt.datum.includes('T') ? opt.datum : opt.datum + 'T12:00') : null;
if(date && isNaN(date)) stop('--datum nicht verstanden: ' + opt.datum);
const widths = opt.breiten.split(',').map(Number);
if(widths.some(w => !(w >= 200))) stop('--breiten nicht verstanden: ' + opt.breiten);
const dataDir = opt.daten && resolve(opt.daten);
if(dataDir){
  const own = existsSync(dataDir) ? readdirSync(dataDir).filter(f => f.endsWith('.json')) : [];
  if(!own.length) stop('Keine .json-Dateien in ' + dataDir);
  for(const f of own){ try { JSON.parse(readFileSync(join(dataDir, f), 'utf8')); } catch(e){ stop(f + ' ist kein gültiges JSON: ' + e.message); } }
  console.log('Ersetzt: ' + own.join(', '));
}

function loadPlaywright(){
  const require = createRequire(import.meta.url);
  try { return require('playwright'); } catch(e){}
  try { return require(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); }
  catch(e){ stop('Playwright fehlt: npm install --no-save playwright && npx playwright install chromium'); }
}

function serve(){
  const server = createServer((req, res) => {
    const file = resolve(ROOT, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if(!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

/* ---- Läuft in der Seite ---- */

/* Wartet, bis 400 ms lang nichts mehr eingefügt wird */
function settled(){
  return new Promise(done => {
    let timer = setTimeout(end, 400);
    const limit = setTimeout(end, 6000);
    const watch = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(end, 400); });
    watch.observe(document.documentElement, { childList: true, subtree: true });
    function end(){ watch.disconnect(); clearTimeout(timer); clearTimeout(limit); document.fonts.ready.then(() => done()); }
  });
}

function inspect(){
  const found = [], W = document.documentElement.clientWidth, H = innerHeight;
  const styles = new Map();
  const css = el => styles.get(el) || (styles.set(el, getComputedStyle(el)), styles.get(el));
  const where = el => {
    const named = el.closest('[id]');
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    return (named && named !== el ? '#' + named.id + ' ' : '') + el.tagName.toLowerCase() + (el.id ? '#' + el.id : cls ? '.' + cls : '');
  };
  const short = s => { s = s.replace(/\s+/g, ' ').trim(); return s.length > 70 ? s.slice(0, 69) + '…' : s; };
  const add = (kind, el, text, r) => found.push({ kind, where: where(el), text, box: r && { x: r.left, y: r.top + scrollY, w: r.right - r.left, h: r.bottom - r.top } });

  /* Höhe der Grossbuchstaben statt der Zeilenbox, sonst gälten enge Zeilen als überlappend */
  const pen = document.createElement('canvas').getContext('2d'), metrics = new Map();
  function glyphs(el){
    const s = css(el), font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    if(!metrics.has(font)){ pen.font = font; const m = pen.measureText('H'); metrics.set(font, { up: m.fontBoundingBoxAscent, cap: m.actualBoundingBoxAscent }); }
    return metrics.get(font);
  }

  /* Was ist von einem Element überhaupt sichtbar? null = nichts. clip = sichtbares Fenster aller Eltern. */
  const frames = new Map();
  function frame(el){
    if(!el || el === document.documentElement) return { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6, pinned: null, cut: null, layer: null };
    if(frames.has(el)) return frames.get(el);
    let f = frame(el.parentElement);
    const s = css(el);
    if(f && (s.display === 'none' || s.opacity === '0' || s.contentVisibility === 'hidden')) f = null;
    if(f && el !== document.body){
      if(s.position === 'fixed') f = { left: 0, top: 0, right: W, bottom: H, pinned: el, cut: null };
      else if(s.position === 'sticky') f = { ...f, pinned: el };
      const cx = s.overflowX !== 'visible', cy = s.overflowY !== 'visible', shape = s.clipPath !== 'none' || (s.clip && s.clip !== 'auto');
      if(cx || cy || shape){
        const r = el.getBoundingClientRect();
        f = { ...f };
        if(shape && (r.width <= 2 || r.height <= 2 || /inset\(50%|rect\(0/.test(s.clipPath + s.clip))) f = null; // nur für Vorleseprogramme
        else if(r.width <= 1 || r.height <= 1) f = null;
        else {
          /* Was in einem schiebbaren Kasten steht, lässt sich hervorholen und ist nicht abgeschnitten */
          if(s.overflowX === 'auto' || s.overflowX === 'scroll') f.cutX = { scrolls: true };
          if(s.overflowY === 'auto' || s.overflowY === 'scroll') f.cutY = { scrolls: true };
          if(cx && (r.left > f.left || r.right < f.right)){ f.left = Math.max(f.left, r.left); f.right = Math.min(f.right, r.right); if(s.overflowX === 'hidden' || s.overflowX === 'clip') f.cutX = { scrolls: false }; }
          if(cy && (r.top > f.top || r.bottom < f.bottom)){ f.top = Math.max(f.top, r.top); f.bottom = Math.min(f.bottom, r.bottom); if(s.overflowY === 'hidden' || s.overflowY === 'clip') f.cutY = { scrolls: false }; }
        }
      }
    }
    frames.set(el, f);
    return f;
  }

  /* Alle sichtbaren Textzeilen */
  const lines = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for(let n; (n = walk.nextNode());){
    const el = n.parentElement;
    if(!n.data.trim() || !el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE|OPTION|TEXTAREA)$/i.test(el.tagName)) continue;
    const f = frame(el), s = css(el);
    if(!f || s.visibility !== 'visible' || /rgba\(.*, 0\)|transparent/.test(s.color) || el.closest('details:not([open]) > :not(summary)')) continue;
    range.selectNodeContents(n);
    const svg = el.namespaceURI.endsWith('svg'), g = svg ? null : glyphs(el), box = el.getBoundingClientRect();
    for(const r of svg ? [box] : range.getClientRects()){
      if(r.width < 2 || r.height < 2) continue;
      const top = svg ? r.top + r.height * .2 : r.top + g.up - g.cap, bottom = svg ? r.bottom - r.height * .25 : r.top + g.up;
      const t = { el, node: n, text: n.data, left: r.left, right: r.right, top, bottom, f };
      const seen = { left: Math.max(t.left, f.left), right: Math.min(t.right, f.right), top: Math.max(top, f.top), bottom: Math.min(bottom, f.bottom) };
      if(seen.right - seen.left < 1 || seen.bottom - seen.top < 1) continue;
      t.seen = seen;
      lines.push(t);
    }
  }

  /* 1. Platzhalter und Fehlermeldungen im Text */
  const BAD = [[/\bundefined\b/, 'undefined'], [/\bNaN\b/, 'NaN'], [/\[object \w+\]/, '[object …]'], [/^\s*null\s*$|null null|null-null/, 'null'], [/\bInfinity\b/, 'Infinity'],
    [/Invalid Date/, 'Invalid Date'], [/\[\[|\]\]|\$\{|\{\{/, 'Platzhalter'], [/\*\*\S/, 'Sternchen'],
    [/(konnten?|kann|können) (derzeit |gerade |aktuell )?nicht geladen werden|Fehler beim Laden/i, 'Fehlermeldung'], [/(wird|werden) geladen|^\s*(Lädt|Laden|Lade)\b.*(…|\.\.\.)/i, 'lädt noch']];
  const told = new Set();
  for(const t of lines) for(const [re, name] of BAD) if(re.test(t.text) && !told.has(t.el)){ told.add(t.el); add('Fehlertext', t.el, name + ': «' + short(t.text) + '»', t.seen); }

  /* 2. Überlappende Texte */
  function opaque(el){
    for(let e = el; e; e = e.parentElement){ const s = css(e), c = s.backgroundColor.match(/[\d.]+/g); if(s.backgroundImage !== 'none' || (c && (c.length < 4 || +c[3] > .9) && s.backgroundColor !== 'transparent')) return e; }
    return null;
  }
  /* Deckt eine Fläche den unteren Text ab (Menü, Dialog), ist es kein Fehler */
  function covered(a, b, x, y){
    const keepY = scrollY;
    if(!a.f.pinned && !b.f.pinned) scrollTo({ top: y + keepY - H / 2, behavior: 'instant' });
    const stack = document.elementsFromPoint(x, y + (a.f.pinned || b.f.pinned ? 0 : keepY - scrollY));
    scrollTo({ top: keepY, behavior: 'instant' });
    const ia = stack.indexOf(a.el), ib = stack.indexOf(b.el);
    if(ia < 0 || ib < 0) return ia !== ib && stack.length > 0 && !(ia < 0 ? a : b).el.closest('svg') && css((ia < 0 ? a : b).el).pointerEvents !== 'none';
    const upper = ia < ib ? a.el : b.el, lower = upper === a.el ? b.el : a.el, back = opaque(upper);
    return !!back && !back.contains(lower);
  }
  /* Mit «…» gekürzte Texte: der Browser legt die weggelassenen Zeilen dabei übereinander */
  const dots = e => { for(; e && e !== document.body; e = e.parentElement){ const s = css(e); if(s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none') return true; } return false; };
  lines.sort((a, b) => a.seen.top - b.seen.top);
  const pairs = new Set();
  lines.forEach((a, i) => {
    for(let k = i + 1; k < lines.length && lines[k].seen.top < a.seen.bottom; k++){
      const b = lines[k];
      if(a.f.pinned !== b.f.pinned) continue;
      const w = Math.min(a.seen.right, b.seen.right) - Math.max(a.seen.left, b.seen.left), h = Math.min(a.seen.bottom, b.seen.bottom) - Math.max(a.seen.top, b.seen.top);
      if(w < 2 || h < 2 || (a.node === b.node && dots(a.el))) continue;
      const key = where(a.el) + '|' + where(b.el);
      if(pairs.has(key)) continue;
      const x = Math.max(a.seen.left, b.seen.left) + w / 2, y = Math.max(a.seen.top, b.seen.top) + h / 2;
      if(covered(a, b, x, y)) continue;
      pairs.add(key);
      add('Überlappung', a.el, '«' + short(a.text) + '» und «' + short(b.text) + '»', { left: Math.min(a.seen.left, b.seen.left), right: Math.max(a.seen.right, b.seen.right), top: Math.min(a.seen.top, b.seen.top), bottom: Math.max(a.seen.bottom, b.seen.bottom) });
    }
  });

  /* 3. Abgeschnittene Texte und Seiten, die sich seitlich schieben lassen */
  const cutTables = new Set();
  for(const t of lines){
    /* Gezeichnete Artikelbilder füllen ihren Rahmen und dürfen am Rand beschnitten sein */
    if(/slice/.test(t.el.closest('svg')?.getAttribute('preserveAspectRatio') || '')) continue;
    const f = t.f, sideways = f.cutX && f.cutX.scrolls;
    if(!sideways && !f.pinned && t.left < W && (t.seen.right > W + 1 || t.seen.left < -1)) add('Abgeschnitten', t.el, '«' + short(t.text) + '» ragt aus dem Bildschirm', t.seen);
    const overX = f.cutX && !f.cutX.scrolls && (t.right - f.right > 2 || f.left - t.left > 2), overY = f.cutY && !f.cutY.scrolls && (t.bottom - f.bottom > 2 || f.top - t.top > 2);
    const table = t.el.closest('table');
    if(!(overX || overY) || dots(t.el) || cutTables.has(table)) continue;
    if(table) cutTables.add(table); // ein Fund pro Tabelle genügt
    add('Abgeschnitten', t.el, '«' + short(t.text) + '» ist nicht ganz zu sehen', t.seen);
  }
  const wide = document.documentElement.scrollWidth;
  if(wide > W + 1 && !/hidden|clip/.test(css(document.documentElement).overflowX + css(document.body).overflowX)) add('Abgeschnitten', document.body, 'Die Seite ist ' + (wide - W) + ' Pixel zu breit und lässt sich seitlich schieben');

  /* 4. Leere Bereiche: Kästen ohne Inhalt, Überschriften ohne etwas darunter, grosse Lücken */
  const MEDIA = 'img,svg,canvas,input,select,textarea,video,iframe,progress,meter';
  const shown = el => { const f = frame(el), r = el.getBoundingClientRect(); return !!f && css(el).visibility === 'visible' && r.width > 1 && r.height > 1 && !el.closest('details:not([open]) > :not(summary)'); };
  const media = [...document.body.querySelectorAll(MEDIA)].filter(shown);
  const textIn = new Set(), mark = el => { for(let e = el; e && !textIn.has(e); e = e.parentElement) textIn.add(e); };
  lines.forEach(t => mark(t.el)); media.forEach(mark);
  const painted = el => { const s = css(el); return s.backgroundImage !== 'none' || ['::before', '::after'].some(p => { const c = getComputedStyle(el, p); return c.content !== 'none' && c.content !== 'normal' && (c.content.length > 2 || c.backgroundImage !== 'none'); }); };
  const empty = new Set();
  for(const el of document.body.querySelectorAll('section,article,main,div,ul,ol,table,p,details,a,button,[role=tabpanel]')){
    if(textIn.has(el) || empty.has(el.parentElement) || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    if(r.width < 80 || r.height < 30 || el.closest('[aria-hidden=true]') || painted(el) || [...el.querySelectorAll('*')].some(painted)) continue;
    empty.add(el);
    add('Leerer Bereich', el, Math.round(r.width) + ' × ' + Math.round(r.height) + ' Pixel ohne Inhalt', r);
  }
  const heads = [...document.body.querySelectorAll('h1,h2,h3,h4')].filter(h => textIn.has(h) && shown(h) && !h.closest('summary,button,a'));
  const items = lines.map(t => ({ el: t.el, top: t.seen.top, f: t.f })).concat(media.map(m => ({ el: m, top: m.getBoundingClientRect().top, f: frame(m) })));
  heads.forEach((h, i) => {
    const r = h.getBoundingClientRect(), next = heads[i + 1];
    if(next && next.tagName > h.tagName) return;
    const end = next ? next.getBoundingClientRect() : null;
    if(end && end.top < r.bottom - 2) return; // daneben, nicht darunter
    if(!items.some(t => !h.contains(t.el) && !t.f.pinned && (h.compareDocumentPosition(t.el) & 4) && (!next || (next.compareDocumentPosition(t.el) & 2)) && !next?.contains(t.el)))
      add('Leerer Bereich', h, 'Unter der Überschrift «' + short(h.textContent) + '» steht nichts', r);
  });
  const spans = lines.filter(t => !t.f.pinned).map(t => [t.seen.top, t.seen.bottom]).concat(media.filter(m => !frame(m).pinned).map(m => { const r = m.getBoundingClientRect(); return [r.top, r.bottom]; })).sort((a, b) => a[0] - b[0]);
  let reach = spans.length ? spans[0][1] : 0;
  for(const [a, b] of spans){ if(a - reach > 350) add('Leerer Bereich', document.body, Math.round(a - reach) + ' Pixel hohe Lücke', { left: 0, right: W, top: reach, bottom: a }); reach = Math.max(reach, b); }
  if(lines.filter(t => !t.f.pinned && !t.el.closest('header')).length < 2) add('Leerer Bereich', document.body, 'Die Seite zeigt keinen Inhalt');

  /* 5. Bilder */
  for(const m of media){
    if(m.tagName === 'IMG' && m.complete && !m.naturalWidth && m.getAttribute('src') && new URL(m.src).host === location.host) add('Fehler', m, 'Bild lädt nicht: ' + m.getAttribute('src'), m.getBoundingClientRect());
    if(m.tagName === 'CANVAS' && m.width && m.height && m.getBoundingClientRect().width > 40 && css(m).pointerEvents !== 'none'){ // Konfetti ist reine Zierde
      try {
        const small = document.createElement('canvas'); small.width = small.height = 24;
        const c = small.getContext('2d'); c.drawImage(m, 0, 0, 24, 24);
        const d = new Uint32Array(c.getImageData(0, 0, 24, 24).data.buffer);
        if(d.every(p => p === d[0])) add('Leerer Bereich', m, 'Gezeichnetes Bild ist leer', m.getBoundingClientRect());
      } catch(e){}
    }
  }
  return found;
}

const openDetails = () => { document.querySelectorAll('details:not([open])').forEach(d => { d.open = true; }); };

/* ---- Ablauf ---- */
const { chromium } = loadPlaywright();
const server = opt.url ? null : await serve();
const base = opt.url ? (/\/$/.test(opt.url) ? opt.url : opt.url + '/') : 'http://127.0.0.1:' + server.address().port + '/';
const host = new URL(base).host;
const browser = await chromium.launch();
const findings = new Map(), notes = new Set(), fontCache = new Map();
const clean = u => decodeURIComponent(u.replace(base, '')).replace(/\?v=\w+$/, '');
let checked = 0, espnDown = false;

async function font(route){
  const url = route.request().url();
  if(!fontCache.has(url)) fontCache.set(url, route.fetch({ timeout: 15000 }).then(async r => ({ status: r.status(), headers: r.headers(), body: await r.body() })).catch(() => null));
  const res = await fontCache.get(url);
  if(!res || res.status !== 200){ notes.add('Die Schriften liessen sich nicht laden. Überlappungen sind darum nur ungefähr geprüft.'); return route.abort(); }
  delete res.headers['content-encoding']; delete res.headers['content-length'];
  return route.fulfill(res);
}

async function newContext(width, team){
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale: 'de-CH', timezoneId: 'Europe/Zurich', serviceWorkers: 'block', reducedMotion: 'reduce' });
  if(date) await ctx.clock.setFixedTime(date);
  if(team) await ctx.addInitScript(t => { try { localStorage.setItem('draftroom-my-name', t); } catch(e){} }, team);
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if(u.host === host){
      const m = dataDir && u.pathname.match(/\/data\/([\w-]+\.json)$/);
      if(m && existsSync(join(dataDir, m[1]))) return route.fulfill({ path: join(dataDir, m[1]), contentType: 'application/json' });
      return route.continue();
    }
    if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return font(route);
    if(u.host.endsWith('.espn.com') && route.request().method() === 'GET') return route.continue();
    return /^(data|blob):/.test(u.protocol) ? route.continue() : route.abort();
  });
  return ctx;
}

/* Gleiche Funde auf mehreren Breiten, Durchgängen und Teams oder Artikeln derselben Seite nur einmal melden */
async function report(page, job, state, list){
  for(const f of list){
    if(f.kind === 'Fehlertext' && espnDown && NEEDS_ESPN.test(f.text)){ notes.add('ESPN hat nicht geantwortet: Free Agents und Live-Daten im Draft-Board sind nicht geprüft.'); continue; }
    const key = [job.path.split(/[?#]/)[0], f.kind, f.where, f.kind === 'Fehler' ? f.text : f.text.replace(/\d+/g, '0')].join('|');
    const old = findings.get(key);
    if(old){ old.widths.add(job.width); old.paths.add(job.path); old.teamOnly &&= !!job.team; continue; }
    const entry = { ...f, path: job.path, widths: new Set([job.width]), paths: new Set([job.path]), teamOnly: !!job.team, state };
    findings.set(key, entry);
    if(!f.box) continue;
    entry.image = 'fund-' + String(findings.size).padStart(3, '0') + '.png';
    const size = await page.evaluate(() => [document.documentElement.scrollHeight, innerWidth]);
    const top = Math.max(0, f.box.y - 120), height = Math.min(600, Math.max(260, f.box.h + 240), size[0] - top);
    await page.evaluate(b => { const m = document.createElement('div'); m.id = 'pruef-marke'; m.style.cssText = 'position:absolute;z-index:2147483647;pointer-events:none;outline:3px solid #e0007a;left:' + b.x + 'px;top:' + (b.y - document.body.getBoundingClientRect().top - scrollY) + 'px;width:' + b.w + 'px;height:' + b.h + 'px'; (document.querySelector('dialog[open]') || document.body).appendChild(m); }, f.box);
    await page.screenshot({ path: join(opt.bericht, entry.image), fullPage: true, clip: { x: 0, y: top, width: size[1], height } }).catch(() => { delete entry.image; });
    await page.evaluate(() => document.getElementById('pruef-marke')?.remove());
  }
}

async function check(ctx, job){
  const page = await ctx.newPage(), errors = [];
  const fail = (text, at) => errors.push({ kind: 'Fehler', where: at || 'Skript', text: clean(text) });
  page.on('pageerror', e => fail((e.stack || String(e)).split('\n').slice(0, 2).map(s => s.trim()).join(' ')));
  page.on('console', m => {
    const from = m.location().url || '';
    if(m.type() === 'error' && !/^Failed to load resource|blocked by|ERR_FAILED/.test(m.text()) && (!from || from.startsWith(base))) fail(m.text());
  });
  /* Ruhig ist die Seite erst, wenn auch keine eigene Datei und keine Antwort von ESPN mehr unterwegs ist */
  const espn = url => /\.espn\.com$/.test(new URL(url).host);
  const pending = new Set(), ended = r => pending.delete(r);
  page.on('request', r => { if(r.url().startsWith(base) || espn(r.url())) pending.add(r); });
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
  async function quiet(){
    const until = Date.now() + 15000;
    do {
      while(pending.size && Date.now() < until) await page.waitForTimeout(50);
      await page.evaluate(settled);
    } while(pending.size && Date.now() < until);
    if([...pending].some(r => espn(r.url()))) espnDown = true;
  }
  page.on('requestfailed', r => { if(espn(r.url())) espnDown = true; });
  page.on('response', r => {
    if(r.status() >= 400 && espn(r.url())) espnDown = true;
    const name = clean(r.url()).split('?')[0];
    if(r.url().startsWith(base) && r.status() >= 400 && !MAY_BE_MISSING.includes(name)) fail('Datei fehlt (' + r.status() + '): ' + name, 'Datei');
  });
  let links = [];
  try {
    const res = await page.goto(base + job.path, { waitUntil: 'load', timeout: 30000 });
    if(res && res.status() >= 400) throw new Error('Seite antwortet mit ' + res.status());
    await quiet();
    if(job.menu){ await page.click('#playFab'); await page.waitForTimeout(700); }
    await report(page, job, job.menu ? 'Menü offen' : '', await page.evaluate(inspect));
    if(!job.menu){
      const tabs = await page.locator('[role=tab]:visible').count();
      for(let i = 0; i < Math.max(1, tabs); i++){
        let name = '';
        if(tabs){ const tab = page.locator('[role=tab]:visible').nth(i); name = 'Reiter «' + (await tab.innerText()).replace(/\s+/g, ' ').trim() + '», '; await tab.click(); }
        /* Zweimal, weil in aufgeklappten Kapiteln weitere stecken, die erst dann geschrieben werden */
        for(let k = 0; k < 2; k++){ await page.evaluate(openDetails); await quiet(); }
        await report(page, job, name + 'alles aufgeklappt', await page.evaluate(inspect));
      }
    }
    links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.href));
  } catch(e){ fail('Prüfung abgebrochen: ' + e.message.split('\n')[0], 'Seite'); }
  await report(page, job, '', errors);
  await page.close();
  checked++;
  return links;
}

async function run(jobs){
  const queue = jobs.slice(), links = new Map();
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for(let job; (job = queue.shift());){
      /* Eigener Kontext pro Seite: was eine Seite im Browser speichert, darf die nächste nicht beeinflussen */
      const ctx = await newContext(job.width, job.team);
      for(const href of await check(ctx, job)) if(!links.has(href)) links.set(href, job.path);
      await ctx.close();
    }
  }));
  return links;
}

try {
  rmSync(opt.bericht, { recursive: true, force: true });
  mkdirSync(opt.bericht, { recursive: true });
  const wanted = opt.seiten ? opt.seiten.split(',') : null;
  const want = p => !wanted || wanted.some(w => p.includes(w));
  const pages = readdirSync(ROOT).filter(f => f.endsWith('.html') && !FORWARDS.includes(f));
  /* Teams aus der Seite selbst lesen, damit es gleich ist, in welcher Datei sie stehen */
  const first = await newContext(widths[0]), start = await first.newPage();
  await start.goto(base + 'profil.html', { waitUntil: 'load', timeout: 30000 });
  const teams = await start.evaluate(() => window.DraftRoomShared?.TEAM_NAMES || []);
  await first.close();
  if(!teams.includes(opt.team)) stop('Unbekanntes Team: ' + opt.team + '. Möglich: ' + teams.join(', '));
  const q = encodeURIComponent, jobs = [];
  for(const width of widths){
    for(const p of pages.concat('power-rankings.html?view=transfers')) jobs.push({ path: p, width }, { path: p, width, team: opt.team });
    jobs.push({ path: 'team.html?mein', width, team: opt.team }, { path: 'my-team.html', width }, { path: 'start.html', width, team: opt.team, menu: true });
    for(const t of teams) jobs.push({ path: 'team.html?team=' + q(t), width }, { path: 'wrapped.html?team=' + q(t), width });
  }
  const links = await run(jobs.filter(j => want(j.path)));

  /* Artikel: zuerst jene zur ganzen Saison, dann die neuesten Wochen */
  const weekOf = path => Number((path.match(/#\d{4}-w(\d+)/) || [0, 99])[1]);
  let articles = [...links.keys()].filter(h => h.startsWith(base + 'news.html#')).map(h => h.slice(base.length))
    .sort((a, b) => weekOf(b) - weekOf(a) || a.localeCompare(b));
  const all = articles.length;
  if(!opt['alle-artikel']) articles = articles.slice(0, LATEST_ARTICLES);
  const more = await run(articles.filter(want).map(path => ({ path, width: widths[widths.length - 1] })));
  if(articles.length < all) notes.add(articles.length + ' von ' + all + ' Artikeln geprüft (alle: --alle-artikel).');

  /* Interne Links auf Dateien, die es nicht gibt */
  const files = new Map();
  for(const [href, from] of [...links, ...more]) if(href.startsWith(base)){ const f = href.split(/[?#]/)[0]; if(f !== base && !files.has(f)) files.set(f, from); }
  for(const [file, from] of files){
    const res = await fetch(file, { method: 'HEAD' }).catch(() => null);
    if(!res || res.status >= 400) findings.set('link|' + file, { kind: 'Fehler', where: 'Link', text: 'Link führt ins Leere: ' + clean(file), path: from, widths: new Set(), paths: new Set([from]), state: '' });
  }

  /* Jede Seite sagt Suchmaschinen, dass sie wegbleiben sollen (Nummer 56) */
  for(const path of pages.concat(FORWARDS).filter(want)){
    const html = await fetch(base + path).then(r => r.ok ? r.text() : '').catch(() => '');
    if(html && !/<meta name="robots" content="noindex">/.test(html)) findings.set('robots|' + path, { kind: 'Fehler', where: 'head', text: 'Google darf diese Seite aufnehmen: <meta name="robots" content="noindex"> fehlt', path, widths: new Set(), paths: new Set([path]), state: '' });
  }

  const order = ['Fehler', 'Fehlertext', 'Leerer Bereich', 'Überlappung', 'Abgeschnitten'];
  const list = [...findings.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.path.localeCompare(b.path));
  const setup = (opt.url || 'lokale Dateien') + (date ? ', Datum ' + date.toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' }) : '') + (dataDir ? ', Daten aus ' + opt.daten : '') + ', Breiten ' + widths.join(' und ');
  const head = checked + ' Ansichten geprüft, ' + (list.length ? list.length + (list.length === 1 ? ' Fund' : ' Funde') : 'nichts gefunden');
  const md = ['# Automatische Prüfung', '', '**' + head + '** (' + setup + ')', '', ...[...notes].map(n => '- Hinweis: ' + n), ''];
  if(!checked) stop('Keine Seite passt zu --seiten ' + opt.seiten);
  for(const kind of order){
    const part = list.filter(f => f.kind === kind);
    if(!part.length) continue;
    md.push('## ' + kind + ' (' + part.length + ')', '');
    for(const f of part) md.push('- `' + clean(base + f.path) + '`' + (f.widths.size ? ' bei ' + [...f.widths].join('/') : '') + (f.paths.size > 1 ? ' und ' + (f.paths.size - 1) + ' weitere Ansichten' : '') + (f.teamOnly ? ', nur mit gewähltem Team' : '') + (f.state ? ', ' + f.state : '') + ': ' + f.text.replace(/[<>|]/g, '\\$&') + ' (`' + f.where + '`)' + (f.image ? ' → ' + f.image : ''));
    md.push('');
  }
  writeFileSync(join(opt.bericht, 'bericht.md'), md.join('\n'));
  console.log(md.slice(2).join('\n'));
  process.exitCode = list.length ? 1 : 0;
} catch(e){ console.error(e); process.exitCode = 2; }
finally { await browser.close(); server?.close(); }
