/* Fantasy Playbook – gemeinsame Konstanten/Helfer für alle Seiten (index.html, draft-board.html, schedule.html).
   Cache-Busting: wird überall als "shared.js?v=DATUM" eingebunden - bei Änderungen hier das v= in
   ALLEN Seiten hochzählen, siehe Hinweis in theme.css. */
(function(global){
  if('serviceWorker' in navigator){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }

  var ADP_URL = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/2026/segments/0/leaguedefaults/3?view=kona_player_info';
  var SLOT_IDS = { QB: 0, RB: 2, WR: 4, TE: 6, K: 17, DST: 16 };
  /* Einzige Quelle für die 10 Liga-Teamnamen (Sync-Team-Auswahl im Header) – bewusst hier zentral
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

  /* Verdrahtet das Team-Auswahlfeld (<select>, id="syncTeamSelect") im Header mit DraftRoomSync
     (sync.js): lädt beim Auswählen des Teams den gespeicherten Stand, liefert eine push()-Funktion
     für spätere Änderungen zurück. config: { nameInput, statusEl, onPull } – nameInput ist Pflicht
     (wird automatisch mit TEAM_NAMES befüllt, falls noch leer), onPull(row) wird nach jedem
     erfolgreichen Laden mit den Server-Daten aufgerufen. Gibt null zurück, wenn Sync nicht
     konfiguriert ist (sync.js ohne Zugangsdaten) oder kein nameInput übergeben wurde. */
  function initSyncBar(config){
    var sync = global.DraftRoomSync;
    var nameInput = config.nameInput;
    var statusEl = config.statusEl;
    if(!nameInput) return null;

    if(nameInput.tagName === 'SELECT' && !nameInput.options.length){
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

    nameInput.value = getMyTeam();

    /* Ohne Cloud-Sync bleibt die Teamwahl trotzdem nutzbar (nur lokal auf diesem Gerät). */
    if(!sync || !sync.isConfigured()){
      nameInput.addEventListener('change', function(){ if(sync && sync.setName) sync.setName(nameInput.value); });
      return null;
    }

    function doPull(){
      if(!sync.getName()){ setStatus(''); return; }
      setStatus('Lade…');
      sync.pull().then(function(row){
        setStatus(row ? 'Synchronisiert' : 'Neu – noch keine Daten gespeichert');
        if(row && config.onPull) config.onPull(row);
      }).catch(function(){ setStatus('Sync-Fehler'); });
    }

    nameInput.addEventListener('change', function(){
      sync.setName(nameInput.value);
      doPull();
    });

    doPull();

    return {
      push: function(fields){
        if(!sync.getName()) return;
        setStatus('Speichere…');
        sync.push(fields).then(function(){ setStatus('Synchronisiert'); }).catch(function(){ setStatus('Sync-Fehler'); });
      }
    };
  }

  /* ---- Einheitliche App-Navigation (Tab-Leiste unten + "Mehr"-Blatt) ----
     Wird auf jeder Seite über initHeaderNav() eingehängt, damit Reihenfolge und Beschriftung überall
     gleich sind und die aktive Seite markiert ist. Das "Mehr"-Blatt enthält die seltener gebrauchten
     Seiten und – auf Seiten ohne eigene Design-Auswahl – den Design-Picker (gleiche IDs wie früher
     auf den Unterseiten: themeSelect/themePreviewBall/themePreviewLogo, damit der Seiten-Code
     unverändert weiterläuft). */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    team: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
  };
  function icon(name){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }
  var TABS = [
    { id: 'start', href: 'start.html', label: 'Start', icon: 'home' },
    { id: 'team', href: 'my-team.html', label: 'Mein Team', icon: 'team' },
    { id: 'schedule', href: 'schedule.html', label: 'Spielplan', icon: 'cal' },
    { id: 'transfers', href: 'power-rankings.html?view=transfers', label: 'Transfers', icon: 'swap' }
  ];
  var MORE_LINKS = [
    { id: 'rankings', href: 'power-rankings.html', label: 'Power Rankings', desc: 'Ranking, Verlauf und Strength of Schedule' },
    { id: 'hof', href: 'hall-of-fame.html', label: 'Hall of Fame', desc: 'Meister, Rekorde, Rivalitäten' },
    { id: 'guide', href: 'index.html#basics', label: 'Regeln & Guide', desc: 'Regeln, Scoring, Punkterechner, Tipps' },
    { id: 'draft', href: 'draft-board.html', label: 'Draft Board', desc: 'Erst zum nächsten Draft wieder wichtig' }
  ];
  function currentPageId(){
    var file = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if(file === 'start.html') return 'start';
    if(file === 'my-team.html') return 'team';
    if(file === 'schedule.html') return 'schedule';
    if(file === 'power-rankings.html') return isTransfersView() ? 'transfers' : 'rankings';
    if(file === 'hall-of-fame.html') return 'hof';
    if(file === 'draft-board.html') return 'draft';
    if(file === 'index.html') return 'guide';
    return '';
  }
  /* Transfermarkt und Power Rankings teilen sich power-rankings.html; ?view=transfers oder ein
     Deep-Link auf eine Transfer-Kolumne (#tx-...) schaltet auf die Transfer-Ansicht. */
  function isTransfersView(){
    return /[?&]view=transfers\b/.test(global.location.search) || /^#tx-/.test(global.location.hash);
  }
  var BALL_SVG = '<svg class="theme-preview-ball" id="themePreviewBall" viewBox="0 0 24 34" width="20" height="28" aria-hidden="true"><ellipse cx="12" cy="17" rx="8.5" ry="16" fill="#7A4A2B" stroke="#4E2E19" stroke-width="1"/><line x1="12" y1="7" x2="12" y2="27" stroke="#F3EFE4" stroke-width="1.6" stroke-linecap="round"/><line x1="9" y1="12" x2="15" y2="12" stroke="#F3EFE4" stroke-width="1.6" stroke-linecap="round"/><line x1="9" y1="17" x2="15" y2="17" stroke="#F3EFE4" stroke-width="1.6" stroke-linecap="round"/><line x1="9" y1="22" x2="15" y2="22" stroke="#F3EFE4" stroke-width="1.6" stroke-linecap="round"/></svg>';

  /* Navigationsvariante: 'board' = Anzeigetafel im Header mit Ticker-Reitern, 'play' = schwebender
     Spielzug-Button, 'tabs' = feste Tab-Leiste unten. DEFAULT_NAV_STYLE ist der Standard; zum
     Vergleichen lässt sich per ?nav=board|play|tabs umschalten (wird auf dem Gerät gemerkt). */
  var DEFAULT_NAV_STYLE = 'board';
  var NAV_STYLES = ['board', 'play', 'tabs'];
  var NAV_STYLE = DEFAULT_NAV_STYLE;
  try {
    var navParam = (global.location.search.match(/[?&]nav=(\w+)/) || [])[1];
    if(navParam && NAV_STYLES.indexOf(navParam) >= 0) localStorage.setItem('draftroom-nav-style', navParam);
    var savedNav = localStorage.getItem('draftroom-nav-style');
    if(savedNav && NAV_STYLES.indexOf(savedNav) >= 0) NAV_STYLE = savedNav;
  } catch(e){}

  var appNavReady = false;
  function initHeaderNav(){
    if(appNavReady || !document.body) return;
    appNavReady = true;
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

    var hasThemePicker = !!document.getElementById('themeSelect');
    var sheet = document.createElement('div');
    sheet.className = 'app-sheet';
    sheet.id = 'appSheet';
    sheet.hidden = true;
    sheet.innerHTML = '<div class="app-sheet-backdrop" data-close></div>' +
      '<div class="app-sheet-panel" role="dialog" aria-label="Weitere Seiten">' +
        '<div class="app-sheet-grip" aria-hidden="true"></div>' +
        MORE_LINKS.map(function(l){
          return '<a class="app-sheet-link' + (l.id === cur ? ' is-active' : '') + '" href="' + l.href + '"><span class="app-sheet-title">' + l.label + '</span><span class="app-sheet-desc">' + l.desc + '</span></a>';
        }).join('') +
        (hasThemePicker ? '' :
          '<div class="app-sheet-label">Design</div>' +
          '<div class="theme-picker app-sheet-theme" role="group" aria-label="Team-Design wählen"><div class="theme-select-wrap">' + BALL_SVG +
            '<img class="theme-preview-logo is-hidden" id="themePreviewLogo" src="" alt="">' +
            '<select class="theme-select" id="themeSelect" aria-label="Team-Design auswählen"></select>' +
          '</div></div>') +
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
     Hauptseiten als grosse Routen, seltenere Seiten kleiner darunter, oben das Design (falls die
     Seite keine eigene Auswahl hat). Gleiche IDs wie bei der Tab-Variante (themeSelect usw.). */
  var BALL_FAB = '<svg class="play-fab-ball" viewBox="0 0 34 20" aria-hidden="true"><ellipse cx="17" cy="10" rx="15.5" ry="8.5" fill="#7A4A2B" stroke="#4E2E19" stroke-width="1"/><path d="M4.5 6.2c1.6.5 1.6 7.1 0 7.6M29.5 6.2c-1.6.5-1.6 7.1 0 7.6" stroke="#F3EFE4" stroke-width="1.2" fill="none" stroke-linecap="round"/><line x1="10" y1="10" x2="24" y2="10" stroke="#F3EFE4" stroke-width="1.5" stroke-linecap="round"/><line x1="13" y1="7.6" x2="13" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/><line x1="17" y1="7.6" x2="17" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/><line x1="21" y1="7.6" x2="21" y2="12.4" stroke="#F3EFE4" stroke-width="1.3" stroke-linecap="round"/></svg>';
  function initPlayNav(){
    var cur = currentPageId();
    var hasThemePicker = !!document.getElementById('themeSelect');
    var main = TABS.concat([{ id: 'rankings', href: 'power-rankings.html', label: 'Power Rankings', icon: 'more' }]);
    var minor = MORE_LINKS.filter(function(l){ return l.id !== 'rankings'; });
    var marks = ['X', 'O', 'X', 'O', 'X'];

    var wrap = document.createElement('div');
    wrap.className = 'play-nav';
    wrap.innerHTML =
      '<div class="play-backdrop" data-close hidden></div>' +
      '<nav class="play-menu" id="playMenu" aria-label="Hauptnavigation" hidden>' +
        (hasThemePicker ? '' :
          '<div class="play-theme theme-picker" role="group" aria-label="Team-Design wählen"><div class="theme-select-wrap">' + BALL_SVG +
            '<img class="theme-preview-logo is-hidden" id="themePreviewLogo" src="" alt="">' +
            '<select class="theme-select" id="themeSelect" aria-label="Team-Design auswählen"></select>' +
          '</div></div>') +
        '<div class="play-minor">' + minor.map(function(l){
          return '<a class="play-chip' + (l.id === cur ? ' is-active' : '') + '" href="' + l.href + '">' + l.label + '</a>';
        }).join('') + '</div>' +
        '<ol class="play-routes">' + main.slice().reverse().map(function(t, i){
          var mark = marks[i % marks.length];
          var active = t.id === cur;
          return '<li style="--i:' + (main.length - 1 - i) + '"><a class="play-route' + (active ? ' is-active' : '') + '" href="' + t.href + '"' + (active ? ' aria-current="page"' : '') + '>' +
            '<span class="play-label">' + t.label + '</span><span class="play-mark" aria-hidden="true">' + mark + '</span></a></li>';
        }).join('') + '</ol>' +
      '</nav>' +
      '<button type="button" class="play-fab" id="playFab" aria-controls="playMenu" aria-expanded="false" aria-label="Navigation öffnen">' + BALL_FAB + '</button>';
    document.body.appendChild(wrap);
    document.body.classList.add('has-play-nav');

    var fab = document.getElementById('playFab');
    var menu = document.getElementById('playMenu');
    var backdrop = wrap.querySelector('.play-backdrop');
    function setOpen(open){
      menu.hidden = !open; backdrop.hidden = !open;
      wrap.classList.toggle('is-open', open);
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      fab.setAttribute('aria-label', open ? 'Navigation schliessen' : 'Navigation öffnen');
    }
    fab.addEventListener('click', function(){ setOpen(menu.hidden); });
    backdrop.addEventListener('click', function(){ setOpen(false); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !menu.hidden){ setOpen(false); fab.focus(); } });
  }

  /* ---- Anzeigetafel: Header wird zur Stadion-Tafel mit dem eigenen Live-Stand, darunter eine
     wischbare Ticker-Reihe mit allen Seiten. ---- */
  function initBoardNav(){
    var header = document.querySelector('header.topbar');
    if(!header) return;
    var cur = currentPageId();
    var hasThemePicker = !!document.getElementById('themeSelect');
    var items = TABS.concat([
      { id: 'rankings', href: 'power-rankings.html', label: 'Rankings' },
      { id: 'hof', href: 'hall-of-fame.html', label: 'Hall of Fame' },
      { id: 'guide', href: 'index.html#basics', label: 'Regeln' },
      { id: 'draft', href: 'draft-board.html', label: 'Draft' }
    ]);
    var board = document.createElement('div');
    board.className = 'sb-wrap';
    board.innerHTML =
      '<a class="sb-board" id="sbBoard" href="schedule.html"><span class="sb-idle">Fantasy Playbook · Saison 2026</span></a>' +
      '<nav class="sb-ticker" aria-label="Hauptnavigation">' + items.map(function(t){
        var active = t.id === cur;
        return '<a class="sb-tab' + (active ? ' is-active' : '') + '" href="' + t.href + '"' + (active ? ' aria-current="page"' : '') + '>' + t.label + '</a>';
      }).join('<span class="sb-sep" aria-hidden="true">•</span>') +
      (hasThemePicker ? '' : '<span class="sb-sep" aria-hidden="true">•</span><button type="button" class="sb-tab sb-design-btn" id="sbDesignBtn" aria-expanded="false">Design</button>') +
      '</nav>' +
      (hasThemePicker ? '' :
        '<div class="sb-design" id="sbDesign" hidden><div class="theme-picker" role="group" aria-label="Team-Design wählen"><div class="theme-select-wrap">' + BALL_SVG +
          '<img class="theme-preview-logo is-hidden" id="themePreviewLogo" src="" alt="">' +
          '<select class="theme-select" id="themeSelect" aria-label="Team-Design auswählen"></select>' +
        '</div></div></div>');
    header.appendChild(board);
    document.body.classList.add('has-board-nav');

    var activeTab = board.querySelector('.sb-tab.is-active');
    if(activeTab){
      var ticker = board.querySelector('.sb-ticker');
      ticker.scrollLeft = Math.max(0, activeTab.offsetLeft - (ticker.clientWidth - activeTab.offsetWidth) / 2);
    }
    var designBtn = document.getElementById('sbDesignBtn');
    if(designBtn) designBtn.addEventListener('click', function(){
      var panel = document.getElementById('sbDesign');
      panel.hidden = !panel.hidden;
      designBtn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
      designBtn.classList.toggle('is-open', !panel.hidden);
    });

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
    var sel = document.getElementById('syncTeamSelect');
    if(sel) sel.addEventListener('change', function(){ setTimeout(renderBoard, 0); });
  }

  /* ---- Eine einzige Teamwahl für alle Seiten ----
     Massgeblich ist der Name aus sync.js (draftroom-my-name), den die Header-Auswahl setzt. Der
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
  function setMyTeam(name){
    var sync = global.DraftRoomSync;
    if(sync && sync.setName) sync.setName(name || '');
    try { localStorage.removeItem(LEGACY_MY_TEAM_KEY); } catch(e){}
    var sel = document.getElementById('syncTeamSelect');
    if(sel && sel.value !== (name || '')){
      sel.value = name || '';
      sel.dispatchEvent(new Event('change'));
    }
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
  function loadMatchup(team){
    if(!team) return Promise.resolve(null);
    return Promise.all([
      getJsonSafe('data/scoreboard.json'), getJsonSafe('data/live-snapshots.json'),
      getJsonSafe('data/week-previews.json'), getJsonSafe('data/playoff-bracket.json')
    ]).then(function(res){
      var weeks = ((res[0] && res[0].data) || []).slice().sort(function(a, b){ return a.week - b.week; });
      var live = res[1], previews = (res[2] && res[2].data) || {}, bracket = res[3];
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
        m = { week: found.week, opp: home ? g.awayName : g.homeName, my: home ? g.homeScore : g.awayScore, them: home ? g.awayScore : g.homeScore, state: 'open' };
        if(live && live.week === found.week && live.snapshots && live.snapshots.length){
          var snap = live.snapshots[live.snapshots.length - 1];
          (snap.games || []).forEach(function(s){
            if(s.homeId === g.homeId && s.awayId === g.awayId){
              m.my = home ? s.homeScore : s.awayScore; m.them = home ? s.awayScore : s.homeScore;
              if((m.my || 0) + (m.them || 0) > 0){ m.state = 'live'; m.at = snap.at; }
            }
          });
        }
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
          m = { week: w, opp: isA ? pg.teamB.name : pg.teamA.name, my: isA ? pg.scoreA : pg.scoreB, them: isA ? pg.scoreB : pg.scoreA, state: 'open', label: pg.label };
        });
      }
      if(!m && last){
        var lg = last.g, lh = lg.homeName === team;
        m = { week: last.week, opp: lh ? lg.awayName : lg.homeName, my: lh ? lg.homeScore : lg.awayScore, them: lh ? lg.awayScore : lg.homeScore, state: 'final' };
      }
      if(!m) return null;
      m.team = team;
      if(!m.label && bracket && m.week >= 16){
        var all = [];
        var cb2 = bracket.champBracket || {}, cons2 = bracket.consBracket || {};
        Object.keys(cb2).forEach(function(k){ all.push(cb2[k]); });
        Object.keys(cons2).forEach(function(k){ all.push(cons2[k]); });
        all.forEach(function(pg){
          if(pg.teamA && pg.teamB && [pg.teamA.name, pg.teamB.name].indexOf(team) >= 0 && [pg.teamA.name, pg.teamB.name].indexOf(m.opp) >= 0) m.label = pg.label;
        });
      }
      var pv = previews[m.week];
      if(pv && pv.headline && m.state !== 'final') m.previewHeadline = pv.headline;
      return m;
    });
  }
  function fmtScore(n){ return (n == null ? 0 : n).toFixed(1); }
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
      (m.previewHeadline ? '<div class="mu-preview">🔮 ' + escHtml(m.previewHeadline) + '</div>' : '') +
      '<div class="mu-link">Zum Spielplan →</div>' +
    '</a>';
  }

  /* ESPN-Stat-IDs für die kona_player_info-Projektion (statSourceId=1, statSplitTypeId=0, Saison 2026 = id "102026").
     Nur die Kern-Kategorien, die aus Saison-Totalen ableitbar sind – siehe Hinweis in projectedPoints(). */
  var STAT = {
    passAtt: 0, passCmp: 1, passYds: 3, passTD: 4, passInt: 20,
    rushAtt: 23, rushYds: 24, rushTD: 25,
    rec: 41, recYds: 42, recTD: 43,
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
      pts += s(STAT.rushYds) / 10;
      pts += s(STAT.rushTD) * 6;
      pts += s(STAT.fumLost) * -2;
    } else if(pos === 'RB' || pos === 'WR' || pos === 'TE'){
      pts += s(STAT.rushYds) / 10;
      pts += s(STAT.rushTD) * 6;
      pts += s(STAT.recYds) / 10;
      pts += s(STAT.rec) * 1;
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
     hin – für Deep-Links von der Startseite (Schlagzeilen) auf Spielplan/Power Rankings. */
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
    initHeaderNav: initHeaderNav,
    isTransfersView: isTransfersView,
    getMyTeam: getMyTeam,
    setMyTeam: setMyTeam,
    loadMatchup: loadMatchup,
    matchupHtml: matchupHtml,
    initAnimatableDetails: initAnimatableDetails,
    openHashTarget: openHashTarget
  };
})(window);
