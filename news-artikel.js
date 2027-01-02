/* Fantasy Playbook – die Artikel der News-Seite samt Bildwahl, ohne Darstellung. Baut sie aus den vorhandenen Texten
   (Spieltag, Spiele, Transfers, Vorschau, Team der Woche, Saison). news.js zeigt sie an, share.js holt sich hier das Bild
   für geteilte Schlagzeilen auf anderen Seiten. Braucht shared.js und news-bilder.js, für das Team der Woche lineups.js. */
(function(){
  var SEASON = 2026, AFTER = 18; /* AFTER = Saison-Rückblicke, sie stehen vor allen Wochen */
  var shared = window.DraftRoomShared, bilder = window.PlaybookBilder, lineups = window.PlaybookLineups, articles = [], byId = {}, loading = null;
  /* Woran man die Teams im Text erkennt (Spitznamen wie in scripts/text-tools.mjs). */
  var NAMES = {
    'Saints of Anarchy': /Saints/, 'Zurich City Ravens': /Ravens/, 'Run CMC': /Run CMC|Runners/, 'Tackleberry Finn': /Tackleberry|Finn/,
    'Sherlock Mahomes': /Sherlock|Detektivin/, 'Hopp Schwiiz': /Hopp Schwiiz|Eidgenossen/, 'TM06': /TM06|Nullsechser/, 'Buhaaner': /Buhaaner|Freibeuterin|Dampfwalze/,
    'Apukalypse Now': /Apukalypse|\bApus?\b/, 'Queen of Chaos': /Queen/
  };

  function clean(s){ return String(s || '').replace(/\*\*/g, '').trim(); }
  function getJson(name){
    if(window.NEWS_DATA) return Promise.resolve(window.NEWS_DATA[name] || null);
    return fetch('data/' + name + '.json', { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function teamsIn(text){
    return Object.keys(NAMES).map(function(n){ return [n, text.search(NAMES[n])]; }).filter(function(x){ return x[1] >= 0; })
      .sort(function(a, b){ return a[1] - b[1]; }).map(function(x){ return x[0]; });
  }

  /* Bildwahl: Die Fakten bestimmen, welche Motive passen (knapp, klar, Bank, Finale), dann kommt jenes dran, das
     am längsten nicht zu sehen war. Von alt nach neu gerechnet, darum behalten alte Artikel ihr Bild. */
  function motifs(a){
    var t = a.title, d = a.hs == null ? null : Math.abs(a.hs - a.as);
    if(a.motif && bilder.scenes.indexOf(a.motif) >= 0) return [a.motif];
    if(a.type === 'saison') return !a.team || a.place === 1 ? ['pokal'] : ['fans', 'lauf', 'kabine', 'jubel', 'zeitung', 'sofa', 'wurf', 'linie'];
    if(a.type === 'elf') return ['elf'];
    if(a.type === 'manager') return ['jubel'];
    if(a.type === 'winter') return ['bank', 'zeitung', 'sofa', 'tafel'];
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
    var last = {}, order = ['vorschau', 'spiel', 'spieltag', 'transfers', 'elf'];
    articles.slice().sort(function(a, b){ return a.week - b.week || order.indexOf(a.type) - order.indexOf(b.type) || (a.id < b.id ? -1 : 1); }).forEach(function(a, i){
      var list = motifs(a), seed = 0, k;
      for(k = 0; k < a.id.length; k++) seed = (seed * 31 + a.id.charCodeAt(k)) % 9973;
      var pick = list.map(function(m, n){ return { m: m, at: last[m] || 0, tie: (n + seed) % list.length }; }).sort(function(x, y){ return x.at - y.at || x.tie - y.tie; })[0].m;
      if(a.type !== 'manager') last[pick] = i + 1; /* sonst bekämen ältere Artikel ein anderes Bild */
      /* Beim Spieltag trägt das Bild die Farben der besten Teams der Woche, ausser auf der Bank. */
      var t = a.type === 'spieltag' && pick !== 'bank' && best[a.week] ? best[a.week] : a.picTeams, win = a.hs == null ? t[0] : a.hs >= a.as ? a.home : a.away;
      var lose = a.hs == null ? t[1] : win === a.home ? a.away : a.home;
      a.pic = [pick, { a: pick === 'bank' && a.home ? lose : t[0], b: t[1], win: win, lose: lose, week: Math.min(a.week, 17), seed: seed, look: a.week >= 12 && seed % 4 === 0 ? 5 : seed % 5,
        list: a.elf && a.elf.rows.map(function(r){ return r.team; }), score: a.top, as: a.hs == null ? '' : a.hs.toFixed(1), bs: a.as == null ? '' : a.as.toFixed(1) }];
    });
  }

  function add(a){
    a.id = SEASON + (a.week >= AFTER ? '-' : '-w' + String(a.week).padStart(2, '0') + '-') + a.slug;
    a.text = a.type === 'saison' || a.type === 'winter' ? String(a.text || '').trim() : clean(a.text); a.title = clean(a.title);
    a.teams = a.elf ? a.elf.rows.map(function(r){ return r.team; }).filter(function(t, i, l){ return l.indexOf(t) === i; }) : a.winner ? [a.winner] : a.team ? [a.team] : a.home ? [a.home, a.away] : teamsIn(a.title + ' ' + a.text);
    var inTitle = teamsIn(a.title);
    a.picTeams = a.pair || (a.home ? a.teams : inTitle.concat(a.teams.filter(function(t){ return inTitle.indexOf(t) < 0; })));
    articles.push(a); byId[a.id] = a;
  }
  var WINTER = AFTER + 1; /* Winterserie, steht über den Saison-Rückblicken */
  function teamPath(name, weeks){
    var path = [];
    weeks.forEach(function(w){ w.games.forEach(function(g){
      var home = g.homeName === name;
      if((!home && g.awayName !== name) || !g.winner || g.winner === 'UNDECIDED') return;
      path.push({ week: w.week, opp: home ? g.awayName : g.homeName, my: home ? g.homeScore : g.awayScore, them: home ? g.awayScore : g.homeScore, won: g.winner === (home ? 'HOME' : 'AWAY'), tie: g.winner === 'TIE' });
    }); });
    return path;
  }
  /* Team der Woche: Schlagzeile und Text entstehen aus den Zahlen, die auffälligste Tatsache steht im Titel. */
  function elfArticle(t){
    var top = t.rows.slice().sort(function(x, y){ return y.p.points - x.p.points; })[0], bench = t.rows.filter(function(r){ return !r.p.started; }), count = {}, most;
    var NUM = ['', 'einen', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'];
    t.rows.forEach(function(r){ count[r.team] = (count[r.team] || 0) + 1; });
    most = Object.keys(count).sort(function(x, y){ return count[y] - count[x]; });
    var n = count[most[0]], lead = most.filter(function(x){ return count[x] === n; });
    function verb(team, one, many){ return team + ' ' + (/^(Saints of Anarchy|Zurich City Ravens)$/.test(team) ? many : one); }
    function list(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0]; }
    function big(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
    var title = bench.length >= 4 ? big(NUM[bench.length]) + ' der elf Besten sassen auf der Bank' :
      n >= 4 && lead.length === 1 ? verb(lead[0], 'stellt', 'stellen') + ' ' + NUM[n] + ' der elf Besten' :
      !top.p.started ? top.p.points.toFixed(1) + ' Punkte, und ' + top.p.name + ' sitzt auf der Bank' :
      [top.p.name + ' führt mit ' + top.p.points.toFixed(1) + ' Punkten die Elf der Woche an', 'Niemand war besser: ' + top.p.name + ' mit ' + top.p.points.toFixed(1) + ' Punkten', top.p.points.toFixed(1) + ' Punkte! ' + top.p.name + ' überragt die Woche'][t.week % 3];
    var text = 'Zusammen ' + t.total.toFixed(1) + ' Punkte: Das sind die elf Besten aus allen Kadern der Woche ' + t.week + '.\n\nAm meisten holte ' + top.p.name + ' mit ' + top.p.points.toFixed(1) + ' Punkten' + (top.p.started ? ' für ' + top.team : ', und zwar auf der Bank von ' + top.team) + '. ' +
      (lead.length === 1 && n > 1 ? 'Am stärksten vertreten: ' + lead[0] + ' mit ' + NUM[n] + ' Spielern.' : n > 1 ? 'Je ' + NUM[n] + ' Spieler kommen von ' + list(lead) + '.' : '') +
      '\n\n' + (bench.length ? 'Nicht aufgestellt ' + (bench.length > 1 ? 'waren ' : 'war ') + list(bench.map(function(r){ return r.p.name + ' (' + r.team + ')'; })) + '. Diese Punkte zählten für niemanden.' : 'Alle elf standen in der Startaufstellung, kein Punkt blieb auf der Bank liegen.');
    add({ type: 'elf', slug: 'team-der-woche', week: t.week, title: title, text: text, elf: t, pair: [top.team, most[0] === top.team ? most[1] : most[0]] });
  }
  function load(){
    loading = loading || Promise.all(['week-recaps', 'transaction-analyses', 'game-recaps', 'week-previews', 'scoreboard', 'season-recap'].map(getJson).concat(lineups ? lineups.load() : null, getJson('month-awards'))).then(function(res){
      var recaps = (res[0] && res[0].data) || {}, cols = (res[1] && res[1].weeks) || {}, games = (res[2] && res[2].data) || {}, previews = (res[3] && res[3].data) || {}, results = {}, top = {}, best = {};
      ((res[4] && res[4].data) || []).forEach(function(w){
        var pts = [];
        w.games.forEach(function(g){ pts.push([g.homeName, g.homeScore || 0], [g.awayName, g.awayScore || 0]); });
        best[w.week] = pts.sort(function(x, y){ return y[1] - x[1]; }).slice(0, 2).map(function(x){ return x[0]; });
        /* Zum Finale gehören die Finalisten aufs Bild, auch wenn andere Teams mehr Punkte holten */
        var final = w.week === 17 && w.games.filter(function(g){ return g.playoffTier === 'WINNERS_BRACKET'; })[0];
        if(final) best[w.week] = [final.homeName, final.awayName];
        w.games.forEach(function(g){
        results[w.week + '-' + [String(g.homeId), String(g.awayId)].sort().join('-')] = g; /* gleiche Schlüssel wie in game-recaps.json */
        top[w.week] = Math.max(top[w.week] || 0, g.homeScore || 0, g.awayScore || 0);
      }); });
      Object.keys(recaps).forEach(function(k){ add({ type: 'spieltag', slug: 'spieltag', week: +k, title: recaps[k].headline, text: recaps[k].recap, top: top[k] }); });
      Object.keys(cols).forEach(function(k){ add({ type: 'transfers', slug: 'transfers', week: +k, title: cols[k].headline, text: cols[k].recap }); });
      Object.keys(games).forEach(function(k){
        var r = results[k], sides = shared.planGame(games[k].week, games[k]), g = { home: sides.homeName, away: sides.awayName, hs: null, as: null };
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
      ((res[4] && res[4].data) || []).forEach(function(w){
        if(!res[6] || !res[6].weeks[w.week] || !w.games.length || !w.games.every(function(g){ return g.winner && g.winner !== 'UNDECIDED'; })) return;
        var t = lineups.weekTeam(res[6], w.week, res[4].data);
        if(t.rows.length === 11) elfArticle(t);
      });
      /* Laudatio auf den Manager des Monats, steht in der letzten Woche des Monats (monthArticleId() in season.js) */
      var laudatios = res[7] && +res[7].season === SEASON ? res[7].texts || {} : {};
      [['month-1', 'September', 4], ['month-2', 'Oktober', 8], ['month-3', 'November', 12], ['month-4', 'Dezember', 17]].forEach(function(m){
        var t = laudatios[m[0]];
        if(t && t.text) add({ type: 'manager', slug: 'manager-des-monats', week: m[2], title: t.headline, text: t.text, label: 'Manager des Monats ' + m[1], month: m[1], winner: t.team, pair: [t.team, teamsIn(t.text).filter(function(x){ return x !== t.team; })[0] || t.team] });
      });
      var sr = res[5];
      if(sr && +sr.season === SEASON){
        var teams = Object.keys(sr.teams || {}).map(function(id){ return sr.teams[id]; }).filter(function(t){ return t && t.headline && t.recap; }).sort(function(x, y){ return (x.place || 99) - (y.place || 99); });
        if(sr.headline && sr.recap) add({ type: 'saison', slug: 'saison', week: AFTER, title: sr.headline, text: sr.recap, pair: [sr.champion || (teams[0] || {}).name, (teams[1] || {}).name] });
        var cs = sr.championStory;
        if(cs && cs.recap) add({ type: 'saison', slug: 'saison-meister', week: AFTER, title: cs.headline, text: cs.recap, team: cs.name, label: 'Die Reise des Meisters', motif: cs.motif, pair: [cs.name, (teams[1] || {}).name] });
        teams.forEach(function(t, i){ add({ type: 'saison', slug: 'saison-team-' + t.id, week: AFTER, title: t.headline, text: t.recap, team: t.name, place: t.place, path: teamPath(t.name, (res[4] && res[4].data) || []), motif: t.motif, pair: [t.name, (teams[i ? i - 1 : 1] || {}).name] }); });
      }
      var order = ['spieltag', 'elf', 'manager', 'transfers', 'spiel', 'vorschau'];
      articles.sort(function(a, b){ return b.week - a.week || order.indexOf(a.type) - order.indexOf(b.type); });
      return shared.loadWinterSeries().then(function(list){
        list.forEach(function(t, i){
          if(+t.season === SEASON) add({ type: 'winter', slug: 'winter-' + t.id, week: WINTER, title: t.title, text: t.text, label: t.label, motif: t.motif, pair: t.pair, older: i > 0 });
        });
        articles.sort(function(a, b){ return b.week - a.week; });
        choosePictures(best);
      });
    });
    return loading;
  }
  /* Artikel zu einem Link auf die News-Seite, in den Spielplan oder zur Transfer-Kolumne, z. B. schedule.html#game-recap-16-10-7; sonst undefined */
  function byUrl(url){
    var m = /#(?:(game-recap|week-recap|week-preview|week-team|tx-col)-(\d+)(?:-([\d-]+))?|season-recap-(main|champion|team-\d+))$/.exec(url), news = /news\.html#(.+)$/.exec(url);
    if(news) return byId[news[1]];
    if(!m) return;
    if(m[4]) return byId[SEASON + '-saison' + (m[4] === 'main' ? '' : m[4] === 'champion' ? '-meister' : '-' + m[4])];
    return byId[SEASON + '-w' + m[2].padStart(2, '0') + '-' + { 'game-recap': 'spiel-' + m[3], 'week-recap': 'spieltag', 'week-preview': 'vorschau', 'week-team': 'team-der-woche', 'tx-col': 'transfers' }[m[1]]];
  }
  window.PlaybookArtikel = { SEASON: SEASON, AFTER: AFTER, WINTER: WINTER, NAMES: NAMES, teamsIn: teamsIn, articles: articles, byId: byId, byUrl: byUrl, load: load };
})();
