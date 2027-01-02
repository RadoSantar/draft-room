/* Fantasy Playbook – gemeinsame Konstanten/Helfer für alle Seiten (index.html, draft.html, schedule.html).
   Cache-Busting: wird überall als "shared.js?v=DATUM" eingebunden - bei Änderungen hier das v= in
   ALLEN Seiten hochzählen, siehe Hinweis in theme.css. */
(function(global){
  if('serviceWorker' in navigator){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
      navigator.serviceWorker.ready.then(function(reg){
        // Beim allerersten Besuch lädt die Seite Schriften und Logo noch am Service Worker vorbei, darum mitgeben.
        var loaded = performance.getEntriesByType('resource').map(function(r){ return r.name; });
        if(reg.active) reg.active.postMessage({ type: 'refresh', loaded: loaded });
      });
    });
    initOfflineHint();
  }

  /* ---- Offline-Hinweis: sagt unten links, von wann der gezeigte Stand ist (siehe sw.js) ----
     navigator.onLine ist auf Android unzuverlässig (meldet im Flugmodus teils "online"). Zum Knopf
     "Neu laden" wird der Hinweis darum erst, wenn eine echte Anfrage durchkommt. */
  function initOfflineHint(){
    var CHECK_MS = 10000;
    var oldest = 0, pill = null, timer = null;
    function stamp(ms){
      var d = new Date(ms), now = new Date();
      return d.toDateString() === now.toDateString()
        ? d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
    }
    function render(online){
      if(!document.body) return document.addEventListener('DOMContentLoaded', function(){ render(online); });
      if(!pill){
        pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'offline-pill';
        pill.setAttribute('role', 'status');
        pill.addEventListener('click', function(){ window.location.reload(); });
        document.body.appendChild(pill);
      }
      pill.hidden = online && !oldest; // nichts Veraltetes auf der Seite, also auch nichts neu zu laden
      pill.disabled = !online;
      pill.textContent = online ? 'Wieder online · Neu laden' : 'Offline-Modus' + (oldest ? ' · Stand ' + stamp(oldest) : '');
    }
    function showOffline(){
      render(false);
      clearTimeout(timer);
      timer = setTimeout(check, CHECK_MS);
    }
    function check(){
      clearTimeout(timer);
      if(document.hidden) return; // weiter bei visibilitychange
      // HEAD läuft am Service Worker vorbei, kann also nicht aus der Kopie beantwortet werden.
      var abort = new AbortController();
      var limit = setTimeout(function(){ abort.abort(); }, 5000);
      fetch('manifest.json', { method: 'HEAD', cache: 'no-store', signal: abort.signal })
        .then(function(r){ if(!r.ok) throw new Error(); render(true); })
        .catch(showOffline)
        .then(function(){ clearTimeout(limit); });
    }
    function recheck(){ if(pill && !pill.hidden && pill.disabled) check(); }
    navigator.serviceWorker.addEventListener('message', function(e){
      if(!e.data || e.data.type !== 'offline-copy') return;
      if(e.data.saved && (!oldest || e.data.saved < oldest)) oldest = e.data.saved;
      showOffline();
    });
    window.addEventListener('offline', showOffline);
    window.addEventListener('online', recheck);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) recheck(); });
    if(!navigator.onLine) showOffline();
  }

  var ADP_URL = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/2026/segments/0/leaguedefaults/3?view=kona_player_info';
  var SLOT_IDS = { QB: 0, RB: 2, WR: 4, TE: 6, K: 17, DST: 16 };
  /* Einzige Quelle für die 10 Liga-Teamnamen (Teamwahl auf profil.html) – bewusst hier zentral
     gepflegt statt pro Seite dupliziert, siehe die "Queen of Chaos"/"Apukalypse Now"-Verwechslung. */
  var TEAM_NAMES = [
    'Apukalypse Now', 'Buhaaner', 'Hopp Schwiiz', 'Queen of Chaos', 'Run CMC',
    'Saints of Anarchy', 'Sherlock Mahomes', 'TM06', 'Tackleberry Finn', 'Zurich City Ravens'
  ];
  var TEAM_ABBR = {
    1:'ATL', 2:'BUF', 3:'CHI', 4:'CIN', 5:'CLE', 6:'DAL', 7:'DEN', 8:'DET', 9:'GB', 10:'TEN',
    11:'IND', 12:'KC', 13:'LV', 14:'LAR', 15:'MIA', 16:'MIN', 17:'NE', 18:'NO', 19:'NYG', 20:'NYJ',
    21:'PHI', 22:'ARI', 23:'PIT', 24:'LAC', 25:'SF', 26:'SEA', 27:'TB', 28:'WSH', 29:'CAR', 30:'JAX',
    33:'BAL', 34:'HOU'
  };

  /* ---- Team-Theme (Farbschema-Picker) – gemeinsam für alle Seiten ---- */
  var THEME_KEY = 'draftroom-team-theme';
  var TEAM_THEMES = [
    { value: 'ari', label: 'Arizona Cardinals' }, { value: 'atl', label: 'Atlanta Falcons' },
    { value: 'bal', label: 'Baltimore Ravens' }, { value: 'buf', label: 'Buffalo Bills' },
    { value: 'car', label: 'Carolina Panthers' }, { value: 'chi', label: 'Chicago Bears' },
    { value: 'cin', label: 'Cincinnati Bengals' }, { value: 'cle', label: 'Cleveland Browns' },
    { value: 'dal', label: 'Dallas Cowboys' }, { value: 'den', label: 'Denver Broncos' },
    { value: 'det', label: 'Detroit Lions' }, { value: 'gb', label: 'Green Bay Packers' },
    { value: 'hou', label: 'Houston Texans' }, { value: 'ind', label: 'Indianapolis Colts' },
    { value: 'jax', label: 'Jacksonville Jaguars' }, { value: 'kc', label: 'Kansas City Chiefs' },
    { value: 'lv', label: 'Las Vegas Raiders' }, { value: 'lac', label: 'Los Angeles Chargers' },
    { value: 'lar', label: 'Los Angeles Rams' }, { value: 'mia', label: 'Miami Dolphins' },
    { value: 'min', label: 'Minnesota Vikings' }, { value: 'ne', label: 'New England Patriots' },
    { value: 'no', label: 'New Orleans Saints' }, { value: 'nyg', label: 'New York Giants' },
    { value: 'nyj', label: 'New York Jets' }, { value: 'phi', label: 'Philadelphia Eagles' },
    { value: 'pit', label: 'Pittsburgh Steelers' }, { value: 'sf', label: 'San Francisco 49ers' },
    { value: 'sea', label: 'Seattle Seahawks' }, { value: 'tb', label: 'Tampa Bay Buccaneers' },
    { value: 'ten', label: 'Tennessee Titans' }, { value: 'wsh', label: 'Washington Commanders' }
  ];

  function logoUrl(theme){ return 'https://a.espncdn.com/i/teamlogos/nfl/500/' + theme + '.png'; }

  // Sofort ausführen (bevor irgendetwas gerendert wird) – verhindert ein Aufblitzen des Standard-Designs.
  try {
    var savedTheme = localStorage.getItem(THEME_KEY);
    if(savedTheme) document.documentElement.setAttribute('data-team-theme', savedTheme);
  } catch(e){}

  function syncHeaderLogo(headerLogo, theme){
    if(!headerLogo) return;
    var url = theme ? logoUrl(theme) : null;
    if(url){
      headerLogo.src = url;
      headerLogo.classList.remove('is-hidden');
    } else {
      headerLogo.classList.add('is-hidden');
      headerLogo.src = '';
    }
  }

  /* Baut den Options-Picker auf (falls leer) und verdrahtet Wechsel + Vorschau + Header-Logo + Persistenz.
     config: { select, headerLogo, previewBall, previewLogo } – nur select ist Pflicht. */
  function initThemePicker(config){
    var root = document.documentElement;
    var select = config.select;
    var headerLogo = config.headerLogo;
    var previewBall = config.previewBall;
    var previewLogo = config.previewLogo;
    if(!select) return;

    if(!select.dataset.populated){
      select.innerHTML = '<option value="">Standard</option>' + TEAM_THEMES.map(function(t){
        return '<option value="' + t.value + '">' + t.label + '</option>';
      }).join('');
      select.dataset.populated = '1';
    }

    function sync(theme){
      select.value = theme;
      var url = theme ? logoUrl(theme) : null;
      if(previewLogo && previewBall){
        if(url){
          previewLogo.src = url;
          previewLogo.classList.remove('is-hidden');
          previewBall.classList.add('is-hidden');
        } else {
          previewLogo.classList.add('is-hidden');
          previewBall.classList.remove('is-hidden');
        }
      }
      syncHeaderLogo(headerLogo, theme);
    }

    function applyTheme(theme){
      if(theme) root.setAttribute('data-team-theme', theme);
      else root.removeAttribute('data-team-theme');
      sync(theme);
      try { localStorage.setItem(THEME_KEY, theme); } catch(e){}
    }

    sync(root.getAttribute('data-team-theme') || '');
    select.addEventListener('change', function(){ applyTheme(select.value); });

    return { applyTheme: applyTheme };
  }

  /* Lädt den gespeicherten Stand des gewählten Teams aus DraftRoomSync (sync.js) und liefert eine
     push()-Funktion für spätere Änderungen zurück. config: { nameInput, statusEl, onPull }, alles
     optional. nameInput ist das Team-Auswahlfeld (nur auf profil.html, wird mit TEAM_NAMES befüllt),
     onPull(row) wird nach jedem erfolgreichen Laden mit den Server-Daten aufgerufen. Gibt null
     zurück, wenn Sync nicht konfiguriert ist (sync.js ohne Zugangsdaten). */
  function initSyncBar(config){
    var sync = global.DraftRoomSync;
    var nameInput = config.nameInput;
    var statusEl = config.statusEl;

    if(nameInput && nameInput.tagName === 'SELECT' && !nameInput.options.length){
      var placeholderOpt = document.createElement('option');
      placeholderOpt.value = '';
      placeholderOpt.textContent = config.placeholder || 'Team wählen…';
      nameInput.appendChild(placeholderOpt);
      TEAM_NAMES.forEach(function(name){
        var opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        nameInput.appendChild(opt);
      });
    }

    function setStatus(text){ if(statusEl) statusEl.textContent = text || ''; }

    var myTeam = getMyTeam();
    if(nameInput) nameInput.value = myTeam;

    /* Ohne Cloud-Sync bleibt die Teamwahl trotzdem nutzbar (nur lokal auf diesem Gerät). */
    if(!sync || !sync.isConfigured()){
      if(nameInput) nameInput.addEventListener('change', function(){ if(sync && sync.setName) sync.setName(nameInput.value); });
      return null;
    }

    /* Was offline nicht gespeichert werden konnte, wird vor dem nächsten Laden nachgereicht. Sonst
       würde der ältere Stand aus der Cloud die Änderung wieder überschreiben. */
    var PENDING_KEY = 'draftroom-unsaved';
    function getPending(){
      try {
        var p = JSON.parse(localStorage.getItem(PENDING_KEY));
        return p && p.name === sync.getName() ? p.fields : null;
      } catch(e){ return null; }
    }
    function setPending(fields){
      try {
        if(fields) localStorage.setItem(PENDING_KEY, JSON.stringify({ name: sync.getName(), fields: fields }));
        else localStorage.removeItem(PENDING_KEY);
      } catch(e){}
    }
    function pushPending(){
      var fields = getPending();
      return fields ? sync.push(fields).then(function(){ setPending(null); }) : Promise.resolve();
    }

    function doPull(){
      if(!sync.getName()){ setStatus(''); return; }
      setStatus('Lade…');
      pushPending().catch(function(){}).then(function(){ return sync.pull(); }).then(function(row){
        setPending(null);
        setStatus(row ? 'Synchronisiert' : 'Neu – noch keine Daten gespeichert');
        if(row && config.onPull) config.onPull(row);
      }).catch(function(){ setStatus('Sync-Fehler'); });
    }

    if(nameInput) nameInput.addEventListener('change', function(){
      sync.setName(nameInput.value);
      doPull();
    });

    doPull();

    return {
      push: function(fields){
        if(!sync.getName()) return;
        setStatus('Speichere…');
        setPending(Object.assign({}, getPending(), fields));
        pushPending().then(function(){ setStatus('Synchronisiert'); })
          .catch(function(){ setStatus(navigator.onLine ? 'Sync-Fehler' : 'Offline, wird später gespeichert'); });
      }
    };
  }

  /* ---- Einstellungen anwenden (alle Seiten ausser profil.html) ----
     Geändert wird alles nur auf profil.html. Die übrigen Seiten zeigen Logo und Team im Header,
     übernehmen das Design aus der Cloud und können über window.__draftRoomSync eigene Felder
     speichern. config: { statusEl, onPull }, beides optional. */
  function initSettings(config){
    config = config || {};
    var headerLogo = document.getElementById('headerLogo');
    var root = document.documentElement;
    syncHeaderLogo(headerLogo, root.getAttribute('data-team-theme') || '');
    renderHeaderProfile();
    global.__draftRoomSync = initSyncBar({
      statusEl: config.statusEl,
      onPull: function(row){
        if(row.theme !== undefined && row.theme !== null){
          if(row.theme) root.setAttribute('data-team-theme', row.theme);
          else root.removeAttribute('data-team-theme');
          syncHeaderLogo(headerLogo, row.theme);
          try { localStorage.setItem(THEME_KEY, row.theme); } catch(e){}
        }
        if(config.onPull) config.onPull(row);
      }
    });
    /* Mit "Zurück" vom Profil holt der Browser die Seite unverändert aus dem Speicher. Wurden dort
       Einstellungen geändert, einmal neu laden. */
    var before = settingsStamp();
    global.addEventListener('pagehide', function(){ before = settingsStamp(); });
    global.addEventListener('pageshow', function(e){ if(e.persisted && settingsStamp() !== before) global.location.reload(); });
  }
  function settingsStamp(){
    try { return [getMyTeam(), localStorage.getItem(THEME_KEY) || '', getRival(), ['blocks', 'news', 'tiles'].map(function(n){ return getHomeList(n).map(function(e){ return e.id + e.on; }).join(' '); }).join('|')].join('|'); } catch(e){ return ''; }
  }
  function renderHeaderProfile(){
    var link = document.getElementById('headerProfile');
    var chosen = !!getMyTeam();
    if(link){
      link.querySelector('.header-profile-name').textContent = 'Team wählen';
      link.classList.toggle('is-needed', !chosen && currentPageId() !== 'profile');
    }
    var pin = document.getElementById('playPin-profile');
    if(pin){
      pin.querySelector('span').textContent = chosen ? 'Profil' : 'Team wählen';
      pin.classList.toggle('is-needed', !chosen);
    }
  }

  /* Seite, die beim Öffnen der App erscheint. Ausgewertet ganz oben in start.html, bevor etwas
     gezeichnet wird: dort stehen die erlaubten Ziele nochmals, bei Änderungen beide anpassen. */
  var START_PAGE_KEY = 'draftroom-start-page';
  var START_PAGES = [
    { href: '', label: 'Start' },
    { href: 'my-team.html', label: 'Mein Team' }, // gespeicherter Wert von früher, start.html öffnet team.html?mein
    { href: 'schedule.html', label: 'Spielplan' },
    { href: 'power-rankings.html?view=transfers', label: 'Transfermarkt' },
    { href: 'power-rankings.html', label: 'Tabelle' } // gespeicherter Wert von früher, start.html öffnet tabelle.html
  ];
  function getStartPage(){ try { return localStorage.getItem(START_PAGE_KEY) || ''; } catch(e){ return ''; } }
  function setStartPage(href){
    try { if(href) localStorage.setItem(START_PAGE_KEY, href); else localStorage.removeItem(START_PAGE_KEY); } catch(e){}
  }

  /* Startseite zum Selberzusammenstellen (profil.html): Blöcke, Schlagzeilen und Kacheln lassen sich ein- und
     ausschalten und ordnen. Gespeichert wird pro Liste die Reihenfolge aller ids, ausgeschaltete mit «-» davor,
     zum Beispiel "team -news schedule". off: am Anfang ausgeschaltet. Neue Einträge einfach hier ergänzen, bei
     Leuten mit eigener Reihenfolge erscheinen sie am Schluss, mit first zuoberst. Ausgeschaltete Blöcke stehen zusätzlich in
     HIDDEN_BLOCKS_KEY: start.html schreibt sie ganz oben als data-hide an <html>, damit beim Laden nichts aufblitzt. */
  var HIDDEN_BLOCKS_KEY = 'draftroom-home-hidden';
  var HOME_LISTS = {
    blocks: { key: 'draftroom-home-blocks', items: [
      { id: 'season', label: 'Deine Saison (nach dem Finale)', first: true },
      { id: 'countdown', label: 'Countdown' },
      { id: 'matchup', label: 'Duell der Woche (während der Saison)' },
      { id: 'table', label: 'Playoffs, Tabelle und Endstand' },
      { id: 'rival', label: 'Lieblingsrivale' },
      { id: 'news', label: 'Schlagzeilen' },
      { id: 'areas', label: 'Kacheln «Direkt zu»' }
    ] },
    news: { key: 'draftroom-home-news', items: [
      { id: 'winter', label: 'Winterserie (nach der Saison)', first: true },
      { id: 'game', label: 'Mein Spiel' },
      { id: 'transfers', label: 'Transfers, im Winter der Meister' },
      { id: 'matchday', label: 'Vorschau und Rückblick' }
    ] },
    tiles: { key: 'draftroom-home-tiles', items: [
      { id: 'team', label: 'Mein Team', href: 'team.html?mein', icon: 'team' },
      { id: 'schedule', label: 'Spielplan', href: 'schedule.html', icon: 'cal' },
      { id: 'guide', label: 'Regeln & Guide', href: 'index.html#guide', icon: 'book' },
      { id: 'hof', label: 'Hall of Fame', href: 'hall-of-fame.html', icon: 'cup' },
      { id: 'profile', label: 'Profil', href: 'profil.html', icon: 'sliders' },
      { id: 'transfers', label: 'Transfermarkt', href: 'power-rankings.html?view=transfers', icon: 'swap' },
      { id: 'news', label: 'News', href: 'news.html', icon: 'news', off: true },
      { id: 'rankings', label: 'Tabelle', href: 'tabelle.html', icon: 'rank', off: true },
      { id: 'teams', label: 'Teams', href: 'team.html', icon: 'teams', off: true },
      { id: 'search', label: 'Suche', href: 'suche.html', icon: 'search', off: true }
    ] }
  };
  /* Alle Einträge einer Liste in der eigenen Reihenfolge, on: eingeschaltet */
  function getHomeList(name){
    var list = HOME_LISTS[name], saved = '', hidden = '';
    try {
      saved = localStorage.getItem(list.key) || '';
      if(name === 'blocks') hidden = localStorage.getItem(HIDDEN_BLOCKS_KEY) || '';
    } catch(e){}
    var order = saved.split(' ').map(function(x){ return x.replace('-', ''); });
    function rank(item){ var i = order.indexOf(item.id); return i >= 0 ? i : item.first ? -1 : 100 + list.items.indexOf(item); }
    return list.items.slice().sort(function(a, b){ return rank(a) - rank(b); }).map(function(item){
      var on = order.indexOf(item.id) >= 0 ? saved.split(' ').indexOf('-' + item.id) < 0 : !item.off;
      if(name === 'blocks') on = hidden.split(' ').indexOf(item.id) < 0;
      return { id: item.id, label: item.label, href: item.href, icon: item.icon, on: on };
    });
  }
  /* entries: [{ id, on }] in der gewünschten Reihenfolge, null stellt den Standard wieder her */
  function setHomeList(name, entries){
    function put(key, value){ if(value) localStorage.setItem(key, value); else localStorage.removeItem(key); }
    try {
      put(HOME_LISTS[name].key, entries && entries.map(function(e){ return (e.on ? '' : '-') + e.id; }).join(' '));
      if(name === 'blocks') put(HIDDEN_BLOCKS_KEY, entries && entries.filter(function(e){ return !e.on; }).map(function(e){ return e.id; }).join(' '));
    } catch(e){}
  }

  /* Lieblingsrivale für die Startseite. Das eigene Team zählt nie als Rivale. */
  var RIVAL_KEY = 'draftroom-rival';
  function getRival(){
    var name = '';
    try { name = localStorage.getItem(RIVAL_KEY) || ''; } catch(e){}
    return TEAM_NAMES.indexOf(name) >= 0 && name !== getMyTeam() ? name : '';
  }
  function setRival(name){
    try { if(name) localStorage.setItem(RIVAL_KEY, name); else localStorage.removeItem(RIVAL_KEY); } catch(e){}
  }

  /* ---- Einheitliche App-Navigation (Tab-Leiste unten + "Mehr"-Blatt) ----
     Wird auf jeder Seite über initHeaderNav() eingehängt, damit Reihenfolge und Beschriftung überall
     gleich sind und die aktive Seite markiert ist. Das "Mehr"-Blatt enthält die seltener gebrauchten
     Seiten und das Profil mit allen Einstellungen. */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    team: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    news: '<path d="M4 4h13v16H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h4"/>',
    rank: '<path d="M5 20v-6M12 20V4M19 20V9"/>',
    cup: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 15v5M8.5 20h7"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    teams: '<path d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6M18 14a6.500 6.500 0 0 1 3.500 6"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
  };
  function icon(name){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }
  var TABS = [
    { id: 'start', href: 'start.html', label: 'Start', icon: 'home' },
    { id: 'team', href: 'team.html?mein', label: 'Mein Team', icon: 'team' },
    { id: 'schedule', href: 'schedule.html', label: 'Spielplan', icon: 'cal' },
    { id: 'transfers', href: 'power-rankings.html?view=transfers', label: 'Transfermarkt', icon: 'swap' }
  ];
  /* group: Knopf im Spielzug-Menü, unter dem die Seite steckt (NAV_GROUPS), ohne Angabe 'liga'.
     pinned: eigener Knopf unter den Gruppen, immer direkt sichtbar. */
  var NAV_GROUPS = [{ id: 'liga', label: 'Liga' }, { id: 'tools', label: 'Tools' }];
  var MORE_LINKS = [
    { id: 'news', href: 'news.html', label: 'News', desc: 'Alle Berichte, Kolumnen und Vorschauen' },
    { id: 'rankings', href: 'tabelle.html', label: 'Tabelle', desc: 'Standings, Playoffs, Power Rankings und Strength of Schedule' },
    { id: 'hof', href: 'hall-of-fame.html', label: 'Hall of Fame', desc: 'Meister, Rekorde, Rivalitäten' },
    { id: 'playoffcalc', href: 'playoff-rechner.html', label: 'Playoff-Rechner', desc: 'Resultate antippen und sehen, wer weiterkommt', group: 'tools' },
    { id: 'pointscalc', href: 'index.html#rechner', label: 'Punkterechner', desc: 'Punkte eines Spielers nach unserem Scoring', group: 'tools' },
    { id: 'tradecalc', href: 'index.html#trade-rechner', label: 'Trade-Rechner', desc: 'Ist ein Trade ausgeglichen?', group: 'tools' },
    { id: 'guide', href: 'index.html#guide', label: 'Regeln & Guide', desc: 'Regeln, Scoring, Punkterechner, Tipps' },
    { id: 'tips', href: 'tippspiel.html', label: 'Tippspiel', desc: 'Sieger tippen, Punkte sammeln, Rangliste' },
    { id: 'teams', href: 'team.html', label: 'Teams', desc: 'Alle 10 Teams mit Resultaten, Kader und Transfers' },
    { id: 'compare', href: 'vergleich.html', label: 'Team-Vergleich', desc: 'Zwei Teams direkt nebeneinander' },
    { id: 'calendar', href: 'kalender.html', label: 'Kalender', desc: 'Termine eintragen oder abonnieren' },
    { id: 'wrapped', href: 'wrapped.html', label: 'Saison-Wrapped', desc: 'Die Saison jedes Teams als Story', afterSeason: true },
    { id: 'search', href: 'suche.html', label: 'Suche', desc: 'Spieler, Teams, Transfers und Recaps', icon: 'search', pinned: true },
    { id: 'draft', href: 'draft.html', label: 'Draft', desc: 'Reihenfolge, eigenes Board und Rückschau', group: 'tools' },
    { id: 'profile', href: 'profil.html', label: 'Profil', desc: 'Mein Team, Design und Einstellungen', icon: 'team', pinned: true }
  ];
  function currentPageId(){
    var file = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if(file === 'start.html') return 'start';
    if(file === 'news.html') return 'news';
    if(file === 'schedule.html') return 'schedule';
    if(file === 'power-rankings.html') return 'transfers';
    if(file === 'tabelle.html') return 'rankings';
    if(file === 'hall-of-fame.html') return 'hof';
    if(file === 'draft.html') return 'draft';
    if(file === 'profil.html') return 'profile';
    if(file === 'suche.html') return 'search';
    if(file === 'tippspiel.html') return 'tips';
    if(file === 'team.html'){
      /* Eigenes Team = «Mein Team», alle anderen und die Liste = «Teams» */
      var q = new URLSearchParams(global.location.search), asked = q.get('team');
      return asked ? (asked === getMyTeam() ? 'team' : 'teams') : q.has('mein') ? 'team' : 'teams';
    }
    if(file === 'playoff-rechner.html') return 'playoffcalc';
    if(file === 'kalender.html') return 'calendar';
    if(file === 'wrapped.html') return 'wrapped';
    if(file === 'vergleich.html') return 'compare';
    if(file === 'index.html') return 'guide';
    return '';
  }
  /* Navigationsvariante: 'play' = schwebender Spielzug-Button (live seit 18.12.2026),
     'board' = Anzeigetafel im Header mit Ticker-Reitern, 'tabs' = feste Tab-Leiste unten.
     Zum Wechseln nur diesen Wert ändern. */
  var NAV_STYLE = 'play';

  /* ---- Seite als App: Anleitung passend zum Gerät (Profil und Hinweis auf der Startseite) ----
     Chrome auf Android bietet das Installieren über beforeinstallprompt direkt an, das iPhone nur von Hand. */
  var installEvent = null;
  global.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    installEvent = e;
    document.querySelectorAll('[data-install]').forEach(function(b){ b.hidden = false; });
  });
  function isInstalled(){ return global.navigator.standalone === true || (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches); }
  function deviceKind(){
    var ua = global.navigator.userAgent;
    if(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && global.navigator.maxTouchPoints > 1)) return 'ios';
    return /Android/.test(ua) ? 'android' : 'other';
  }
  function stepsHtml(steps){ return '<ol class="app-steps">' + steps.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ol>'; }

  /* Umschalter Android / iPhone für jede Anleitung auf der Seite. Beide Texte sind HTML und kommen vom
     Aufrufer: el.innerHTML = DraftRoomShared.osGuideHtml(androidHtml, iphoneHtml). Mehr braucht es nicht,
     die Klicks fängt der Listener unten ab. Vorgewählt ist das eigene Gerät, am Computer Android. */
  function osGuideHtml(androidHtml, iosHtml){
    var own = deviceKind() === 'ios' ? 'ios' : 'android';
    function tab(os, label){ return '<button type="button" data-os-tab="' + os + '" aria-pressed="' + (os === own) + '">' + label + '</button>'; }
    function panel(os, html){ return '<div data-os-panel="' + os + '"' + (os === own ? '' : ' hidden') + '>' + html + '</div>'; }
    return '<div class="os-guide"><div class="tabs os-tabs" role="group" aria-label="Anleitung für">' + tab('android', 'Android') + tab('ios', 'iPhone') + '</div>' +
      '<div class="os-body">' + panel('android', androidHtml) + panel('ios', iosHtml) + '</div></div>';
  }
  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('[data-os-tab]');
    if(!btn || btn.getAttribute('aria-pressed') === 'true') return;
    var guide = btn.closest('.os-guide'), body = guide.querySelector('.os-body'), from = body.offsetHeight, next;
    guide.querySelectorAll('[data-os-tab]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === btn)); });
    guide.querySelectorAll('[data-os-panel]').forEach(function(p){
      p.hidden = p.dataset.osPanel !== btn.dataset.osTab;
      if(!p.hidden) next = p;
    });
    if(!body.animate || (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    body.getAnimations().forEach(function(a){ a.cancel(); });
    body.animate([{ height: from + 'px', overflow: 'hidden' }, { height: body.offsetHeight + 'px', overflow: 'hidden' }], { duration: 240, easing: 'ease' });
    next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease' });
  });

  function installGuideHtml(){
    return osGuideHtml(
      stepsHtml(['Öffne diese Seite in Chrome und tippe oben rechts auf die drei Punkte.', 'Tippe auf «Installieren und Verknüpfung erstellen» und dann auf «Installieren».', 'Bestätige. Das goldene Wappen mit «FP» liegt danach bei deinen Apps.']) +
        '<button type="button" class="btn is-main app-install" data-install' + (installEvent ? '' : ' hidden') + '>Jetzt installieren</button>',
      stepsHtml(['Öffne diese Seite in Safari und tippe auf «Teilen». Siehst du den Knopf nicht, steckt er im Menü neben der Adresse.', 'Scrolle nach unten und tippe auf «Zu Home-Bildschirm hinzufügen».', 'Lass «Als Web-App öffnen» eingeschaltet und tippe auf «Hinzufügen».'])
    );
  }
  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('[data-install]');
    if(!btn || !installEvent) return;
    installEvent.prompt();
    installEvent = null;
    btn.hidden = true;
  });

  var LOGO_VERSION = '20261231q'; // hochzählen, wenn sich ein Logo ändert
  var PAST_TEAMS = ['Lord of the Rings']; // nicht mehr dabei, haben aber ein Logo
  /* Teamname als Link auf die Team-Seite; Teams früherer Saisons sehen gleich ausgerichtet aus, sind aber kein Knopf. */
  function teamUrl(name){ return 'team.html?team=' + encodeURIComponent(name); }
  function teamLinkHtml(name){
    return TEAM_NAMES.indexOf(name) >= 0 ? '<a class="team-link" href="' + teamUrl(name) + '">' + teamLogoHtml(name) + '<span>' + escHtml(name) + '</span></a>'
      : '<span class="team-link is-past">' + teamLogoHtml(name) + '<span>' + escHtml(name) + '</span></span>';
  }
  /* Eigenes Team-Logo (icons/teams/). big = grosse Fassung mit breitem Goldrand, sonst die für Listen.
     alt bleibt leer, weil der Name immer daneben steht. Unbekannte Teams haben kein Logo. */
  function teamLogoUrl(name, big){ return 'icons/teams/' + name.toLowerCase().replace(/ /g, '-') + (big ? '' : '-klein') + '.svg?v=' + LOGO_VERSION; }
  function teamLogoHtml(name, big){
    if(TEAM_NAMES.indexOf(name) < 0 && PAST_TEAMS.indexOf(name) < 0) return '';
    return '<img class="team-logo' + (big ? ' is-big' : '') + '" src="' + teamLogoUrl(name, big) + '" alt="" width="' + (big ? 64 : 22) + '" height="' + (big ? 73 : 25) + '">';
  }

  /* ---- Texte von Claude lesbar darstellen: fetter Einstieg, kurze Absätze, grosse Zahl daneben ----
     o.number { value, label } = «Zahl des Spiels», o.title = Schlagzeile über dem Text (im geteilten Bild
     ist sie schon der Titel), o.score = Resultat, o.scoreHidden = Resultat nur für das geteilte Bild. */
  function splitSentences(text){
    var out = [], start = 0, re = /[.!?…]+["“”»)\]]*\s+(?=(?:\[\[[^\]|]*\|)?["„«(]?[A-ZÄÖÜ0-9])/g, m;
    while((m = re.exec(text))){
      if(m[0].charAt(0) === '.' && /(?:(?:^|[^\d.:-])(?<!(?:Platz|Woche|Runde|Seed|Nummer|zu|auf|mit|bei) )\b\d{1,2}|\b[A-Z]|\bSt|\bJr|\bSr|\bvs|\bNr|\bca|\bz\.B)$/.test(text.slice(start, m.index))) continue;
      out.push(text.slice(start, m.index + m[0].length).trim());
      start = m.index + m[0].length;
    }
    if(start < text.length) out.push(text.slice(start).trim());
    return out;
  }
  /* Verweise auf ältere Artikel: [[2026-w09-spiel-7-8|Linktext]] wird zum Link auf die News-Seite, plainRefs
     lässt nur den Linktext stehen (Suche, Teaser). Geprüft hat sie scripts/article-refs.mjs schon. */
  function plainRefs(text){ return String(text || '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/^\*\*(.+?)\*\*/gm, '$1'); }
  function refLinks(html){ return plainRefs(html.replace(/\[\[(\d{4}-[a-z0-9-]+)\|([^\]]+)\]\]/g, '<a class="article-ref" href="news.html#$1">$2</a>')); }
  /* o.keepRefs = Verweise unverändert lassen (news.js setzt sie selbst ein und sammelt die Ziele). */
  /* Winterserie: Texte für die Zwischensaison aus data/winter-series.json, neuster zuerst. Jeder wird an seinem Datum
     (from) von selbst sichtbar. label ist der Monat, url die feste Adresse auf der News-Seite. */
  function loadWinterSeries(){
    return fetch(window.PlaybookConfig ? window.PlaybookConfig.file('winter-series') : 'data/winter-series.json', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }).then(function(d){
        return ((d && d.texts) || []).filter(function(t){ return new Date() >= new Date(t.from); }).sort(function(a, b){ return new Date(b.from) - new Date(a.from); }).map(function(t){
          t.label = new Date(t.from).toLocaleDateString('de-CH', { month: 'long', year: 'numeric', timeZone: 'Europe/Zurich' });
          t.url = 'news.html#' + t.season + '-winter-' + t.id;
          return t;
        });
      });
  }
  function articleHtml(text, o){
    o = o || {};
    var blocks = String(text || '').split(/\n\s*\n/).map(function(b){ return b.trim(); }).filter(Boolean);
    /* Ältere Texte sind ein einziger Block: erster Satz als Einstieg, danach je zwei Sätze */
    if(blocks.length === 1 && !/^#/.test(blocks[0])){
      var s = splitSentences(blocks[0]);
      if(s.length > 2){
        blocks = [s[0]];
        for(var i = 1; i < s.length; i += 2) blocks.push(s.slice(i, i + 2).join(' '));
      }
    }
    var lead = false, html = blocks.map(function(b){
      var h = b.match(/^#{2,4}\s*(.+?)(?:\n([\s\S]*))?$/);
      if(h) return '<h3>' + escHtml(h[1]) + '</h3>' + (h[2] ? '<p>' + escHtml(h[2]).replace(/\n/g, '<br>') + '</p>' : '');
      var first = !lead; lead = true;
      var body = escHtml(b).replace(/\n/g, '<br>');
      if(first) return '<p class="article-lead">' + body + '</p>' + (o.number ? '<div class="article-number"><strong>' + escHtml(o.number.value) + '</strong><span>' + escHtml(o.number.label) + '</span></div>' : '');
      body = body.replace(/^\*\*(.+?)\*\*/, '<strong>$1</strong>'); /* fetter Absatzanfang im Liga-Rückblick */
      if(o.labels) body = body.replace(/^([A-ZÄÖÜ][^:.!?]{1,30}:)/, '<strong>$1</strong>');
      return '<p>' + body + '</p>';
    }).join('');
    return '<div class="article">' + (o.title ? '<h4 class="article-title">' + escHtml(o.title) + '</h4>' : '') +
      (o.score ? '<p class="article-score"' + (o.scoreHidden ? ' hidden' : '') + '>' + escHtml(o.score) + '</p>' : '') + (o.keepRefs ? html : refLinks(html)) + '</div>';
  }
  /* Spiel-Recap. Zahl und Form stehen bei neuen Texten dabei, ältere zeigen den Vorsprung. */
  function recapHtml(r, homeScore, awayScore, o){
    o = o || {};
    var margin = homeScore == null ? null : Math.abs(homeScore - awayScore);
    o.number = r.number || (margin == null ? null : { value: margin.toFixed(1), label: margin === 1 ? 'Punkt Vorsprung' : 'Punkte Vorsprung' });
    o.labels = /^(ticker|urteil|zeugnis|fahndung|kleinanzeige)$/.test(r.form || '');
    return articleHtml(r.recap, o);
  }

  /* ---- Teilen-Knopf. Was beim Antippen passiert, steht in share.js. ----
     kicker ist die Rubrik im Zeitungsartikel, url ist relativ zur Seite. */
  function shareButtonHtml(title, url, kicker){
    return '<button type="button" class="share-btn" data-share-title="' + escHtml(title) + '" data-share-url="' + escHtml(url) + '" data-share-kicker="' + escHtml(kicker || '') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/></svg><span>Teilen</span></button>';
  }

  /* Zwei grosse Links nach dem Finale: Saison-Wrapped und Saisonreise eines Teams (Startseite, Team-Seite).
     recap = data/season-recap.json; ohne geschriebene Saisonreise bleibt nur das Wrapped. */
  function seasonCardsHtml(team, recap){
    var teams = (recap && recap.teams) || {}, id = Object.keys(teams).filter(function(k){ return teams[k].name === team; })[0], tale = id && teams[id];
    function card(href, cls, pic, kicker, title, text){
      return '<a class="season-card ' + cls + '" href="' + href + '"><span class="season-card-pic" aria-hidden="true">' + pic + '</span><span class="season-card-text"><span class="season-card-kicker">' + kicker + '</span><strong>' + escHtml(title) + '</strong><span>' + escHtml(text) + '</span></span></a>';
    }
    return '<div class="season-cards">' +
      card('wrapped.html?team=' + encodeURIComponent(team), 'is-wrapped', '<img src="' + teamLogoUrl(team, true) + '" alt="">', 'Saison-Wrapped', 'Die Story zur Saison', 'Rekorde, Medaillen und Anekdoten zum Durchtippen.') +
      (tale && tale.recap ? card('news.html#' + recap.season + '-saison-team-' + id, 'is-journey', '🗞️', 'Saisonreise', tale.headline || team, 'Die ganze Geschichte von Woche 1 bis zum Finale.') : '') + '</div>';
  }

  /* Alles mit data-after-season hidden (Wrapped) erscheint erst, wenn das Finale in Woche 17 entschieden ist.
     In der neuen Saison ist das Bracket wieder leer, dann verschwindet es von selbst. */
  function showAfterSeason(){
    fetch('data/playoff-bracket.json', { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(b){
      if(!(b && b.champBracket && b.champBracket.final && b.champBracket.final.winner)) return;
      document.querySelectorAll('[data-after-season]').forEach(function(el){ el.hidden = false; });
    }).catch(function(){});
  }

  var appNavReady = false;
  function initHeaderNav(){
    if(appNavReady || !document.body) return;
    appNavReady = true;
    showAfterSeason();
    if(NAV_STYLE === 'play') return initPlayNav();
    if(NAV_STYLE === 'board') return initBoardNav();
    var cur = currentPageId();
    var moreActive = MORE_LINKS.some(function(l){ return l.id === cur; });

    var nav = document.createElement('nav');
    nav.className = 'app-tabs';
    nav.setAttribute('aria-label', 'Hauptnavigation');
    nav.innerHTML = TABS.map(function(t){
      return '<a class="app-tab' + (t.id === cur ? ' is-active' : '') + '" href="' + t.href + '"' + (t.id === cur ? ' aria-current="page"' : '') + '>' + icon(t.icon) + '<span>' + t.label + '</span></a>';
    }).join('') +
      '<button type="button" class="app-tab' + (moreActive ? ' is-active' : '') + '" id="appMoreBtn" aria-haspopup="dialog" aria-expanded="false">' + icon('more') + '<span>Mehr</span></button>';

    var sheet = document.createElement('div');
    sheet.className = 'app-sheet';
    sheet.id = 'appSheet';
    sheet.hidden = true;
    sheet.innerHTML = '<div class="app-sheet-backdrop" data-close></div>' +
      '<div class="app-sheet-panel" role="dialog" aria-label="Weitere Seiten">' +
        '<div class="app-sheet-grip" aria-hidden="true"></div>' +
        MORE_LINKS.map(function(l){
          return '<a class="app-sheet-link' + (l.id === cur ? ' is-active' : '') + '" href="' + l.href + '"' + (l.afterSeason ? ' data-after-season hidden' : '') + '><span class="app-sheet-title">' + l.label + '</span><span class="app-sheet-desc">' + l.desc + '</span></a>';
        }).join('') +
      '</div>';

    document.body.appendChild(sheet);
    document.body.appendChild(nav);
    document.body.classList.add('has-app-tabs');

    var btn = document.getElementById('appMoreBtn');
    function setOpen(open){
      sheet.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('app-sheet-open', open);
    }
    btn.addEventListener('click', function(){ setOpen(sheet.hidden); });
    sheet.addEventListener('click', function(e){ if(e.target.hasAttribute('data-close')) setOpen(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !sheet.hidden) setOpen(false); });
  }

  /* ---- Spielzug-Button: Football unten rechts, fächert die Seiten wie einen Spielzug auf ----
     Hauptseiten als grosse Routen, darüber Suche und Profil, der Rest hinter «Liga» und «Tools».
     Die Auswahl klappt nach oben auf, weil das Menü unten verankert ist: so bleibt jeder Knopf stehen. */
  var BALL_FAB = '<svg class="play-fab-ball" viewBox="0 0 34 20" aria-hidden="true"><ellipse cx="17" cy="10" rx="15.5" ry="8.5" fill="#7A4A2B" stroke="#4E2E19" stroke-width="1"/><path d="M4.5 6.2c1.6.5 1.6 7.1 0 7.6M29.5 6.2c-1.6.5-1.6 7.1 0 7.6" stroke="#F3EFE4" stroke-width="1.2" fill="none" stroke-linecap="round"/><line x1="10" y1="10" x2="24" y2="10" stroke="#F3EFE4" stroke-width="1.5" stroke-linecap="round"/><line x1="13" y1="7.6" x2="13" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/><line x1="17" y1="7.6" x2="17" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/><line x1="21" y1="7.6" x2="21" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/></svg>';
  function initPlayNav(){
    var cur = currentPageId();
    var mainIds = ['news', 'rankings', 'hof'];
    var main = TABS.concat(mainIds.map(function(id){ return MORE_LINKS.filter(function(l){ return l.id === id; })[0]; }));
    var groups = NAV_GROUPS.map(function(g){
      var links = MORE_LINKS.filter(function(l){ return !l.pinned && mainIds.indexOf(l.id) < 0 && (l.group || 'liga') === g.id; });
      return { id: g.id, label: g.label, links: links, active: links.some(function(l){ return l.id === cur; }) };
    });

    var wrap = document.createElement('div');
    wrap.className = 'play-nav';
    wrap.innerHTML =
      '<div class="play-backdrop" data-close hidden></div>' +
      '<nav class="play-menu" id="playMenu" aria-label="Hauptnavigation" hidden>' +
        '<div class="play-more">' + groups.map(function(g){
          return '<div class="play-panel" id="playPanel-' + g.id + '" role="group" aria-label="' + g.label + '" inert><div class="play-panel-clip"><div class="play-panel-grid">' + g.links.map(function(l){
            return '<a class="play-chip' + (l.id === cur ? ' is-active' : '') + '" href="' + l.href + '"' + (l.id === cur ? ' aria-current="page"' : '') + (l.afterSeason ? ' data-after-season hidden' : '') + '>' + l.label + '</a>';
          }).join('') + '</div></div></div>';
        }).join('') +
        '<div class="play-groups">' + groups.map(function(g){
          return '<button type="button" class="play-group' + (g.active ? ' is-active' : '') + '" data-group="' + g.id + '" aria-controls="playPanel-' + g.id + '" aria-expanded="false"><span>' + g.label + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>';
        }).join('') + MORE_LINKS.filter(function(l){ return l.pinned; }).map(function(l){
          return '<a class="play-group play-pin' + (l.id === cur ? ' is-active' : '') + '" id="playPin-' + l.id + '" href="' + l.href + '"' + (l.id === cur ? ' aria-current="page"' : '') + '>' + icon(l.icon) + '<span>' + l.label + '</span></a>';
        }).join('') + '</div></div>' +
        '<ol class="play-routes">' + main.slice().reverse().map(function(t, i){
          var mark = (main.length - 1 - i) % 2 ? 'O' : 'X';
          var active = t.id === cur;
          return '<li style="--i:' + (main.length - 1 - i) + '"><a class="play-route' + (active ? ' is-active' : '') + '" href="' + t.href + '"' + (active ? ' aria-current="page"' : '') + '>' +
            '<span class="play-label">' + t.label + '</span><span class="play-mark" aria-hidden="true">' + mark + '</span></a></li>';
        }).join('') + '</ol>' +
      '</nav>' +
      '<button type="button" class="play-fab" id="playFab" aria-controls="playMenu" aria-expanded="false" aria-label="Navigation öffnen">' + BALL_FAB + '</button>';
    document.body.appendChild(wrap);
    document.body.classList.add('has-play-nav');
    renderHeaderProfile();

    var fab = document.getElementById('playFab');
    var menu = document.getElementById('playMenu');
    var backdrop = wrap.querySelector('.play-backdrop');
    /* immer höchstens eine Gruppe offen, '' schliesst alle */
    function openGroup(id){
      wrap.querySelectorAll('[data-group]').forEach(function(b){
        var open = b.dataset.group === id;
        var panel = document.getElementById('playPanel-' + b.dataset.group);
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.classList.toggle('is-open', open);
        panel.inert = !open;
      });
    }
    wrap.querySelector('.play-groups').addEventListener('click', function(e){
      var b = e.target.closest('[data-group]');
      if(b) openGroup(b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.group);
    });
    function setOpen(open){
      menu.hidden = !open; backdrop.hidden = !open;
      if(open) menu.scrollTop = menu.scrollHeight; else openGroup('');
      wrap.classList.toggle('is-open', open);
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      fab.setAttribute('aria-label', open ? 'Navigation schliessen' : 'Navigation öffnen');
    }
    fab.addEventListener('click', function(){ setOpen(menu.hidden); });
    /* Safari auf dem iPhone zeigt :active (theme.css) nur, wenn die Seite auf Berührungen hört */
    document.addEventListener('touchstart', function(){}, { passive: true });
    initFabHiding();
    backdrop.addEventListener('click', function(){ setOpen(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !menu.hidden){ setOpen(false); fab.focus(); } });
  }

  /* Auf dem Handy liegt der Football über den Resultaten. Beim Runterscrollen verschwindet er samt Pfeil
     nach oben, beim Hochscrollen, ganz oben und ganz unten ist er da (body.is-reading, siehe theme.css). */
  function initFabHiding(){
    var STEP = 14; // so weit muss man in eine Richtung scrollen, sonst flackert es
    var from = global.scrollY;
    function update(){
      var y = Math.max(0, global.scrollY), height = document.documentElement.scrollHeight;
      var atEnd = y < 60 || y + global.innerHeight > height - 40;
      if(atEnd){ document.body.classList.remove('is-reading'); from = y; return; }
      if(Math.abs(y - from) < STEP) return;
      document.body.classList.toggle('is-reading', y > from);
      from = y;
    }
    global.addEventListener('scroll', update, { passive: true });
    /* Auf- und Zuklappen oder nachgeladene Daten ändern die Höhe, ohne dass jemand scrollt */
    if(global.ResizeObserver) new ResizeObserver(function(){ from = global.scrollY; }).observe(document.body);
  }

  /* ---- Anzeigetafel: Header wird zur Stadion-Tafel mit dem eigenen Live-Stand, darunter eine
     wischbare Ticker-Reihe mit allen Seiten. ---- */
  function initBoardNav(){
    var header = document.querySelector('header.topbar');
    if(!header) return;
    var cur = currentPageId();
    var items = TABS.concat([
      { id: 'rankings', href: 'tabelle.html', label: 'Tabelle' },
      { id: 'hof', href: 'hall-of-fame.html', label: 'Hall of Fame' },
      { id: 'guide', href: 'index.html#guide', label: 'Regeln' },
      { id: 'draft', href: 'draft.html', label: 'Draft' },
      { id: 'search', href: 'suche.html', label: 'Suche' },
      { id: 'profile', href: 'profil.html', label: 'Profil' }
    ]);
    var board = document.createElement('div');
    board.className = 'sb-wrap';
    board.innerHTML =
      '<a class="sb-board" id="sbBoard" href="schedule.html"><span class="sb-idle">Fantasy Playbook · Saison 2026</span></a>' +
      '<nav class="sb-ticker" aria-label="Hauptnavigation">' + items.map(function(t){
        var active = t.id === cur;
        return '<a class="sb-tab' + (active ? ' is-active' : '') + '" href="' + t.href + '"' + (active ? ' aria-current="page"' : '') + '>' + t.label + '</a>';
      }).join('<span class="sb-sep" aria-hidden="true">•</span>') +
      '</nav>';
    header.appendChild(board);
    document.body.classList.add('has-board-nav');

    var activeTab = board.querySelector('.sb-tab.is-active');
    if(activeTab){
      var ticker = board.querySelector('.sb-ticker');
      ticker.scrollLeft = Math.max(0, activeTab.offsetLeft - (ticker.clientWidth - activeTab.offsetWidth) / 2);
    }
    function renderBoard(){
      var el = document.getElementById('sbBoard');
      var team = getMyTeam();
      if(!team){ el.innerHTML = '<span class="sb-idle">Fantasy Playbook · Saison 2026</span>'; el.href = 'schedule.html'; return; }
      loadMatchup(team).then(function(m){
        if(!m || getMyTeam() !== team) return;
        var show = m.state !== 'open';
        var state = m.state === 'live' ? '<span class="sb-live">● Live</span>' : (m.state === 'final' ? 'Final' : 'Kickoff folgt');
        el.href = 'schedule.html#week-' + m.week;
        el.innerHTML =
          '<span class="sb-meta">' + escHtml((m.label ? m.label + ' · ' : '') + 'W' + m.week) + ' · ' + state + '</span>' +
          '<span class="sb-rows">' +
            '<span class="sb-row is-mine"><span class="sb-team">' + escHtml(m.team) + '</span><span class="sb-score">' + (show ? fmtScore(m.my) : '--.-') + '</span></span>' +
            '<span class="sb-row"><span class="sb-team">' + escHtml(m.opp) + '</span><span class="sb-score">' + (show ? fmtScore(m.them) : '--.-') + '</span></span>' +
          '</span>';
      });
    }
    renderBoard();
  }

  /* ---- Eine einzige Teamwahl für alle Seiten ----
     Massgeblich ist der Name aus sync.js (draftroom-my-name), den die Teamwahl auf profil.html setzt. Der
     frühere separate Spielplan-Wert (draftroom-my-team) wird einmalig übernommen. */
  var LEGACY_MY_TEAM_KEY = 'draftroom-my-team';
  function getMyTeam(){
    var sync = global.DraftRoomSync;
    var name = (sync && sync.getName && sync.getName()) || '';
    if(!name){
      try { name = localStorage.getItem(LEGACY_MY_TEAM_KEY) || ''; } catch(e){}
      if(name && sync && sync.setName){
        sync.setName(name);
        try { localStorage.removeItem(LEGACY_MY_TEAM_KEY); } catch(e){}
      }
    }
    return TEAM_NAMES.indexOf(name) >= 0 ? name : '';
  }

  /* Echte Termine der NFL-Saison 2026 (offizieller Spielplan, Stand: ESPN-Schedule-API).
     Unsere Liga-Woche N = NFL-Woche N, 1:1 – daher hier direkt übernommen statt berechnet
     (die NFL-Wochen sind nicht immer exakt Do–Mo, z.B. Woche 1 startet 2026 an einem Mittwoch,
     Woche 12 wegen Thanksgiving ebenfalls). */
  /* «24.12. – 28.12.2026» für die Anzeige, WEEK_DATES selbst bleibt maschinenlesbar */
  function weekDates(w){ return WEEK_DATES[w] ? WEEK_DATES[w].replace(/\d{4}(?=–)/, '').replace(/\b0(?=\d\.)/g, '').replace('–', ' – ') : ''; }
  /* «Stand 2.1.2027, 17:05», überall gleich geschrieben */
  function standText(iso){ var d = new Date(iso); return 'Stand ' + d.toLocaleDateString('de-CH') + ', ' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }); }
  var WEEK_DATES = {
    1: '09.09.–14.09.2026', 2: '17.09.–21.09.2026', 3: '24.09.–28.09.2026',
    4: '01.10.–05.10.2026', 5: '08.10.–12.10.2026', 6: '15.10.–19.10.2026',
    7: '22.10.–26.10.2026', 8: '29.10.–02.11.2026', 9: '05.11.–09.11.2026',
    10: '12.11.–16.11.2026', 11: '19.11.–23.11.2026', 12: '25.11.–30.11.2026',
    13: '03.12.–07.12.2026', 14: '10.12.–14.12.2026', 15: '17.12.–21.12.2026',
    16: '24.12.–28.12.2026', 17: '31.12.2026–04.01.2027'
  };
  /* Spielplan der Liga-Phase 2026: [links, Conference, rechts, Conference, Art, Doppel-Duell]. Er bestimmt auf der ganzen
     Seite, welches Team links steht. ESPN führt bei rund der Hälfte der Spiele Heim und Auswärts umgekehrt. Jede Saison ersetzen. */
  var SCHEDULE = [{"w":1,"ty":"max","g":[["Tackleberry Finn","NFC","Apukalypse Now","NFC","intern",false],["Hopp Schwiiz","NFC","Buhaaner","NFC","intern",false],["Run CMC","AFC","Queen of Chaos","AFC","intern",false],["Sherlock Mahomes","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":2,"ty":"mixed","g":[["Saints of Anarchy","NFC","Apukalypse Now","NFC","intern",false],["Sherlock Mahomes","AFC","Queen of Chaos","AFC","intern",false],["Tackleberry Finn","NFC","TM06","AFC","inter",false],["Hopp Schwiiz","NFC","Zurich City Ravens","AFC","inter",false],["Buhaaner","NFC","Run CMC","AFC","inter",false]]},{"w":3,"ty":"mixed","g":[["Buhaaner","NFC","Apukalypse Now","NFC","intern",false],["Run CMC","AFC","Sherlock Mahomes","AFC","intern",false],["Saints of Anarchy","NFC","Queen of Chaos","AFC","inter",false],["Tackleberry Finn","NFC","Zurich City Ravens","AFC","inter",false],["Hopp Schwiiz","NFC","TM06","AFC","inter",true]]},{"w":4,"ty":"mixed","g":[["Saints of Anarchy","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","TM06","AFC","intern",false],["Tackleberry Finn","NFC","Sherlock Mahomes","AFC","inter",true],["Buhaaner","NFC","Queen of Chaos","AFC","inter",false],["Apukalypse Now","NFC","Run CMC","AFC","inter",false]]},{"w":5,"ty":"mixed","g":[["Tackleberry Finn","NFC","Buhaaner","NFC","intern",false],["Zurich City Ravens","AFC","Run CMC","AFC","intern",false],["Saints of Anarchy","NFC","TM06","AFC","inter",false],["Hopp Schwiiz","NFC","Sherlock Mahomes","AFC","inter",false],["Apukalypse Now","NFC","Queen of Chaos","AFC","inter",true]]},{"w":6,"ty":"mixed","g":[["Tackleberry Finn","NFC","Hopp Schwiiz","NFC","intern",false],["Run CMC","AFC","Queen of Chaos","AFC","intern",false],["Saints of Anarchy","NFC","Zurich City Ravens","AFC","inter",true],["Buhaaner","NFC","Sherlock Mahomes","AFC","inter",true],["Apukalypse Now","NFC","TM06","AFC","inter",true]]},{"w":7,"ty":"mixed","g":[["Tackleberry Finn","NFC","Apukalypse Now","NFC","intern",false],["Sherlock Mahomes","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Run CMC","AFC","inter",true],["Hopp Schwiiz","NFC","Queen of Chaos","AFC","inter",true],["Buhaaner","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":8,"ty":"max","g":[["Saints of Anarchy","NFC","Buhaaner","NFC","intern",false],["Apukalypse Now","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","TM06","AFC","intern",false],["Queen of Chaos","AFC","Sherlock Mahomes","AFC","intern",false],["Tackleberry Finn","NFC","Run CMC","AFC","inter",true]]},{"w":9,"ty":"mixed","g":[["Saints of Anarchy","NFC","Tackleberry Finn","NFC","intern",false],["Zurich City Ravens","AFC","Queen of Chaos","AFC","intern",false],["Hopp Schwiiz","NFC","Run CMC","AFC","inter",false],["Buhaaner","NFC","TM06","AFC","inter",false],["Apukalypse Now","NFC","Sherlock Mahomes","AFC","inter",false]]},{"w":10,"ty":"mixed","g":[["Hopp Schwiiz","NFC","Buhaaner","NFC","intern",false],["Run CMC","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Sherlock Mahomes","AFC","inter",false],["Tackleberry Finn","NFC","Queen of Chaos","AFC","inter",false],["Apukalypse Now","NFC","Zurich City Ravens","AFC","inter",false]]},{"w":11,"ty":"mixed","g":[["Hopp Schwiiz","NFC","Apukalypse Now","NFC","intern",false],["TM06","AFC","Queen of Chaos","AFC","intern",false],["Saints of Anarchy","NFC","Run CMC","AFC","inter",true],["Tackleberry Finn","NFC","Sherlock Mahomes","AFC","inter",true],["Buhaaner","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":12,"ty":"mixed","g":[["Saints of Anarchy","NFC","Buhaaner","NFC","intern",false],["Zurich City Ravens","AFC","Sherlock Mahomes","AFC","intern",false],["Tackleberry Finn","NFC","Run CMC","AFC","inter",true],["Hopp Schwiiz","NFC","Queen of Chaos","AFC","inter",true],["Apukalypse Now","NFC","TM06","AFC","inter",true]]},{"w":13,"ty":"max","g":[["Saints of Anarchy","NFC","Tackleberry Finn","NFC","intern",false],["Buhaaner","NFC","Apukalypse Now","NFC","intern",false],["Zurich City Ravens","AFC","Queen of Chaos","AFC","intern",false],["Run CMC","AFC","Sherlock Mahomes","AFC","intern",false],["Hopp Schwiiz","NFC","TM06","AFC","inter",true]]},{"w":14,"ty":"max","g":[["Saints of Anarchy","NFC","Apukalypse Now","NFC","intern",false],["Tackleberry Finn","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","Run CMC","AFC","intern",false],["TM06","AFC","Queen of Chaos","AFC","intern",false],["Buhaaner","NFC","Sherlock Mahomes","AFC","inter",true]]},{"w":15,"ty":"max","g":[["Saints of Anarchy","NFC","Hopp Schwiiz","NFC","intern",false],["Buhaaner","NFC","Tackleberry Finn","NFC","intern",false],["Zurich City Ravens","AFC","Sherlock Mahomes","AFC","intern",false],["TM06","AFC","Run CMC","AFC","intern",false],["Apukalypse Now","NFC","Queen of Chaos","AFC","inter",true]]}];
  /* Strength of Schedule: durchschnittliche Stärke (starterTotal) aller Gegner der Liga-Phase, als { Teamname: Wert } */
  function scheduleStrength(teams){
    var total = {}, sum = {}, games = {}, out = {};
    teams.forEach(function(t){ total[t.name] = t.starterTotal; });
    function meet(a, b){ sum[a] = (sum[a] || 0) + (total[b] || 0); games[a] = (games[a] || 0) + 1; }
    SCHEDULE.forEach(function(wk){ wk.g.forEach(function(g){ meet(g[0], g[2]); meet(g[2], g[0]); }); });
    teams.forEach(function(t){ out[t.name] = games[t.name] ? sum[t.name] / games[t.name] : 0; });
    return out;
  }
  /* Spiel aus scoreboard.json oder game-recaps.json so gedreht, dass home links und away rechts steht wie im Spielplan.
     Playoff-Spiele stehen nicht im festen Spielplan und behalten die Reihenfolge von ESPN. */
  function planGame(week, g){
    var turned = SCHEDULE.some(function(wk){
      return wk.w === Number(week) && wk.g.some(function(p){ return p[0] === g.awayName && p[2] === g.homeName; });
    });
    if(!turned) return g;
    var out = {};
    Object.keys(g).forEach(function(k){
      out[k.replace(/^(home|away)(?=[A-Z])/, function(s){ return s === 'home' ? 'away' : 'home'; })] = g[k];
    });
    if(g.winner === 'HOME' || g.winner === 'AWAY') out.winner = g.winner === 'HOME' ? 'AWAY' : 'HOME';
    return out;
  }
  /* Termine für den Countdown auf der Startseite, mit Zeitzone. Jede Saison ersetzen.
     finalKickoff: erstes NFL-Spiel der Woche 17. offseasonFrom: ab dann zeigt die Startseite die Zwischensaison, eine Woche nach dem Sync mit
     dem Finalresultat (nie vor dem Resultat). draft: null, solange der Termin nicht feststeht. */
  var SEASON_EVENTS = {
    finalKickoff: '2026-12-31T20:15:00-05:00',
    offseasonFrom: '2027-01-12T00:00:00+01:00',
    draftYear: 2027,
    draft: null
  };
  /* Ab diesem Tag (Mittwoch) gilt die Woche als aktuell, und ihre Vorschau wird sichtbar. */
  function weekRevealDate(w){
    var range = WEEK_DATES[w];
    if(!range) return null;
    var startPart = range.split('–')[0];
    var dm = startPart.split('.').filter(Boolean);
    var yearMatch = range.match(/(\d{4})$/);
    var year = dm[2] ? parseInt(dm[2], 10) : yearMatch ? parseInt(yearMatch[1], 10) : new Date().getFullYear();
    var startDate = new Date(year, parseInt(dm[1], 10) - 1, parseInt(dm[0], 10));
    var revealDate = new Date(startDate);
    revealDate.setDate(revealDate.getDate() - 1);
    revealDate.setHours(0, 0, 0, 0);
    return revealDate;
  }

  /* ---- Duell der Woche (Startseite + Mein Team) ----
     Sucht das nächste offene Spiel des Teams: erst im Scoreboard (Liga-Phase, später auch die von
     ESPN angelegten Playoff-Wochen), sonst im Bracket. Live-Zwischenstand aus live-snapshots.json,
     solange die Woche läuft. Ohne offenes Spiel: das letzte Ergebnis. */
  function getJsonSafe(url){
    return fetch(url, { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function escHtml(str){
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* Live-Zwischenstand eines Spiels aus live-snapshots.json, null solange noch nichts gezählt wurde. */
  function liveScore(live, week, g){
    if(!live || live.week !== week || !live.snapshots || !live.snapshots.length) return null;
    var snap = live.snapshots[live.snapshots.length - 1];
    var s = (snap.games || []).filter(function(x){ return x.homeId === g.homeId && x.awayId === g.awayId; })[0];
    return s && (s.homeScore || 0) + (s.awayScore || 0) > 0 ? { home: s.homeScore, away: s.awayScore, at: snap.at } : null;
  }
  /* Alle Duelle zweier Teams in dieser Saison, neuestes zuerst: [{ week, label, my, them, state }],
     state wie bei loadMatchup ('open', 'live', 'final'). null, wenn der Spielplan nicht lädt. */
  function loadRivalry(team, rival){
    return Promise.all([
      getJsonSafe('data/scoreboard.json'), getJsonSafe('data/live-snapshots.json'), getJsonSafe('data/playoff-bracket.json')
    ]).then(function(res){
      if(!res[0] || !res[0].data) return null;
      var live = res[1], bracket = res[2] || {};
      var playoffGames = [bracket.champBracket || {}, bracket.consBracket || {}].reduce(function(all, b){
        return all.concat(Object.keys(b).map(function(k){ return b[k]; }));
      }, []);
      function label(week){
        var pg = playoffGames.filter(function(p){
          return p.week === week && p.teamA && p.teamB && [p.teamA.name, p.teamB.name].indexOf(team) >= 0 && [p.teamA.name, p.teamB.name].indexOf(rival) >= 0;
        })[0];
        return pg ? pg.label : '';
      }
      var duels = [];
      res[0].data.forEach(function(wk){
        (wk.games || []).forEach(function(g){
          var home = g.homeName === team;
          if(!(home && g.awayName === rival) && !(g.awayName === team && g.homeName === rival)) return;
          var state = g.winner === 'UNDECIDED' ? 'open' : 'final', h = g.homeScore, a = g.awayScore;
          var ls = state === 'open' ? liveScore(live, wk.week, g) : null;
          if(ls){ state = 'live'; h = ls.home; a = ls.away; }
          duels.push({ week: wk.week, label: label(wk.week), my: home ? h : a, them: home ? a : h, state: state });
        });
      });
      return duels.sort(function(a, b){ return b.week - a.week; });
    });
  }
  /* Vorschau pro Duell ({ Team-ID: Text }) aus matchup-previews.json, wie die Wochen-Vorschau erst ab Mittwoch. */
  function matchupPreviews(file, week){
    var wk = file && file.data && file.data[week], from = weekRevealDate(week);
    return wk && wk.teams && !(from && new Date() < from) ? wk.teams : null;
  }
  function loadMatchup(team){
    if(!team) return Promise.resolve(null);
    return Promise.all([
      getJsonSafe('data/scoreboard.json'), getJsonSafe('data/live-snapshots.json'), getJsonSafe('data/playoff-bracket.json'), getJsonSafe('data/matchup-previews.json')
    ]).then(function(res){
      var weeks = ((res[0] && res[0].data) || []).slice().sort(function(a, b){ return a.week - b.week; });
      var live = res[1], bracket = res[2];
      function involves(g){ return g.homeName === team || g.awayName === team; }
      var found = null, last = null;
      weeks.forEach(function(wk){
        (wk.games || []).forEach(function(g){
          if(!involves(g)) return;
          if(g.winner === 'UNDECIDED'){ if(!found) found = { week: wk.week, g: g }; }
          else last = { week: wk.week, g: g };
        });
      });
      var m = null;
      if(found){
        var g = found.g, home = g.homeName === team;
        m = { week: found.week, teamId: home ? g.homeId : g.awayId, opp: home ? g.awayName : g.homeName, my: home ? g.homeScore : g.awayScore, them: home ? g.awayScore : g.homeScore, state: 'open' };
        var ls = liveScore(live, found.week, g);
        if(ls){ m.my = home ? ls.home : ls.away; m.them = home ? ls.away : ls.home; m.state = 'live'; m.at = ls.at; }
      }
      /* Playoff-Spiel aus dem Bracket, falls ESPN die Woche noch nicht im Scoreboard führt */
      if(!m && bracket){
        var games = [];
        var cb = bracket.champBracket || {}, cons = bracket.consBracket || {};
        ['semiA', 'semiB', 'final', 'thirdPlace'].forEach(function(k){ if(cb[k]) games.push(cb[k]); });
        Object.keys(cons).forEach(function(k){ games.push(cons[k]); });
        games.forEach(function(pg){
          if(m || pg.winner || !pg.teamA || !pg.teamB) return;
          if(pg.teamA.name !== team && pg.teamB.name !== team) return;
          var isA = pg.teamA.name === team;
          var w = Array.isArray(pg.week) ? pg.week[0] : pg.week;
          m = { week: w, teamId: isA ? pg.teamA.id : pg.teamB.id, opp: isA ? pg.teamB.name : pg.teamA.name, my: isA ? pg.scoreA : pg.scoreB, them: isA ? pg.scoreB : pg.scoreA, state: 'open', label: pg.label };
        });
      }
      if(!m && last){
        var lg = last.g, lh = lg.homeName === team;
        m = { week: last.week, opp: lh ? lg.awayName : lg.homeName, my: lh ? lg.homeScore : lg.awayScore, them: lh ? lg.awayScore : lg.homeScore, state: 'final' };
      }
      if(!m) return null;
      m.team = team;
      m.preview = m.state === 'final' ? '' : (matchupPreviews(res[3], m.week) || {})[m.teamId] || '';
      if(!m.label && bracket && m.week >= 16){
        var all = [];
        var cb2 = bracket.champBracket || {}, cons2 = bracket.consBracket || {};
        Object.keys(cb2).forEach(function(k){ all.push(cb2[k]); });
        Object.keys(cons2).forEach(function(k){ all.push(cons2[k]); });
        all.forEach(function(pg){
          if(pg.teamA && pg.teamB && [pg.teamA.name, pg.teamB.name].indexOf(team) >= 0 && [pg.teamA.name, pg.teamB.name].indexOf(m.opp) >= 0) m.label = pg.label;
        });
      }
      /* Bisherige Duelle dieser Saison, ohne das angezeigte */
      m.duels = [];
      weeks.forEach(function(wk){
        (wk.games || []).forEach(function(g){
          if(wk.week === m.week || g.winner === 'UNDECIDED' || !involves(g) || (g.homeName !== m.opp && g.awayName !== m.opp)) return;
          var home = g.homeName === team;
          m.duels.push({ week: wk.week, my: home ? g.homeScore : g.awayScore, them: home ? g.awayScore : g.homeScore });
        });
      });
      return m;
    });
  }
  function fmtScore(n){ return (n == null ? 0 : n).toFixed(1); }
  function duelsText(m){
    if(!m.duels.length) return 'Erstes Duell gegen ' + m.opp + ' in dieser Saison.';
    var wins = m.duels.filter(function(d){ return d.my > d.them; }).length;
    var losses = m.duels.filter(function(d){ return d.my < d.them; }).length;
    var d = m.duels[m.duels.length - 1];
    var end = d.my > d.them ? 'gewonnen' : (d.my < d.them ? 'verloren' : 'geteilt');
    return 'Diese Saison ' + wins + ' : ' + losses + ' gegen ' + m.opp + '. ' + (m.duels.length > 1 ? 'Zuletzt in' : 'In') +
      ' Woche ' + d.week + ' mit ' + fmtScore(d.my) + ' zu ' + fmtScore(d.them) + ' ' + end + '.';
  }
  function matchupHtml(m){
    if(!m) return '';
    var title = (m.label ? m.label + ' · ' : '') + 'Woche ' + m.week;
    var stateLabel = m.state === 'live' ? '<span class="mu-live">● Live</span>' : (m.state === 'final' ? 'Endstand' : 'Noch nicht gestartet');
    var showScore = m.state !== 'open';
    var lead = showScore && m.my !== m.them ? (m.my > m.them ? 'is-ahead' : 'is-behind') : '';
    return '<a class="mu-card ' + lead + '" href="schedule.html#week-' + m.week + '">' +
      '<div class="mu-top"><span class="mu-kicker">🏈 ' + escHtml(title) + '</span><span class="mu-state">' + stateLabel + '</span></div>' +
      '<div class="mu-row"><span class="mu-name is-mine">' + escHtml(m.team) + '</span><span class="mu-score">' + (showScore ? fmtScore(m.my) : '–') + '</span></div>' +
      '<div class="mu-row"><span class="mu-name">' + escHtml(m.opp) + '</span><span class="mu-score">' + (showScore ? fmtScore(m.them) : '–') + '</span></div>' +
      (m.preview ? '<p class="mu-preview">' + escHtml(m.preview) + '</p>' : '') +
      (m.state !== 'final' ? '<div class="mu-duels">⚔️ ' + escHtml(duelsText(m)) + '</div>' : '') +
      '<div class="btn mu-link">Zum Spielplan</div>' +
    '</a>';
  }

  /* ESPN-Stat-IDs für die kona_player_info-Projektion (statSourceId=1, statSplitTypeId=0, Saison 2026 = id "102026").
     Nur die Kern-Kategorien, die aus Saison-Totalen ableitbar sind – siehe Hinweis in projectedPoints(). */
  var STAT = {
    passAtt: 0, passCmp: 1, passYds: 3, passTD: 4, passInt: 20,
    rushAtt: 23, rushYds: 24, rushTD: 25,
    rec: 53, recLegacy: 41, recYds: 42, recTD: 43,
    fumLost: 72,
    /* Kicker: je Distanz-Bucket (made, attempted, missed) – ESPN kennt nur 3 Buckets
       (50+, 40-49, 0-39), unsere Liga trennt 50-59/60+ zusätzlich (siehe Hinweis unten). */
    fgMade50Plus: 74, fgMade40to49: 77, fgMade0to39: 80,
    fgMissedTotal: 85, patMade: 86, patMissed: 88,
    /* Team Defense: Saison-Totale, keine Wochenwerte */
    ptsAllowed: 120, yardsAllowed: 127, sacks: 99, gamesPlayed: 210
  };

  function ptsAllowedBonus(pa){
    if(pa === 0) return 10;
    if(pa <= 6) return 7;
    if(pa <= 13) return 4;
    if(pa <= 17) return 1;
    if(pa <= 27) return 0;
    if(pa <= 34) return -4;
    if(pa <= 45) return -7;
    return -10;
  }

  function yardsAllowedBonus(ya){
    if(ya < 100) return 5;
    if(ya <= 199) return 3;
    if(ya <= 349) return 0;
    if(ya <= 399) return -0.5;
    if(ya <= 449) return -1;
    if(ya <= 499) return -3;
    if(ya <= 549) return -5;
    return -8;
  }

  /* Näherung des individuellen Liga-Scorings auf Basis von Saison-Projektionswerten.
     Bewusst NICHT enthalten (weil aus Saison-Totalen nicht ableitbar, siehe Scoring-Kapitel):
     - QB/RB/WR/TE: 50+/40+-Yard-TD-Boni, Game-Yardage-Boni (300+/400+ Pass, 100+/200+ Rush/Rec),
       Sacked (-1), 2pt-Conversions, Rushing-First-Down-Bonus (QB) – das sind Wochenwerte/
       Play-by-Play-Boni, die eine Saison-Projektion nicht einzeln ausweist.
     - K: 50-59 und 60+ werden beide als "50+" mit +5 genähert (ESPN liefert keinen 60+-Split).
     - DST: nur Punkte-/Yards-erlaubt-Tiers (auf Basis des Saison-Schnitts, nicht wochenweise
       – glättet Ausreisserwochen weg) plus Sacks. INTs, Fumble-Recoveries, Defensive-/Return-TDs
       fehlen, da sich die genauen Stat-IDs dafür nicht zuverlässig verifizieren liessen.
     Ergebnis ist daher überall eine Annäherung, keine exakte Reproduktion des Punkterechners. */
  function projectedPoints(pos, stats){
    if(!stats) return null;
    var s = function(id){ return stats[String(id)] || 0; };
    var pts = 0;
    if(pos === 'QB'){
      pts += s(STAT.passYds) / 25;
      pts += s(STAT.passCmp) * 0.5;
      pts += s(STAT.passTD) * 6;
      pts += s(STAT.passInt) * -2;
      pts += s(STAT.rushYds) * 0.15; /* QB: 1.5 Punkte pro 10 Yards */
      pts += s(STAT.rushTD) * 6;
      pts += s(STAT.fumLost) * -2;
    } else if(pos === 'RB' || pos === 'WR' || pos === 'TE'){
      pts += s(STAT.rushYds) / 10;
      pts += s(STAT.rushTD) * 6;
      pts += s(STAT.recYds) / 10;
      pts += s(STAT.rec) || s(STAT.recLegacy); /* Receptions stehen unter 53, die alte Nummer 41 fehlt in den Projektionen */
      pts += s(STAT.recTD) * 6;
      pts += s(STAT.fumLost) * -2;
    } else if(pos === 'K'){
      pts += s(STAT.fgMade0to39) * 3;
      pts += s(STAT.fgMade40to49) * 4;
      pts += s(STAT.fgMade50Plus) * 5;
      pts += s(STAT.fgMissedTotal) * -0.5;
      pts += s(STAT.patMade) * 1;
      pts += s(STAT.patMissed) * -1;
    } else if(pos === 'DST'){
      var games = s(STAT.gamesPlayed) || 17;
      var avgPA = s(STAT.ptsAllowed) / games;
      var avgYA = s(STAT.yardsAllowed) / games;
      pts += (ptsAllowedBonus(avgPA) + yardsAllowedBonus(avgYA)) * games;
      pts += s(STAT.sacks) * 1;
    } else {
      return null;
    }
    return pts;
  }

  function findSeasonProjection(playerStats){
    if(!playerStats) return null;
    var entry = playerStats.filter(function(s){
      return s.statSourceId === 1 && s.statSplitTypeId === 0;
    }).sort(function(a, b){ return (b.seasonId || 0) - (a.seasonId || 0); })[0];
    return entry ? entry.stats : null;
  }

  /* Animiert das Auf-/Zuklappen von <details class="js-animatable"> sanft über die Höhe (native
     <details> springen sonst hart auf/zu) - per Web Animations API, Technik nach web.dev "Building
     an expand and collapse component". Braucht ein direktes .details-content-Kind für die Ziel-Höhe.
     Bei reduced-motion oder fehlender Animate-Unterstützung bleibt es beim normalen Sofort-Verhalten.
     root (optional): nur <details> innerhalb dieses Elements verdrahten (z.B. nach dynamischem
     Neu-Rendern eines Teilbereichs) - ohne Argument wird das ganze Dokument durchsucht. Bereits
     verdrahtete <details> werden übersprungen (data-anim-ready), also beliebig oft aufrufbar. */
  /* Öffnet das per URL-Hash (#id) adressierte Element samt umschliessender <details> und scrollt
     hin – für Deep-Links von der Startseite (Schlagzeilen) auf Spielplan, Tabelle und Draft. */
  var hashScrolled = false;
  function openHashTarget(){
    var id = (global.location.hash || '').slice(1);
    if(!id) return;
    var el = document.getElementById(decodeURIComponent(id));
    if(!el) return;
    for(var node = el; node; node = node.parentElement){
      if(node.tagName === 'DETAILS') node.open = true;
    }
    if(hashScrolled) return;
    hashScrolled = true;
    function anchorOf(node){ return (node.parentElement && node.parentElement.closest('[data-hash-anchor]')) || node; }
    anchorOf(el).classList.add('hash-target');
    /* Mehrfach nachjustieren: andere Sektionen (Standings, Bracket) laden asynchron nach und
       verschieben das Ziel nach unten. Sobald der Nutzer selbst scrollt, wird nicht mehr eingegriffen. */
    var userMoved = false;
    function stop(){ userMoved = true; }
    ['wheel', 'touchstart', 'keydown'].forEach(function(ev){ global.addEventListener(ev, stop, { once: true, passive: true }); });
    [80, 700, 1600, 3000].forEach(function(ms){
      setTimeout(function(){
        var target = anchorOf(document.getElementById(decodeURIComponent(id)) || el);
        target.classList.add('hash-target');
        if(!userMoved) target.scrollIntoView({ behavior: ms === 80 ? 'smooth' : 'auto', block: 'start' });
      }, ms);
    });
  }

  function initAnimatableDetails(root){
    if(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (root || document).querySelectorAll('details.js-animatable').forEach(function(el){
      if(el.dataset.animReady || typeof el.animate !== 'function') return;
      el.dataset.animReady = '1';
      var summary = el.querySelector('summary');
      var content = el.querySelector(':scope > .details-content');
      if(!summary || !content) return;
      var anim = null, isClosing = false, isExpanding = false;

      function onFinish(isOpen){
        el.open = isOpen;
        anim = null;
        isClosing = false;
        isExpanding = false;
        el.style.height = '';
        el.style.overflow = '';
      }
      function expand(){
        isExpanding = true;
        var startHeight = el.offsetHeight + 'px';
        var endHeight = (summary.offsetHeight + content.offsetHeight) + 'px';
        if(anim) anim.cancel();
        anim = el.animate({ height: [startHeight, endHeight] }, { duration: 200, easing: 'ease-out' });
        anim.onfinish = function(){ onFinish(true); };
        anim.oncancel = function(){ isExpanding = false; };
      }
      function open(){
        el.style.height = el.offsetHeight + 'px';
        el.open = true;
        global.requestAnimationFrame(expand);
      }
      function shrink(){
        isClosing = true;
        var startHeight = el.offsetHeight + 'px';
        var endHeight = summary.offsetHeight + 'px';
        if(anim) anim.cancel();
        anim = el.animate({ height: [startHeight, endHeight] }, { duration: 200, easing: 'ease-out' });
        anim.onfinish = function(){ onFinish(false); };
        anim.oncancel = function(){ isClosing = false; };
      }

      summary.addEventListener('click', function(e){
        e.preventDefault();
        el.style.overflow = 'hidden';
        if(isClosing || !el.open) open();
        else if(isExpanding || el.open) shrink();
      });
    });
  }

  global.DraftRoomShared = {
    ADP_URL: ADP_URL,
    SLOT_IDS: SLOT_IDS,
    TEAM_ABBR: TEAM_ABBR,
    TEAM_NAMES: TEAM_NAMES,
    STAT: STAT,
    projectedPoints: projectedPoints,
    findSeasonProjection: findSeasonProjection,
    logoUrl: logoUrl,
    syncHeaderLogo: syncHeaderLogo,
    initThemePicker: initThemePicker,
    initSyncBar: initSyncBar,
    initSettings: initSettings,
    renderHeaderProfile: renderHeaderProfile,
    START_PAGES: START_PAGES,
    getStartPage: getStartPage,
    setStartPage: setStartPage,
    getHomeList: getHomeList,
    setHomeList: setHomeList,
    iconHtml: icon,
    getRival: getRival,
    setRival: setRival,
    loadRivalry: loadRivalry,
    initHeaderNav: initHeaderNav,
    getMyTeam: getMyTeam,
    WEEK_DATES: WEEK_DATES, weekDates: weekDates, standText: standText,
    SCHEDULE: SCHEDULE,
    scheduleStrength: scheduleStrength,
    planGame: planGame,
    SEASON_EVENTS: SEASON_EVENTS,
    shareButtonHtml: shareButtonHtml,
    isInstalled: isInstalled,
    deviceKind: deviceKind,
    stepsHtml: stepsHtml,
    osGuideHtml: osGuideHtml,
    installGuideHtml: installGuideHtml,
    teamUrl: teamUrl,
    teamLinkHtml: teamLinkHtml,
    teamLogoHtml: teamLogoHtml,
    teamLogoUrl: teamLogoUrl, seasonCardsHtml: seasonCardsHtml,
    articleHtml: articleHtml,
    loadWinterSeries: loadWinterSeries,
    plainRefs: plainRefs,
    recapHtml: recapHtml,
    weekRevealDate: weekRevealDate,
    loadMatchup: loadMatchup,
    matchupPreviews: matchupPreviews,
    matchupHtml: matchupHtml,
    initAnimatableDetails: initAnimatableDetails,
    openHashTarget: openHashTarget
  };
})(window);
