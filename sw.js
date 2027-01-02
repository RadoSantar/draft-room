// Fantasy Playbook – Service Worker: installierbar als App und offline lesbar mit dem letzten Stand.
//
// Grundregel: immer zuerst das Netz, die Kopie nur ohne Verbindung. Mit Internet sieht man also stets
// den neuesten Stand. Jede Antwort aus dem Netz ersetzt die Kopie. Zusätzlich holt refreshAll()
// höchstens alle 15 Minuten alle Seiten und Daten, damit offline auch Seiten gehen, die man auf
// diesem Gerät noch nie geöffnet hat (unverändert = 304, kostet fast nichts).
//
// Neue Seite, neues Skript oder neue Datei in data/: hier in FILES ergänzen.
var CACHE = 'playbook-offline-v1';
var REFRESH_MS = 15 * 60 * 1000;
var SLOW_MS = 5000; // antwortet das Netz so lange nicht, gilt es als weg (Funkloch, Zug)
var SAVED = 'X-Playbook-Saved';     // Zeitpunkt der Kopie (ms)
var VERSION = 'X-Playbook-Version'; // ?v= der Kopie
var FILES = [
  'start.html', 'my-team.html', 'schedule.html', 'tabelle.html', 'power-rankings.html', 'team.html', 'suche.html',
  'hall-of-fame.html', 'draft.html', 'draft-board.html', 'index.html', 'profil.html',
  'news.html', 'wrapped.html', 'vergleich.html', 'kalender.html', 'playoff-rechner.html', 'draft-reihenfolge.html', 'tippspiel.html', 'live.html',
  'theme.css', 'shared.js', 'sync.js', 'season.js', 'share.js', 'lineups.js', 'tips-calc.js', 'team-tips.js', 'calendar.js', 'wrapped.js', 'playoff-calc.js', 'news.js', 'news-artikel.js', 'news-bilder.js', 'news-motive.js', 'prognose.js', 'titelseite.js',
  'vendor/hyphen.js', 'vendor/hyphen-de.js', 'saisonverlauf.js', 'live.js', 'live-punkte.js', 'live-demo.js', 'live-echt.js', 'live.css', 'live-demo/woche-16.json',
  'manifest.json', 'icons/wappen-192.png', 'icons/wappen-apple-180.png', 'icons/favicon.svg'
].concat([
  'apukalypse-now', 'buhaaner', 'hopp-schwiiz', 'queen-of-chaos', 'run-cmc', 'saints-of-anarchy', 'sherlock-mahomes',
  'tackleberry-finn', 'tm06', 'zurich-city-ravens', 'lord-of-the-rings'
].reduce(function(all, n){ return all.concat('icons/teams/' + n + '.svg', 'icons/teams/' + n + '-klein.svg'); }, [])).concat([
  'conference-standings-history', 'draft-points', 'forecast-review', 'game-recaps', 'injuries', 'league-history', 'live-snapshots', 'month-awards', 'matchup-previews', 'playoff-bracket',
  'playoff-picture', 'power-rankings', 'power-rankings-history', 'power-rating', 'roster', 'rostered-ids',
  'scoreboard', 'season-archive', 'season-personality', 'season-recap', 'season-stats', 'standings', 'suggestion-history',
  'team-content', 'transaction-analyses', 'transactions', 'waiver-trends', 'week-previews', 'week-recaps',
  'weekly-lineups', 'winter-series', 'wrapped-story'
].map(function(n){ return 'data/' + n + '.json'; }));

self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf('playbook-offline-') === 0 && k !== CACHE; })
      .map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.href.indexOf(self.registration.scope) === 0) e.respondWith(ownFile(e, url));
  else if(isForeign(url)) e.respondWith(foreign(e, url.host === 'fonts.gstatic.com'));
  // Alles andere (ESPN-Live-Daten, Supabase, Statistik) läuft unverändert am Service Worker vorbei.
});

// shared.js meldet sich nach dem Laden jeder Seite.
self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'refresh') e.waitUntil(Promise.all([refreshAll(), addForeign(e.data.loaded || [])]));
});

/* Eine Kopie pro Datei, egal mit welchem ?v=, ?name= usw. sie aufgerufen wurde. */
function keyOf(url){
  var path = url.pathname;
  if(path.slice(-1) === '/') path += 'index.html';
  else if(path.split('/').pop().indexOf('.') < 0) path += '.html';
  return url.origin + path;
}

async function save(url, res){
  var cache = await caches.open(CACHE);
  if(res.status === 404) return cache.delete(keyOf(url));
  if(res.status !== 200 || (res.redirected && keyOf(new URL(res.url)) !== keyOf(url))) return;
  var headers = new Headers(res.headers);
  headers.set(SAVED, String(Date.now()));
  headers.set(VERSION, url.searchParams.get('v') || '');
  var body = await res.blob();
  await cache.put(keyOf(url), new Response(body, { status: 200, headers: headers }));
}

