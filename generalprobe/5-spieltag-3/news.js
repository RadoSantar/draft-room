/* Test Playbook – News-Seite. Zeigt die Artikel aus news-artikel.js unter fester Adresse:
   news.html#2026-w16-spieltag, #2026-w16-spiel-8-9, #2026-w16-transfers,
   #2026-w16-vorschau, #2026-w16-team-der-woche, #2026-w16-titelseite, #2026-winter-26-spiele (Winterserie). Nach dem Finale kommen #2026-saison, #2026-saison-meister und #2026-saison-team-7 dazu. Die Saison steckt in der Adresse, damit alte Links nach dem Jahreswechsel stimmen. */
(function(){
  var source = window.PlaybookArtikel, SEASON = source.SEASON, AFTER = source.AFTER, NAMES = source.NAMES, teamsIn = source.teamsIn, articles = source.articles, byId = source.byId, FIRST_WEEKS = 3;
  var shared = window.DraftRoomShared, root = document.getElementById('news'), bilder = window.PlaybookBilder, lineups = window.PlaybookLineups, paper = window.PlaybookTitelseite;
  if(shared.initHeaderNav) shared.initHeaderNav();
  if(shared.initSettings) shared.initSettings();

  var RUBRIK = { spieltag: 'Spieltag', transfers: 'Transfers', spiel: 'Spielbericht', vorschau: 'Vorschau', saison: 'Saison-Rückblick', elf: 'Team der Woche', winter: 'Winterserie' };
  var TABS = [['', 'Alle'], ['spieltag', 'Spieltag'], ['spiel', 'Spiele'], ['transfers', 'Transfers'], ['vorschau', 'Vorschau'], ['saison', 'Saison'], ['winter', 'Winter']];
  /* Zeitangabe unter dem Titel: Die Winterserie hat einen Monat statt einer Woche. */
  function when(a){ return a.type === 'winter' ? a.label : period(a.week); }
  function period(w){ return w === source.WINTER ? 'Winterserie' : w === AFTER ? 'Saison ' + SEASON : 'Woche ' + w; }
  var state = { rubrik: '', team: '', week: '', weeks: FIRST_WEEKS }, frontScroll = 0;

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sentences(text){ return text.replace(/([.!?…]["“»\]]*)\s+(?=(?:\[\[[^\]|]*\|)?[A-ZÄÖÜ"„«])/g, '$1\u0001').split('\u0001'); }

  function picture(a, alt){
    return '<div class="n-pic">' + bilder.svg(a.pic[0], a.pic[1], alt ? 'Illustration: ' + esc(a.title) : '') + '</div>';
  }

  function meeting(week, x, y){
    return articles.filter(function(a){ return a.type === 'spiel' && a.week === week && a.teams.indexOf(x) >= 0 && a.teams.indexOf(y) >= 0; })[0];
  }

  /* Verweise auf ältere Artikel.
     1. Ausdrücklich: Claude schreibt [[2026-w09-spiel-7-8|der Packung im November]] in den Text.
        Unbekannte Adressen werden zu normalem Text, ein Link führt also nie ins Leere.
     2. Automatisch: «Woche 9» wird zum Link, wenn genau ein Duell der Teams aus dem Satz (im Spielbericht:
        der beiden Gegner) in jener Woche stattfand. So sind auch die bestehenden Texte schon verknüpft. */
  function bodyHtml(a){
    a.links = [];
    var explicit = (a.text.match(/\[\[[^\]|]+(?=\|)/g) || []).map(function(x){ return x.slice(2); }); /* nicht zweimal auf denselben Artikel verlinken */
    function link(target, label){
      if(target !== a && a.links.indexOf(target) < 0) a.links.push(target);
      return '<a href="#' + target.id + '">' + label + '</a>';
    }
    function linked(s){
      var teams = a.type === 'spiel' ? a.teams : a.team ? a.teams.concat(teamsIn(s).filter(function(t){ return t !== a.team; })) : teamsIn(s);
      return s.split(/(\[\[[^\]|]+\|[^\]]+\]\])/).map(function(chunk){
        var m = chunk.match(/^\[\[([^\]|]+)\|([^\]]+)\]\]$/);
        /* Artikel einer früheren Saison sind hier nicht geladen, route() lädt sie beim Antippen */
        if(m) return byId[m[1]] ? link(byId[m[1]], m[2]) : window.PlaybookConfig.years.indexOf(+m[1].slice(0, 4)) > 0 ? '<a href="#' + m[1] + '">' + m[2] + '</a>' : m[2];
        if(a.type === 'transfers') return chunk;
        return chunk.replace(/Woche (\d+)/g, function(all, n){
          var hits = [];
          if(+n < a.week) teams.forEach(function(x, i){ teams.slice(i + 1).forEach(function(y){ var g = meeting(+n, x, y); if(g) hits.push(g); }); });
          return hits.length === 1 && explicit.indexOf(hits[0].id) < 0 ? link(hits[0], all) : all;
        });
      }).join('');
    }
    /* Aufbau (Einstieg, Absätze, Zahl des Spiels) wie im Spielplan aus shared.js, Verweise kommen danach hinein. */
    var html = a.type === 'spiel' ? shared.recapHtml(a, a.hs, a.as, { keepRefs: true }) : shared.articleHtml(a.text, { keepRefs: true });
    return html.replace(/(<p[^>]*>)([\s\S]*?)<\/p>/g, function(all, open, inner){ return open + sentences(inner).map(linked).join(' ') + '</p>'; });
  }

  /* In Listen steht das Resultat des Siegers zuerst, passend zum Titel. */
  function score(a){ return a.hs == null ? '' : Math.max(a.hs, a.as).toFixed(1) + ':' + Math.min(a.hs, a.as).toFixed(1); }
  function detail(a){ return score(a) || a.label || (a.team ? (a.place ? 'Platz ' + a.place + ' · ' : '') + a.team : RUBRIK[a.type]); }
  function row(a){
    return '<article class="n-art n-row"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><h3>' + esc(a.title) + '</h3><span class="n-score">' + detail(a) + (score(a) || a.team ? '' : ' · ' + period(a.week)) + '</span></div></a></article>';
  }
  function card(a, lead){
    return '<article class="n-art ' + (lead ? 'n-lead' : 'n-card') + '"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><span class="n-kick">' + (a.type === 'winter' ? a.label : RUBRIK[a.type]) + '</span><h3>' + esc(a.title) + '</h3><p>' + esc(shared.plainRefs(a.text).replace(/^#{2,4}\s*/gm, '').slice(0, 320)) + '</p></div></a></article>';
  }
  /* Alle Spiele eines Teams mit Link zum Spielbericht. Teams mit von Hand geschriebener Saisonreise (motif)
     bekommen den Hinweis auf die erfundene Fankurve. */
  function pathHtml(a){
    return '<div class="no-share"><h3 class="n-path-title">Alle Stationen</h3><ol class="n-path">' + a.path.map(function(p){
      var g = meeting(p.week, a.team, p.opp), result = p.my.toFixed(1) + ':' + p.them.toFixed(1), word = p.won ? 'Sieg' : p.tie ? 'Remis' : 'Verloren';
      var inner = '<small>Woche ' + p.week + '</small><b>' + word + '</b><span>' + result + '</span>';
      return '<li' + (p.won ? ' class="won"' : '') + '>' + (g ? '<a href="#' + g.id + '" aria-label="Woche ' + p.week + ' gegen ' + esc(p.opp) + ', ' + word + ' ' + result + '">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
    }).join('') + '</ol>' + (a.motif ? '<p class="n-cap">Spiele, Punkte und Transfers stimmen. Die Fankurve und alles, was sie erlebt, ist erfunden.</p>' : '') + '</div>';
  }
  function dates(week){
    var r = shared.WEEK_DATES && shared.WEEK_DATES[week];
    return r ? '<small>' + esc(r.replace(/\.(?=–)|\.(?=\d{4})/g, '.').replace('–', ' – ')) + '</small>' : '';
  }

  function selectHtml(id, label, all, options, value){
    return '<select id="' + id + '" aria-label="' + label + '"><option value="">' + all + '</option>' + options.map(function(o){
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select>';
  }
  function showFront(){
    document.title = 'News – Test Playbook';
    var weeks = articles.map(function(a){ return a.week; }).filter(function(w, i, l){ return l.indexOf(w) === i; }).sort(function(a, b){ return b - a; });
    var hits = articles.filter(function(a){
      return (!state.rubrik || a.type === state.rubrik || (a.type === 'elf' && state.rubrik === 'spieltag')) && (!state.team || a.teams.indexOf(state.team) >= 0) && (!state.week || a.week === +state.week);
    });
    var shownWeeks = weeks.filter(function(w){ return hits.some(function(a){ return a.week === w; }); });
    var html = shownWeeks.slice(0, state.weeks).map(function(w){
      var list = hits.filter(function(a){ return a.week === w; }), played = list.some(function(a){ return a.type === 'spieltag'; });
      /* Ist der Spieltag vorbei, rückt seine Vorschau als kleine Zeile ans Ende. */
      function small(a){ return a.type === 'spiel' || a.older || !!a.team || (a.type === 'vorschau' && played); }
      var games = list.filter(small);
      var big = list.filter(function(a){ return !small(a); }), rest = big.slice(1);
      return '<section class="n-week"><h2 class="week">' + period(w) + dates(w) + (paper.has(w) ? '<a class="n-front-btn" href="#' + paperId(w) + '" aria-label="Titelseite Woche ' + w + '">Titelseite</a>' : '') + '</h2><div class="n-grid n-cards-' + rest.length + '">' + (big[0] ? card(big[0], true) : '') + rest.map(function(a){ return card(a); }).join('') +
        (games.length ? '<div class="n-games">' + games.map(row).join('') + '</div>' : '') + '</div></section>';
    }).join('') || '<p class="n-empty">Dazu gibt es noch keinen Artikel. Wähle ein anderes Team, eine andere Woche oder «Alle».</p>';
    root.innerHTML = '<div class="n-front"><div class="n-head"><h1>News</h1><div class="n-filter">' +
      selectHtml('nTeam', 'Team', 'Alle Teams', Object.keys(NAMES).sort().map(function(n){ return [n, n]; }), state.team) +
      selectHtml('nWeek', 'Woche', 'Alle Wochen', weeks.map(function(w){ return [w, period(w)]; }), state.week) + '</div>' +
      '<div class="n-tabs" role="group" aria-label="Rubrik">' + TABS.filter(function(t){ return (t[0] !== 'saison' && t[0] !== 'winter') || articles.some(function(a){ return a.type === t[0]; }); }).map(function(t){ return '<button type="button" data-rubrik="' + t[0] + '" aria-pressed="' + (t[0] === state.rubrik) + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div id="nList">' + html + '</div>' + (shownWeeks.length > state.weeks ? '<button type="button" class="n-more">Ältere Wochen anzeigen</button>' : '') + '</div>';
  }

  function related(a){
    var out = a.links.slice();
    function push(x){ if(x && x !== a && out.indexOf(x) < 0) out.push(x); }
    if(a.type === 'spiel') articles.forEach(function(x){ if(x.type === 'spiel' && x.week < a.week && x.teams.indexOf(a.home) >= 0 && x.teams.indexOf(a.away) >= 0) push(x); });
    else if(a.team) push(articles.filter(function(x){ return x.type === 'spiel' && x.teams.indexOf(a.team) >= 0; })[0]);
    else {
      if(a.type === 'spieltag') push(byId[SEASON + '-w' + String(a.week).padStart(2, '0') + '-vorschau']);
      push(articles.filter(function(x){ return x.week < a.week && (x.type === a.type || (a.type === 'vorschau' && x.type === 'spieltag')); })[0]);
    }
    return out.slice(0, 4);
  }
  function relRow(a){
    return '<article class="n-art n-row"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><h3>' + esc(a.title) + '</h3><span class="n-score">' + (a.team ? '' : period(a.week) + ' · ') + detail(a) + '</span></div></a></article>';
  }
  function relHtml(title, list){ return list.length ? '<section class="n-rel"><h2 class="week">' + title + '</h2><div class="n-games">' + list.map(relRow).join('') + '</div></section>' : ''; }
  function showArticle(a){
    document.title = a.title + ' – Test Playbook';
    var body = bodyHtml(a), older = related(a);
    var later = a.type === 'spiel' ? articles.filter(function(x){ return x.type === 'spiel' && x.week > a.week && x.teams.indexOf(a.home) >= 0 && x.teams.indexOf(a.away) >= 0; }).reverse() : [];
    var same = articles.filter(function(x){ return x.week === a.week && x !== a && older.indexOf(x) < 0; }).slice(0, a.type === 'saison' ? 11 : 4);
    root.innerHTML = '<article class="n-article"><a class="n-back" href="#">Alle News</a>' + picture(a, true) + '<p class="n-cap">Illustration: Test Playbook</p>' +
      '<span class="n-kick">' + (a.team ? detail(a) : RUBRIK[a.type]) + ' · ' + when(a) + '</span><h1 tabindex="-1">' + esc(a.title) + '</h1>' +
      (a.home && a.hs != null ? '<div class="n-result"><span>' + esc(a.home) + '</span><b' + (a.hs > a.as ? ' class="win"' : '') + '>' + a.hs.toFixed(1) + '</b><i>:</i><b' + (a.as > a.hs ? ' class="win"' : '') + '>' + a.as.toFixed(1) + '</b><span>' + esc(a.away) + '</span></div>' : '') +
      '<div class="n-body details-content">' + body + (a.elf ? lineups.weekTeamHtml(a.elf) : '') + (a.path && a.path.length ? pathHtml(a) : '') + (a.elf ? window.PlaybookShare.buttonHtml('week-team', a.title, 'news.html#' + a.id, 'Teilen') : shared.shareButtonHtml(a.title, 'news.html#' + a.id, (a.team || RUBRIK[a.type]) + ' · ' + when(a))) + '</div>' + relHtml('Rückblende', older) + relHtml('So ging es weiter', later) + relHtml((a.type === 'saison' || a.type === 'winter' ? 'Mehr zur ' : 'Mehr aus ') + period(a.week), same) + '</article>';
  }
  /* Titelseite der Woche als Bild, gezeichnet in titelseite.js */
  function paperId(week){ return SEASON + '-w' + String(week).padStart(2, '0') + '-titelseite'; }
  function showPaper(week){
    var title = 'Titelseite Woche ' + week, id = paperId(week);
    document.title = title + ' – Test Playbook';
    root.innerHTML = '<article class="n-article"><a class="n-back" href="#">Alle News</a><h1 tabindex="-1">' + title + '</h1>' +
      '<div class="n-paper" aria-live="polite"><p class="n-empty">Die Zeitung wird gedruckt…</p></div><div class="n-body"></div></article>';
    var box = root.querySelector('.n-paper'), foot = root.querySelector('.n-body');
    paper.make(week).then(function(canvas){
      return new Promise(function(ok, fail){ canvas.toBlob(function(b){ if(b) ok(b); else fail(); }, 'image/png'); }).then(function(blob){
        if(!box.isConnected) return;
        var img = new Image();
        img.alt = paper.alt(week); img.width = canvas.width; img.height = canvas.height;
        img.onload = function(){ URL.revokeObjectURL(img.src); };
        img.src = URL.createObjectURL(blob);
        box.replaceChildren(img);
        window.PlaybookShare.register('titelseite', function(){ return { title: paper.title(week), canvas: canvas }; });
        foot.innerHTML = window.PlaybookShare.buttonHtml('titelseite', paper.title(week), 'news.html#' + id, 'Titelseite teilen');
      });
    }).catch(function(){ if(box.isConnected) box.innerHTML = '<p class="n-empty">Die Titelseite konnte nicht erstellt werden. Bitte später erneut versuchen.</p>'; });
  }
  function route(e){
    /* Artikel einer anderen Saison: Seite mit deren Texten neu laden, season-config.js liest das Jahr aus der Adresse */
    var year = Number((/^#(\d{4})-/.exec(location.hash) || [])[1]);
    if(year && year !== SEASON && window.PlaybookConfig.years.indexOf(year) >= 0){ location.reload(); return; }
    var a = byId[decodeURIComponent(location.hash.slice(1))];
    var front = /^#\d{4}-w(\d+)-titelseite$/.exec(location.hash);
    if(front && paper.has(+front[1])){ showPaper(+front[1]); window.scrollTo(0, 0); if(e) root.querySelector('h1').focus({ preventScroll: true }); }
    else if(a){ showArticle(a); window.scrollTo(0, 0); if(e) root.querySelector('h1').focus({ preventScroll: true }); }
    else { showFront(); window.scrollTo(0, frontScroll); }
  }

  root.addEventListener('click', function(e){
    var link = e.target.closest('a[href^="#"]');
    if(link){
      if(root.querySelector('.n-front')) frontScroll = window.scrollY;
      return;
    }
    var tab = e.target.closest('[data-rubrik]'), more = e.target.closest('.n-more');
    if(tab){ state.rubrik = tab.dataset.rubrik; state.weeks = state.rubrik && state.rubrik !== 'spiel' ? 99 : FIRST_WEEKS; showFront(); root.querySelector('[data-rubrik="' + state.rubrik + '"]').focus({ preventScroll: true }); }
    if(more){ state.weeks += 4; var y = window.scrollY; showFront(); window.scrollTo(0, y); }
  });
  root.addEventListener('change', function(e){
    if(e.target.id === 'nTeam') state.team = e.target.value;
    else if(e.target.id === 'nWeek') state.week = e.target.value;
    else return;
    showFront(); document.getElementById(e.target.id).focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', route);

  /* Das Jahr gehört auch ohne Artikel in die Adresse, sonst führt «Alle News» nach dem Neuladen zur falschen Saison */
  var address = location.pathname + (window.PlaybookConfig.archived ? '?saison=' + SEASON : '');
  if(address !== location.pathname + location.search) history.replaceState(null, '', address + location.hash);

  paper.load().then(function(){
    if(!articles.length){ root.innerHTML = shared.seasonPendingHtml('Zur Saison ' + SEASON + ' gibt es noch keine News.'); return; }
    route();
  });
  window.PlaybookNews = { articles: articles, bodyHtml: bodyHtml };
})();
