/* Fantasy Playbook – News-Seite. Baut aus den vorhandenen Texten (Spieltag, Spiele, Transfers, Vorschau)
   Artikel mit fester Adresse: news.html#2026-w16-spieltag, #2026-w16-spiel-8-9, #2026-w16-transfers,
   #2026-w16-vorschau. Die Saison steckt in der Adresse, damit alte Links nach dem Jahreswechsel stimmen. */
(function(){
  var SEASON = 2026, FIRST_WEEKS = 3;
  var shared = window.DraftRoomShared, root = document.getElementById('news'), bilder = window.PlaybookBilder;
  if(shared.initHeaderNav) shared.initHeaderNav();
  if(shared.initSettings) shared.initSettings();

  var RUBRIK = { spieltag: 'Spieltag', transfers: 'Transfers', spiel: 'Spielbericht', vorschau: 'Vorschau' };
  var TABS = [['', 'Alle'], ['spieltag', 'Spieltag'], ['spiel', 'Spiele'], ['transfers', 'Transfers'], ['vorschau', 'Vorschau']];
  /* Woran man die Teams im Text erkennt; Mehrzahl-Namen brauchen im Titel ein anderes Verb. */
  var NAMES = {
    'Saints of Anarchy': /Saints/, 'Zurich City Ravens': /Ravens/, 'Run CMC': /Run CMC/, 'Tackleberry Finn': /Tackleberry|Finn/,
    'Sherlock Mahomes': /Sherlock/, 'Hopp Schwiiz': /Hopp Schwiiz/, 'TM06': /TM06/, 'Buhaaner': /Buhaaner/,
    'Apukalypse Now': /Apukalypse|\bApu\b/, 'Queen of Chaos': /Queen/
  };
  var PLURAL = { 'Saints of Anarchy': 1, 'Zurich City Ravens': 1 };
  var articles = [], byId = {}, state = { rubrik: '', team: '', week: '', weeks: FIRST_WEEKS }, frontScroll = 0;

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function clean(s){ return String(s || '').replace(/\*\*/g, '').trim(); }
  function getJson(name){
    if(window.NEWS_DATA) return Promise.resolve(window.NEWS_DATA[name] || null);
    return fetch('data/' + name + '.json', { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function teamsIn(text){
    return Object.keys(NAMES).map(function(n){ return [n, text.search(NAMES[n])]; }).filter(function(x){ return x[1] >= 0; })
      .sort(function(a, b){ return a[1] - b[1]; }).map(function(x){ return x[0]; });
  }
  function sentences(text){ return text.replace(/([.!?…]["“»]?)\s+(?=[A-ZÄÖÜ"„«])/g, '$1\u0001').split('\u0001'); }

  /* Vorläufiger Titel aus dem Resultat. Schreibt Claude später eigene Schlagzeilen (Vorschlag 14), hat headline Vorrang. */
  function gameTitle(g, odd){
    if(g.hs === g.as) return g.home + ' und ' + g.away + ' trennen sich unentschieden';
    var w = g.hs > g.as ? g.home : g.away, l = g.hs > g.as ? g.away : g.home, d = Math.abs(g.hs - g.as), p = PLURAL[w];
    if(d <= 5) return odd ? w + (p ? ' zittern' : ' zittert') + ' sich gegen ' + l + ' ins Ziel' : w + (p ? ' retten' : ' rettet') + ' sich hauchdünn gegen ' + l;
    if(d <= 25) return odd ? w + (p ? ' ringen ' : ' ringt ') + l + ' nieder' : w + (p ? ' setzen' : ' setzt') + ' sich gegen ' + l + ' durch';
    if(d <= 55) return odd ? w + (p ? ' schlagen ' : ' schlägt ') + l + ' deutlich' : w + (p ? ' lassen ' : ' lässt ') + l + ' keine Chance';
    return odd ? w + (p ? ' fegen ' : ' fegt ') + l + ' vom Platz' : w + (p ? ' überrollen ' : ' überrollt ') + l;
  }
  function motif(a){
    var t = a.title;
    if(a.type === 'spiel') return 'duell';
    if(a.type === 'transfers') return 'tausch';
    if(/krimi|zitter|halber punkt/i.test(t)) return 'krimi';
    if(/bank/i.test(t)) return 'bank';
    if(a.week === 17) return 'pokal';
    if(a.type === 'vorschau') return 'taktik';
    if(/rekord|sprengt|punkten|gala|sensation/i.test(t)) return 'tafel';
    return 'stadion';
  }
  function picture(a, alt){
    var t = a.picTeams;
    return '<div class="n-pic">' + bilder.svg(motif(a), { a: t[0], b: t[1], week: a.week, score: a.top }, alt ? 'Illustration: ' + esc(a.title) : '') + '</div>';
  }

  function add(a){
    a.id = SEASON + '-w' + String(a.week).padStart(2, '0') + '-' + a.slug;
    a.text = clean(a.text); a.title = clean(a.title);
    a.teams = a.home ? [a.home, a.away] : teamsIn(a.title + ' ' + a.text);
    var inTitle = teamsIn(a.title);
    a.picTeams = a.home ? a.teams : inTitle.concat(a.teams.filter(function(t){ return inTitle.indexOf(t) < 0; }));
    articles.push(a); byId[a.id] = a;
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
    function link(target, label){
      if(target !== a && a.links.indexOf(target) < 0) a.links.push(target);
      return '<a href="#' + target.id + '">' + label + '</a>';
    }
    var parts = sentences(a.text).map(function(s){
      var teams = a.type === 'spiel' ? a.teams : teamsIn(s);
      return esc(s).split(/(\[\[[^\]|]+\|[^\]]+\]\])/).map(function(chunk){
        var m = chunk.match(/^\[\[([^\]|]+)\|([^\]]+)\]\]$/);
        if(m) return byId[m[1]] ? link(byId[m[1]], m[2]) : m[2];
        if(a.type === 'transfers') return chunk;
        return chunk.replace(/Woche (\d+)/g, function(all, n){
          var hits = [];
          if(+n < a.week) teams.forEach(function(x, i){ teams.slice(i + 1).forEach(function(y){ var g = meeting(+n, x, y); if(g) hits.push(g); }); });
          return hits.length === 1 ? link(hits[0], all) : all;
        });
      }).join('');
    });
    var paras = [], cur = '';
    parts.forEach(function(p, i){
      cur += (cur ? ' ' : '') + p;
      if(i === 0 || cur.replace(/<[^>]+>/g, '').length > 230){ paras.push(cur); cur = ''; }
    });
    if(cur) paras.push(cur);
    return paras.map(function(p){ return '<p>' + p + '</p>'; }).join('');
  }

  /* In Listen steht das Resultat des Siegers zuerst, passend zum Titel. */
  function score(a){ return a.hs == null ? '' : Math.max(a.hs, a.as).toFixed(1) + ' : ' + Math.min(a.hs, a.as).toFixed(1); }
  function row(a){
    return '<article class="n-art n-row"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><h3>' + esc(a.title) + '</h3><span class="n-score">' + (score(a) || RUBRIK[a.type] + ' · Woche ' + a.week) + '</span></div></a></article>';
  }
  function card(a, lead){
    return '<article class="n-art ' + (lead ? 'n-lead' : 'n-card') + '"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><span class="n-kick">' + RUBRIK[a.type] + '</span><h3>' + esc(a.title) + '</h3><p>' + esc(a.text.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1').slice(0, 320)) + '</p></div></a></article>';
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
    document.title = 'News – Fantasy Playbook';
    var weeks = articles.map(function(a){ return a.week; }).filter(function(w, i, l){ return l.indexOf(w) === i; }).sort(function(a, b){ return b - a; });
    var hits = articles.filter(function(a){
      return (!state.rubrik || a.type === state.rubrik) && (!state.team || a.teams.indexOf(state.team) >= 0) && (!state.week || a.week === +state.week);
    });
    var shownWeeks = weeks.filter(function(w){ return hits.some(function(a){ return a.week === w; }); });
    var html = shownWeeks.slice(0, state.weeks).map(function(w){
      var list = hits.filter(function(a){ return a.week === w; }), played = list.some(function(a){ return a.type === 'spieltag'; });
      /* Ist der Spieltag vorbei, rückt seine Vorschau als kleine Zeile ans Ende. */
      function small(a){ return a.type === 'spiel' || (a.type === 'vorschau' && played); }
      var games = list.filter(small);
      var big = list.filter(function(a){ return !small(a); }), rest = big.slice(1);
      return '<section class="n-week"><h2 class="week">Woche ' + w + dates(w) + '</h2><div class="n-grid n-cards-' + rest.length + '">' + (big[0] ? card(big[0], true) : '') + rest.map(function(a){ return card(a); }).join('') +
        (games.length ? '<div class="n-games">' + games.map(row).join('') + '</div>' : '') + '</div></section>';
    }).join('') || '<p class="n-empty">Dazu gibt es noch keinen Artikel. Wähle ein anderes Team, eine andere Woche oder «Alle».</p>';
    root.innerHTML = '<div class="n-front"><div class="n-head"><h1>News</h1><div class="n-filter">' +
      selectHtml('nTeam', 'Team', 'Alle Teams', Object.keys(NAMES).sort().map(function(n){ return [n, n]; }), state.team) +
      selectHtml('nWeek', 'Woche', 'Alle Wochen', weeks.map(function(w){ return [w, 'Woche ' + w]; }), state.week) + '</div>' +
      '<div class="n-tabs" role="group" aria-label="Rubrik">' + TABS.map(function(t){ return '<button type="button" data-rubrik="' + t[0] + '" aria-pressed="' + (t[0] === state.rubrik) + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div id="nList">' + html + '</div>' + (shownWeeks.length > state.weeks ? '<button type="button" class="n-more">Ältere Wochen anzeigen</button>' : '') + '</div>';
  }

  function related(a){
    var out = a.links.slice();
    function push(x){ if(x && x !== a && out.indexOf(x) < 0) out.push(x); }
    if(a.type === 'spiel') articles.forEach(function(x){ if(x.type === 'spiel' && x.week < a.week && x.teams.indexOf(a.home) >= 0 && x.teams.indexOf(a.away) >= 0) push(x); });
    else {
      if(a.type === 'spieltag') push(byId[SEASON + '-w' + String(a.week).padStart(2, '0') + '-vorschau']);
      push(articles.filter(function(x){ return x.week < a.week && (x.type === a.type || (a.type === 'vorschau' && x.type === 'spieltag')); })[0]);
    }
    return out.slice(0, 4);
  }
  function relRow(a){
    return '<article class="n-art n-row"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><h3>' + esc(a.title) + '</h3><span class="n-score">Woche ' + a.week + (score(a) ? ' · ' + score(a) : ' · ' + RUBRIK[a.type]) + '</span></div></a></article>';
  }
  function relHtml(title, list){ return list.length ? '<section class="n-rel"><h2 class="week">' + title + '</h2><div class="n-games">' + list.map(relRow).join('') + '</div></section>' : ''; }
  function showArticle(a){
    document.title = a.title + ' – Fantasy Playbook';
    var body = bodyHtml(a), older = related(a);
    var later = a.type === 'spiel' ? articles.filter(function(x){ return x.type === 'spiel' && x.week > a.week && x.teams.indexOf(a.home) >= 0 && x.teams.indexOf(a.away) >= 0; }).reverse() : [];
    var same = articles.filter(function(x){ return x.week === a.week && x !== a && older.indexOf(x) < 0; }).slice(0, 4);
    root.innerHTML = '<article class="n-article"><a class="n-back" href="#">Alle News</a>' + picture(a, true) + '<p class="n-cap">Illustration: Fantasy Playbook</p>' +
      '<span class="n-kick">' + RUBRIK[a.type] + ' · Woche ' + a.week + '</span><h1 tabindex="-1">' + esc(a.title) + '</h1>' +
      (a.home && a.hs != null ? '<div class="n-result"><span>' + esc(a.home) + '</span><b' + (a.hs > a.as ? ' class="win"' : '') + '>' + a.hs.toFixed(1) + '</b><i>:</i><b' + (a.as > a.hs ? ' class="win"' : '') + '>' + a.as.toFixed(1) + '</b><span>' + esc(a.away) + '</span></div>' : '') +
      '<div class="n-body">' + body + '</div>' + relHtml('Rückblende', older) + relHtml('So ging es weiter', later) + relHtml('Mehr aus Woche ' + a.week, same) +
      '<p class="n-foot">Feste Adresse dieses Artikels: news.html#' + a.id + '</p></article>';
  }
  function route(e){
    var a = byId[decodeURIComponent(location.hash.slice(1))];
    if(a){ showArticle(a); window.scrollTo(0, 0); if(e) root.querySelector('h1').focus({ preventScroll: true }); }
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

  Promise.all(['week-recaps', 'transaction-analyses', 'game-recaps', 'week-previews', 'scoreboard'].map(getJson)).then(function(res){
    var recaps = (res[0] && res[0].data) || {}, cols = (res[1] && res[1].weeks) || {}, games = (res[2] && res[2].data) || {}, previews = (res[3] && res[3].data) || {}, results = {}, top = {};
    ((res[4] && res[4].data) || []).forEach(function(w){ w.games.forEach(function(g){
      results[w.week + '-' + [String(g.homeId), String(g.awayId)].sort().join('-')] = g; /* gleiche Schlüssel wie in game-recaps.json */
      top[w.week] = Math.max(top[w.week] || 0, g.homeScore || 0, g.awayScore || 0);
    }); });
    Object.keys(recaps).forEach(function(k){ add({ type: 'spieltag', slug: 'spieltag', week: +k, title: recaps[k].headline, text: recaps[k].recap, top: top[k] }); });
    Object.keys(cols).forEach(function(k){ add({ type: 'transfers', slug: 'transfers', week: +k, title: cols[k].headline, text: cols[k].recap }); });
    Object.keys(games).forEach(function(k, i){
      var r = results[k], g = { home: games[k].homeName, away: games[k].awayName, hs: null, as: null };
      if(r){ var same = r.homeName === g.home; g.hs = same ? r.homeScore : r.awayScore; g.as = same ? r.awayScore : r.homeScore; }
      g.type = 'spiel'; g.slug = 'spiel-' + k.split('-').slice(1).join('-'); g.week = games[k].week; g.text = games[k].recap;
      g.title = games[k].headline || (r ? gameTitle(g, i % 2) : g.home + ' gegen ' + g.away);
      add(g);
    });
    Object.keys(previews).forEach(function(k){
      var from = shared.weekRevealDate(k);
      if(from && new Date() < from) return;
      add({ type: 'vorschau', slug: 'vorschau', week: +k, title: previews[k].headline, text: previews[k].preview });
    });
    if(!articles.length){ root.innerHTML = '<p class="n-empty">Die News konnten nicht geladen werden. Bitte später erneut versuchen.</p>'; return; }
    var order = ['spieltag', 'transfers', 'spiel', 'vorschau'];
    articles.sort(function(a, b){ return b.week - a.week || order.indexOf(a.type) - order.indexOf(b.type); });
    route();
  });
  window.PlaybookNews = { articles: articles, bodyHtml: bodyHtml };
})();