async function ownFile(e, url){
  var network = fetch(e.request);
  e.waitUntil(network.then(function(res){ return save(url, res.clone()); }).catch(function(){}));
  var copy = await (await caches.open(CACHE)).match(keyOf(url));
  if(!copy) return network;

  // Bei langsamem Netz nie ein altes Skript zu einer neuen Seite mischen: dort muss ?v= passen.
  var version = url.searchParams.get('v');
  var mayGiveUp = !version || version === copy.headers.get(VERSION);
  var timer;
  try {
    var res = await (mayGiveUp ? Promise.race([network, new Promise(function(ok, fail){ timer = setTimeout(fail, SLOW_MS); })]) : network);
    if(res.status < 500) return res;
  } catch(err){
  } finally { clearTimeout(timer); }
  tellPage(e, Number(copy.headers.get(SAVED)));
  return copy;
}

function isForeign(url){
  return url.host === 'fonts.gstatic.com' || url.host === 'fonts.googleapis.com' || url.host === 'cdn.jsdelivr.net' ||
    (url.host === 'a.espncdn.com' && url.pathname.indexOf('/i/teamlogos/') === 0);
}
async function addForeign(urls){
  var cache = await caches.open(CACHE);
  await Promise.all(urls.map(async function(href){
    var url = new URL(href);
    if(!isForeign(url) || await cache.match(href)) return;
    try {
      var res = await fetch(href, { mode: url.host.indexOf('fonts.') === 0 ? 'cors' : 'no-cors' });
      if(!res.ok && res.type !== 'opaque') return;
      // Schriftdateien aus einem fremden Stylesheet meldet der Browser der Seite nicht, darum hier herauslesen.
      if(url.host === 'fonts.googleapis.com'){
        var css = await res.clone().text(), fonts = [];
        css.replace(/\/\* latin \*\/[^}]*?url\((https:[^)]+)\)/g, function(all, font){ if(fonts.indexOf(font) < 0) fonts.push(font); });
        await addForeign(fonts);
      }
      await cache.put(href, res);
    } catch(err){}
  }));
}

/* Schriften, Supabase-Bibliothek und Team-Logos. Schriftdateien ändern sich unter ihrer Adresse nie. */
async function foreign(e, copyFirst){
  var cache = await caches.open(CACHE);
  var copy = await cache.match(e.request.url);
  if(copy && copyFirst) return copy;
  try {
    var res = await fetch(e.request);
    if(res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request.url, res.clone()).catch(function(){}));
    return res;
  } catch(err){
    if(copy) return copy;
    throw err;
  }
}

/* Die Seite blendet damit den Hinweis «Offline» samt Stand ein. */
function tellPage(e, saved){
  var id = e.clientId || e.resultingClientId;
  if(!id) return;
  e.waitUntil(self.clients.get(id).then(function(c){ if(c) c.postMessage({ type: 'offline-copy', saved: saved }); }));
}

var refreshing = null;
function refreshAll(){
  if(!refreshing) refreshing = doRefresh().catch(function(){}).then(function(){ refreshing = null; });
  return refreshing;
}
async function doRefresh(){
  var cache = await caches.open(CACHE);
  var markerKey = self.registration.scope + '__letzte-aktualisierung';
  var marker = await cache.match(markerKey);
  if(marker && Date.now() - Number(await marker.text()) < REFRESH_MS) return;
  var complete = true;
  var versions = {}; // theme.css -> 20261230i, aus den Seiten gelesen, damit ownFile() ?v= vergleichen kann
  async function load(file){
    var url = new URL(file + (versions[file] ? '?v=' + versions[file] : ''), self.registration.scope);
    try {
      var res = await fetch(url.href, { cache: 'no-cache' });
      if(res.status >= 500) complete = false;
      var html = res.ok && /\.html$/.test(file) ? await res.clone().text() : '';
      html.replace(/(?:src|href)="([\w./-]+)\?v=(\w+)"/g, function(all, name, v){ versions[name] = v; });
      await save(url, res);
    } catch(err){ complete = false; }
  }
  async function loadAll(files){
    var queue = files.slice();
    async function worker(){ while(queue.length) await load(queue.shift()); }
    await Promise.all([worker(), worker(), worker(), worker()]);
  }
  function isPage(f){ return /\.html$/.test(f); }
  await loadAll(FILES.filter(isPage));
  await loadAll(FILES.filter(function(f){ return !isPage(f); }));
  if(complete) await cache.put(markerKey, new Response(String(Date.now())));
}
