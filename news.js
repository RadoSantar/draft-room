/* Fantasy Playbook – News-Seite. Baut aus den vorhandenen Texten (Spieltag, Spiele, Transfers, Vorschau)
   Artikel mit fester Adresse: news.html#2026-w16-spieltag, #2026-w16-spiel-8-9, #2026-w16-transfers,
   #2026-w16-vorschau, dazu nach dem Finale die Saisonreisen: #2026-w17-reise-1 (Team-ID). Die Saison steckt in der Adresse, damit alte Links nach dem Jahreswechsel stimmen. */
(function(){
  var SEASON = 2026, FIRST_WEEKS = 3;
  var shared = window.DraftRoomShared, root = document.getElementById('news'), bilder = window.PlaybookBilder;
  if(shared.initHeaderNav) shared.initHeaderNav();
  if(shared.initSettings) shared.initSettings();

  var RUBRIK = { spieltag: 'Spieltag', transfers: 'Transfers', spiel: 'Spielbericht', vorschau: 'Vorschau', reise: 'Saisonreise' };
  var TABS = [['', 'Alle'], ['spieltag', 'Spieltag'], ['spiel', 'Spiele'], ['transfers', 'Transfers'], ['vorschau', 'Vorschau'], ['reise', 'Saisonreisen']];
  /* Woran man die Teams im Text erkennt (Spitznamen wie in scripts/text-tools.mjs). */
  var NAMES = {
    'Saints of Anarchy': /Saints/, 'Zurich City Ravens': /Ravens/, 'Run CMC': /Run CMC|Runners/, 'Tackleberry Finn': /Tackleberry|Finn/,
    'Sherlock Mahomes': /Sherlock|Detektivin/, 'Hopp Schwiiz': /Hopp Schwiiz|Eidgenossen/, 'TM06': /TM06|Nullsechser/, 'Buhaaner': /Buhaaner|Freibeuterin|Dampfwalze/,
    'Apukalypse Now': /Apukalypse|\bApus?\b/, 'Queen of Chaos': /Queen/
  };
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

  /* Bildwahl: Die Fakten bestimmen, welche Motive passen (knapp, klar, Bank, Finale), dann kommt jenes dran, das
     am längsten nicht zu sehen war. Von alt nach neu gerechnet, darum behalten alte Artikel ihr Bild. */
  function motifs(a){
    if(a.motif) return [a.motif];
    var t = a.title, d = a.hs == null ? null : Math.abs(a.hs - a.as);
    if(a.type === 'transfers') return ['karton', 'waage', 'wagen', 'vertrag', 'tausch'];
    if(a.type !== 'spiel' && a.week === 17) return ['pokal'];
    if(/\bbank\b|-bank/i.test(t)) return ['bank'];
    if(a.type === 'vorschau') return ['kugel', 'kalender', 'muenze', 'taktik', 'linie'];
    if(a.type === 'spieltag') return /krimi|zitter|halber punkt/i.test(t) ? ['krimi', 'kette', 'sofa'] : /rekord|sprengt|punkten|gala|sensation/i.test(t) ? ['tafel', 'zeitung', 'fans'] : ['stadion', 'zeitung', 'sofa', 'fans', 'crash'];
    if(/walz|planier/i.test(t)) return ['walze'];
    if(d != null && d <= 5) return ['kette', 'krimi', 'fang', 'crash', 'resultat'];
    if(d != null && d >= 55) return ['walze', 'jubel', 'fans', 'resultat', 'lauf'];
    return ['lauf', 'wurf', 'fang', 'jubel', 'linie', 'crash', 'resultat', 'fans', 'kabine', 'sofa', 'duell'];
  }
  function choosePictures(best){
    var last = {}, order = ['vorschau', 'spiel', 'spieltag', 'transfers', 'reise'];
    articles.slice().sort(function(a, b){ return a.week - b.week || order.indexOf(a.type) - order.indexOf(b.type) || (a.id < b.id ? -1 : 1); }).forEach(function(a, i){
      var list = motifs(a), seed = 0, k;
      for(k = 0; k < a.id.length; k++) seed = (seed * 31 + a.id.charCodeAt(k)) % 9973;
      var pick = list.map(function(m, n){ return { m: m, at: last[m] || 0, tie: (n + seed) % list.length }; }).sort(function(x, y){ return x.at - y.at || x.tie - y.tie; })[0].m;
      last[pick] = i + 1;
      /* Beim Spieltag trägt das Bild die Farben der besten Teams der Woche, ausser auf der Bank. */
      var t = a.type === 'spieltag' && pick !== 'bank' && best[a.week] ? best[a.week] : a.picTeams, win = a.hs == null ? t[0] : a.hs >= a.as ? a.home : a.away;
      var lose = a.hs == null ? t[1] : win === a.home ? a.away : a.home;
      a.pic = [pick, { a: pick === 'bank' && a.home ? lose : t[0], b: t[1], win: win, lose: lose, week: a.week, seed: seed, look: a.week >= 12 && seed % 4 === 0 ? 5 : seed % 5,
        score: a.top, as: a.hs == null ? '' : a.hs.toFixed(1), bs: a.as == null ? '' : a.as.toFixed(1) }];
    });
  }
  function picture(a, alt){
    return '<div class="n-pic">' + bilder.svg(a.pic[0], a.pic[1], alt ? 'Illustration: ' + esc(a.title) : '') + '</div>';
  }

  function add(a){
    a.id = SEASON + '-w' + String(a.week).padStart(2, '0') + '-' + a.slug;
    a.text = clean(a.text); a.title = clean(a.title);
    if(a.teams){ articles.push(a); byId[a.id] = a; return; }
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
    function linked(s){
      var teams = a.type === 'spiel' ? a.teams : teamsIn(s);
      if(a.type === 'reise') teams = a.teams.concat(teams.filter(function(t){ return t !== a.teams[0]; }));
      return s.split(/(\[\[[^\]|]+\|[^\]]+\]\])/).map(function(chunk){
        var m = chunk.match(/^\[\[([^\]|]+)\|([^\]]+)\]\]$/);
        if(m) return byId[m[1]] ? link(byId[m[1]], m[2]) : m[2];
        if(a.type === 'transfers') return chunk;
        return chunk.replace(/Woche (\d+)/g, function(all, n){
          var hits = [];
          if(+n < a.week) teams.forEach(function(x, i){ teams.slice(i + 1).forEach(function(y){ var g = meeting(+n, x, y); if(g) hits.push(g); }); });
          return hits.length === 1 ? link(hits[0], all) : all;
        });
      }).join('');
    }
    /* Aufbau (Einstieg, Absätze, Zahl des Spiels) wie im Spielplan aus shared.js, Verweise kommen danach hinein. */
    var html = a.type === 'spiel' ? shared.recapHtml(a, a.hs, a.as) : shared.articleHtml(a.text);
    return html.replace(/(<p[^>]*>)([\s\S]*?)<\/p>/g, function(all, open, inner){ return open + sentences(inner).map(linked).join(' ') + '</p>'; });
  }

  /* In Listen steht das Resultat des Siegers zuerst, passend zum Titel. */
  function score(a){ return a.hs == null ? '' : Math.max(a.hs, a.as).toFixed(1) + ':' + Math.min(a.hs, a.as).toFixed(1); }
  function row(a){
    return '<article class="n-art n-row"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><h3>' + esc(a.title) + '</h3><span class="n-score">' + (score(a) || kicker(a)) + '</span></div></a></article>';
  }
  function card(a, lead){
    return '<article class="n-art ' + (lead ? 'n-lead' : 'n-card') + '"><a href="#' + a.id + '">' + picture(a) + '<div class="n-txt"><span class="n-kick">' + RUBRIK[a.type] + '</span><h3>' + esc(a.title) + '</h3><p>' + esc(a.text.replace(/^#{2,4}\s*/gm, '').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1').slice(0, 320)) + '</p></div></a></article>';
  }
  function kicker(a){ return RUBRIK[a.type] + ' · ' + (a.type === 'reise' ? a.teams[0] : 'Woche ' + a.week); }

  /* Saisonreisen (data/season-stories.json): je Team eine Geschichte, sichtbar erst nach dem Finale. Das Ende gibt
     es in zwei Fassungen, Sieg und Niederlage im letzten Spiel; {eigene} und {gegner} sind die Punkte daraus. */
  function addStories(store, bracket, scores){
    if(!(store && store.season === SEASON && bracket && bracket.champBracket && bracket.champBracket.final && bracket.champBracket.final.winner)) return;
    Object.keys(store.stories).forEach(function(team){
      var st = store.stories[team], path = [], id;
      scores.forEach(function(w){ w.games.forEach(function(g){
        var home = g.homeName === team;
        if(!home && g.awayName !== team) return;
        id = home ? g.homeId : g.awayId;
        path.push({ week: w.week, opp: home ? g.awayName : g.homeName, my: home ? g.homeScore : g.awayScore, them: home ? g.awayScore : g.homeScore, open: g.winner !== 'HOME' && g.winner !== 'AWAY', won: g.winner === (home ? 'HOME' : 'AWAY') });
      }); });
      var last = path[path.length - 1];
      var end = !last || last.open ? '' : '\n\n' + st.end[last.won ? 0 : 1].replace(/\{eigene\}/g, last.my.toFixed(1)).replace(/\{gegner\}/g, last.them.toFixed(1));
      add({ type: 'reise', slug: 'reise-' + id, week: 17, title: st.title, text: st.text + end, teams: [team], picTeams: [team, last ? last.opp : team], motif: st.motif, path: path });
    });
  }
  function pathHtml(a){
    return '<h3 class="n-path-title">Alle Stationen</h3><ol class="n-path">' + a.path.map(function(p){
      var g = meeting(p.week, a.teams[0], p.opp), inner = '<small>Woche ' + p.week + '</small><b>' + (p.open ? 'offen' : p.won ? 'Sieg' : 'Verloren') + '</b><span>' + (p.open ? '' : p.my.toFixed(1) + ':' + p.them.toFixed(1)) + '</span>';
      var label = ' aria-label="Woche ' + p.week + ' gegen ' + esc(p.opp) + (p.open ? ', offen' : (p.won ? ', Sieg ' : ', verloren ') + p.my.toFixed(1) + ' zu ' + p.them.toFixed(1)) + '"';
      return '<li class="' + (p.open ? '' : p.won ? 'won' : 'lost') + '">' + (g ? '<a href="#' + g.id + '"' + label + '>' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
    }).join('') + '</ol><p class="n-cap">Spiele, Punkte und Transfers stimmen. Die Fankurve und alles, was sie erlebt, ist erfunden.</p>';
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
    var stories = hits.filter(function(a){ return a.type === 'reise'; }), hasStories = articles.some(function(a){ return a.type === 'reise'; });
    hits = hits.filter(function(a){ return a.type !== 'reise'; });
    var shownWeeks = weeks.filter(function(w){ return hits.some(function(a){ return a.week === w; }); });
    var html = shownWeeks.slice(0, state.weeks).map(function(w){
      var list = hits.filter(function(a){ return a.week === w; }), played = list.some(function(a){ return a.type === 'spieltag'; });
      /* Ist der Spieltag vorbei, rückt seine Vorschau als kleine Zeile ans Ende. */
      function small(a){ return a.type === 'spiel' || (a.type === 'vorschau' && played); }
      var games = list.filter(small);
      var big = list.filter(function(a){ return !small(a); }), rest = big.slice(1);
      return '<section class="n-week"><h2 class="week">Woche ' + w + dates(w) + '</h2><div class="n-grid n-cards-' + rest.length + '">' + (big[0] ? card(big[0], true) : '') + rest.map(function(a){ return card(a); }).join('') +
        (games.length ? '<div class="n-games">' + games.map(row).join('') + '</div>' : '') + '</div></section>';
    }).join('');
    if(stories.length) html = '<section class="n-week"><h2 class="week">Reise durch die Saison</h2><div class="n-grid"><div class="n-games">' + stories.map(row).join('') + '</div></div></section>' + html;
    html = html || '<p class="n-empty">Dazu gibt es noch keinen Artikel. Wähle ein anderes Team, eine andere Woche oder «Alle».</p>';
    root.innerHTML = '<div class="n-front"><div class="n-head"><h1>News</h1><div class="n-filter">' +
      selectHtml('nTeam', 'Team', 'Alle Teams', Object.keys(NAMES).sort().map(function(n){ return [n, n]; }), state.team) +
      selectHtml('nWeek', 'Woche', 'Alle Wochen', weeks.map(function(w){ return [w, 'Woche ' + w]; }), state.week) + '</div>' +
      '<div class="n-tabs" role="group" aria-label="Rubrik">' + TABS.filter(function(t){ return t[0] !== 'reise' || hasStories; }).map(function(t){ return '<button type="button" data-rubrik="' + t[0] + '" aria-pressed="' + (t[0] === state.rubrik) + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div id="nList">' + html + '</div>' + (shownWeeks.length > state.weeks ? '<button type="button" class="n-more">Ältere Wochen anzeigen</button>' : '') + '</div>';
  }

  function related(a){
    var out = a.links.slice();
    function push(x){ if(x && x !== a && out.indexOf(x) < 0) out.push(x); }
    if(a.type === 'spiel') articles.forEach(function(x){ if(x.type === 'spiel' && x.week < a.week && x.teams.indexOf(a.home) >= 0 && x.teams.indexOf(a.away) >= 0) push(x); });
    else if(a.type !== 'reise'){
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
    var same = a.type === 'reise' ? articles.filter(function(x){ return x.type === 'reise' && x !== a; }) : articles.filter(function(x){ return x.type !== 'reise' && x.week === a.week && x !== a && older.indexOf(x) < 0; }).slice(0, 4);
    root.innerHTML = '<article class="n-article"><a class="n-back" href="#">Alle News</a>' + picture(a, true) + '<p class="n-cap">Illustration: Fantasy Playbook</p>' +
      '<span class="n-kick">' + kicker(a) + '</span><h1 tabindex="-1">' + esc(a.title) + '</h1>' +
      (a.home && a.hs != null ? '<div class="n-result"><span>' + esc(a.home) + '</span><b' + (a.hs > a.as ? ' class="win"' : '') + '>' + a.hs.toFixed(1) + '</b><i>:</i><b' + (a.as > a.hs ? ' class="win"' : '') + '>' + a.as.toFixed(1) + '</b><span>' + esc(a.away) + '</span></div>' : '') +
      '<div class="n-body details-content">' + body + (a.path ? pathHtml(a) : '') + shared.shareButtonHtml(a.title, 'news.html#' + a.id, kicker(a)) + '</div>' + relHtml('Rückblende', older) + relHtml('So ging es weiter', later) + relHtml(a.type === 'reise' ? 'Die Reisen der anderen' : 'Mehr aus Woche ' + a.week, same) + '</article>';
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

  Promise.all(['week-recaps', 'transaction-analyses', 'game-recaps', 'week-previews', 'scoreboard', 'season-stories', 'playoff-bracket'].map(getJson)).then(function(res){
    var recaps = (res[0] && res[0].data) || {}, cols = (res[1] && res[1].weeks) || {}, games = (res[2] && res[2].data) || {}, previews = (res[3] && res[3].data) || {}, results = {}, top = {}, best = {};
    ((res[4] && res[4].data) || []).forEach(function(w){
      var pts = [];
      w.games.forEach(function(g){ pts.push([g.homeName, g.homeScore || 0], [g.awayName, g.awayScore || 0]); });
      best[w.week] = pts.sort(function(x, y){ return y[1] - x[1]; }).slice(0, 2).map(function(x){ return x[0]; });
      w.games.forEach(function(g){
      results[w.week + '-' + [String(g.homeId), String(g.awayId)].sort().join('-')] = g; /* gleiche Schlüssel wie in game-recaps.json */
      top[w.week] = Math.max(top[w.week] || 0, g.homeScore || 0, g.awayScore || 0);
    }); });
    Object.keys(recaps).forEach(function(k){ add({ type: 'spieltag', slug: 'spieltag', week: +k, title: recaps[k].headline, text: recaps[k].recap, top: top[k] }); });
    Object.keys(cols).forEach(function(k){ add({ type: 'transfers', slug: 'transfers', week: +k, title: cols[k].headline, text: cols[k].recap }); });
    Object.keys(games).forEach(function(k){
      var r = results[k], g = { home: games[k].homeName, away: games[k].awayName, hs: null, as: null };
      if(r){ var same = r.homeName === g.home; g.hs = same ? r.homeScore : r.awayScore; g.as = same ? r.awayScore : r.homeScore; }
      g.type = 'spiel'; g.slug = 'spiel-' + k.split('-').slice(1).join('-'); g.week = games[k].week; g.text = g.recap = clean(games[k].recap); g.form = games[k].form; g.number = games[k].number;
      g.title = games[k].headline || g.home + ' gegen ' + g.away;
      add(g);
    });
    Object.keys(previews).forEach(function(k){
      var from = shared.weekRevealDate(k);
      if(from && new Date() < from) return;
      add({ type: 'vorschau', slug: 'vorschau', week: +k, title: previews[k].headline, text: previews[k].preview });
    });
    addStories(res[5], res[6], (res[4] && res[4].data) || []);
    if(!articles.length){ root.innerHTML = '<p class="n-empty">Die News konnten nicht geladen werden. Bitte später erneut versuchen.</p>'; return; }
    var order = ['spieltag', 'transfers', 'spiel', 'vorschau', 'reise'];
    articles.sort(function(a, b){ return b.week - a.week || order.indexOf(a.type) - order.indexOf(b.type); });
    choosePictures(best);
    route();
  });
  window.PlaybookNews = { articles: articles, bodyHtml: bodyHtml };
})();
