/* Fantasy Playbook – Titelseite der Woche: eine ganze Zeitungsseite pro Spieltag als ein Bild, mit Aufmacher,
   zwei Randspalten, Resultaten und Kleinanzeigen, am Monatsende dazu der Manager des Monats. news.js zeigt sie unter news.html#2026-w16-titelseite und teilt sie über share.js.
   Die Texte kommen aus den vorhandenen Artikeln, die Kleinanzeigen entstehen nur aus Zahlen der Woche. Nichts davon wird
   gespeichert, neue Wochen brauchen also keinen weiteren Schritt. Braucht shared.js, share.js, lineups.js und news-artikel.js. */
(function(){
  var shared = window.DraftRoomShared, share = window.PlaybookShare, lineups = window.PlaybookLineups, source = window.PlaybookArtikel, bilder = window.PlaybookBilder;
  var W = 1080, PAD = 48, INNER = W - 2 * PAD, MAIN = 660, GAP = 40, SIDE = INNER - MAIN - GAP, SIDE_X = PAD + MAIN + GAP;
  var PAPER = '#f7f1e1', INK = '#1d1b16', SOFT = '#6b6455', AMBER = '#e9a73b', RED = '#a8391f', THIN = 'rgba(29,27,22,.3)';
  var FINAL = 17, SEMI = 16;
  var BODY = '400 27px "Source Serif 4", Georgia, serif', LINE = 37;
  function anton(px){ return px + 'px Anton, sans-serif'; }
  function bold(px){ return '700 ' + px + 'px "Source Serif 4", Georgia, serif'; }
  function plain(px){ return '400 ' + px + 'px "Source Serif 4", Georgia, serif'; }
  function mono(px){ return '600 ' + px + 'px "IBM Plex Mono", monospace'; }
  function num(n){ return n.toFixed(1); }

  var data = null, loading = null;
  function getJson(name){
    var url = window.PlaybookConfig ? window.PlaybookConfig.file(name) : 'data/' + name + '.json';
    return fetch(url, { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function load(){
    loading = loading || Promise.all([source.load(), getJson('scoreboard'), getJson('transactions'), lineups.load()]).then(function(r){
      data = { weeks: (r[1] && r[1].data) || [], moves: (r[2] && r[2].data) || [], lineups: r[3] };
      return data;
    });
    return loading;
  }
  function article(week, slug){ return source.byId[source.SEASON + '-w' + String(week).padStart(2, '0') + '-' + slug]; }
  function decided(g){ return !!g.winner && g.winner !== 'UNDECIDED'; }

  /* Spiele einer Woche: win und lose für die Texte, left und right für die Resultate (Seiten wie im Spielplan) */
  function gamesOf(week){
    var w = data.weeks.filter(function(x){ return x.week === week; })[0];
    return ((w && w.games) || []).map(function(g){
      g = shared.planGame(week, g);
      var home = { id: g.homeId, name: g.homeName, pts: g.homeScore }, away = { id: g.awayId, name: g.awayName, pts: g.awayScore }, swap = g.winner === 'AWAY';
      return { done: decided(g), tie: g.winner === 'TIE', tier: g.playoffTier, win: swap ? away : home, lose: swap ? home : away, left: home, right: away, gap: Math.abs(g.homeScore - g.awayScore) };
    });
  }
  /* Eine Titelseite gibt es, sobald alle Spiele entschieden sind und der Text zum Spieltag da ist. */
  function has(week){
    var games = data ? gamesOf(week) : [];
    return games.length > 0 && games.every(function(g){ return g.done; }) && !!article(week, 'spieltag');
  }

  /* Aktuelle Serie eines Teams bis und mit dieser Woche, Playoffs zählen mit: > 0 Siege, < 0 Niederlagen */
  function streak(name, week){
    var n = 0;
    for(var w = week; w > 0; w--){
      var g = gamesOf(w).filter(function(x){ return x.done && (x.win.name === name || x.lose.name === name); })[0];
      if(!g || g.tie) break;
      var s = g.win.name === name ? 1 : -1;
      if(n && (n > 0) !== (s > 0)) break;
      n += s;
    }
    return n;
  }
  function most(list, value){ return list.slice().sort(function(a, b){ return value(b) - value(a); })[0]; }

  /* Kleinanzeigen: [Titel, Text, Inserent]. Jede Aussage muss aus den Zahlen stimmen. */
  function adsFor(week, games){
    var all = [], out = [], used = {}, names = {}, v = week % 3;
    var played = games.filter(function(g){ return !g.tie; });
    function add(variants, team){ var t = variants[v % variants.length]; all.push({ title: t[0], text: t[1], team: team }); }
    games.forEach(function(g){ names[g.win.id] = g.win.name; names[g.lose.id] = g.lose.name; });
    var final = week === FINAL && played.filter(function(g){ return g.tier === 'WINNERS_BRACKET'; })[0];
    if(final) add([['Ring gesucht', 'Champions Ring, Grösse egal. Der von ' + source.SEASON + ' ist leider schon an ' + final.win.name + ' vergeben.']], final.lose.name);
    var close = most(played.filter(function(g){ return g !== final; }), function(g){ return -g.gap; }), rout = most(played, function(g){ return g.gap; });
    if(close && close.gap <= 15){
      var m = num(close.gap);
      add([
        ['Vermisst', m + ' Punkte, zuletzt gesehen im Duell mit ' + close.win.name + '. Der Finderlohn ist Verhandlungssache.'],
        ['Dringend gesucht', m + ' Punkte, gerne auch gebraucht. Bei ' + close.win.name + ' sind sie nicht mehr zu holen.'],
        ['Fundbüro', 'Wer hat ' + m + ' Punkte gefunden? Verloren gegen ' + close.win.name + ', der Schmerz ist noch frisch.']
      ], close.lose.name);
    }
    var roster = data.lineups && data.lineups.weeks[week] ? lineups.weekRoster(data.lineups, week) : [];
    var bench = roster.filter(function(p){ return !p.started && names[p.teamId]; })[0];
    if(bench && bench.points >= 15){
      var b = num(bench.points);
      add([
        ['Wie neu', b + ' Punkte von ' + bench.name + ', originalverpackt. Lagen die ganze Woche auf der Bank. Nur Abholung.'],
        ['Zu verschenken', b + ' Punkte von ' + bench.name + '. Auf der Bank war es ihnen zu langweilig.'],
        ['Bank zu vermieten', 'Bequem und prominent besetzt. Letzter Gast: ' + bench.name + ' mit ' + b + ' Punkten.']
      ], names[bench.teamId]);
    }
    if(rout && rout.gap >= 30){
      var d = num(rout.gap);
      add([
        ['Abbruch und Aushub', 'Wir räumen alles weg. Referenz: ' + d + ' Punkte Vorsprung auf ' + rout.lose.name + '. Offerte gratis.'],
        ['Umzugshilfe', 'Wir tragen auch Gegner vom Platz. Zuletzt ' + rout.lose.name + ', mit ' + d + ' Punkten Vorsprung.'],
        ['Teppichklopfer', 'Wir klopfen gründlich. Letzter Kunde: ' + rout.lose.name + ', Unterschied ' + d + ' Punkte.']
      ], rout.win.name);
    }
    var last = most(games.reduce(function(l, g){ return l.concat(g.win, g.lose); }, []), function(t){ return -t.pts; });
    if(last) add([
      ['Nachhilfe gesucht', 'Fach: Punkte sammeln. Letzte Prüfung: ' + num(last.pts) + ', tiefster Wert der Woche. Geduld von Vorteil.'],
      ['Rote Laterne', 'Abzugeben, leuchtet tadellos. Kam mit ' + num(last.pts) + ' Punkten ins Haus, so wenig hatte sonst niemand.'],
      ['Starthilfe gesucht', 'Bei ' + num(last.pts) + ' Punkten war Schluss, Tiefstwert der Woche. Wer hat ein Kabel?']
    ], last.name);
    var runs = Object.keys(names).map(function(id){ return { name: names[id], n: streak(names[id], week) }; }), sad = most(runs, function(r){ return -r.n; }), hot = most(runs, function(r){ return r.n; });
    var shop = {};
    data.moves.forEach(function(t){ if(t.week === week && (t.type === 'WAIVER' || t.type === 'FREEAGENT') && /\bholt\b/.test(t.detail)) shop[t.teamId] = (shop[t.teamId] || 0) + 1; });
    var buyer = most(Object.keys(shop), function(id){ return shop[id]; });
    if(sad && sad.n <= -4) add([['Kummerkasten', -sad.n + ' Niederlagen in Folge. Wir freuen uns über jede nette Zeile.'], ['Glücksbringer gesucht', 'Zustand egal, Hauptsache wirksam. Nach ' + -sad.n + ' Niederlagen in Folge nehmen wir alles.']], sad.name);
    if(buyer && shop[buyer] >= 3 && names[buyer]) add([['Flohmarkt', shop[buyer] + ' Neuzugänge in einer Woche, der Keller platzt. Alles muss raus.'], ['Lagerraum gesucht', shop[buyer] + ' neue Spieler in einer Woche, und der Platz wird knapp.']], names[buyer]);
    if(hot && hot.n >= 4) add([['Sehenswürdigkeit', hot.n + ' Siege am Stück, täglich geöffnet. Bitte nicht berühren.'], ['Serie zu besichtigen', hot.n + ' Siege in Folge, sehr gepflegt. Kein Verkauf.']], hot.name);
    /* Zuerst jedes Team nur einmal, dann auffüllen */
    all.forEach(function(a){ if(out.length < 4 && !used[a.team]){ used[a.team] = true; out.push(a); } });
    all.forEach(function(a){ if(out.length < 4 && out.indexOf(a) < 0) out.push(a); });
    return out.length % 2 ? out.slice(0, -1) : out;
  }

  /* Bester aufgestellter Spieler, bei Gleichstand alle (wie «Spieler der Woche» in der Hall of Fame) */
  function stars(week, games){
    var names = {};
    games.forEach(function(g){ names[g.win.id] = g.win.name; names[g.lose.id] = g.lose.name; });
    var list = data.lineups && data.lineups.weeks[week] ? lineups.weekRoster(data.lineups, week).filter(function(p){ return p.started && names[p.teamId]; }) : [];
    return list.filter(function(p){ return p.points === list[0].points; }).map(function(p){ return { name: p.name, team: names[p.teamId], points: p.points }; });
  }
  function groups(week, games){
    if(week < SEMI) return [{ label: '', games: games }];
    function tier(t){ return games.filter(function(g){ return g.tier === t; }); }
    return [
      { label: week === FINAL ? 'Finale' : 'Halbfinale', games: tier('WINNERS_BRACKET') },
      { label: 'Spiel um Platz 3', games: tier('WINNERS_CONSOLATION_LADDER') },
      { label: 'Consolation Bracket', games: games.filter(function(g){ return g.tier !== 'WINNERS_BRACKET' && g.tier !== 'WINNERS_CONSOLATION_LADDER'; }) }
    ].filter(function(g){ return g.games.length; });
  }
  function dateLine(week){
    var r = shared.WEEK_DATES && shared.WEEK_DATES[week];
    return r ? r.replace(/\b0(\d)/g, '$1').replace('–', ' – ') : 'Saison ' + source.SEASON;
  }

  function image(src){
    return new Promise(function(ok){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ ok(null); }; i.src = src; });
  }
  function picture(a){
    var box = document.createElement('div');
    box.innerHTML = bilder.svg(a.pic[0], a.pic[1], '');
    return share.svgImage(box.querySelector('svg'));
  }

  function draw(week, pics, logos, games){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), turf = share.turfColor(), y;
    var lead = article(week, 'spieltag'), final = week === FINAL && games.filter(function(g){ return g.tier === 'WINNERS_BRACKET' && !g.tie; })[0];
    canvas.width = W; canvas.height = 3600; /* am Schluss auf die echte Höhe gekürzt */
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, 3600);
    function rule(top, h, color, x, w){ ctx.fillStyle = color || INK; ctx.fillRect(x == null ? PAD : x, top, w || INNER, h); }
    function text(t, x, base, font, color, align){ ctx.textAlign = align || 'left'; ctx.font = font; ctx.fillStyle = color || INK; ctx.fillText(t, x, base); }
    function lines(t, font, width){ ctx.font = font; return share.wrap(ctx, t, width).map(function(l){ return l.join(' '); }); }
    function fit(t, x, base, width, size, color, align, min){ ctx.textAlign = align || 'left'; ctx.fillStyle = color; share.fitText(ctx, t, x, base, width, size, '700 $px "Source Serif 4", Georgia, serif', min || 20); }
    function logo(name, cx, top, h){ var i = logos[name]; if(i) ctx.drawImage(i, cx - h * i.width / i.height / 2, top, h * i.width / i.height, h); }

    /* Zeitungskopf */
    text('Fantasy Playbook', W / 2, 124, bold(112), turf, 'center');
    rule(158, 7); rule(170, 2);
    text('SWISS LEAGUE', PAD, 206, mono(23));
    text('AUSGABE ' + week, W / 2, 206, mono(23), INK, 'center');
    text(dateLine(week), W - PAD, 206, mono(23), INK, 'right');
    rule(224, 2);

    /* Aufmacher über die ganze Breite */
    var kicker = week === FINAL ? 'DAS FINALE' : week === SEMI ? 'DAS HALBFINALE' : 'SPIELTAG ' + week, size = 132, head, title = lead.title.toUpperCase();
    ctx.font = anton(30);
    var kw = ctx.measureText(kicker).width + 32;
    ctx.fillStyle = RED; ctx.fillRect(PAD, 246, kw, 48); text(kicker, PAD + 16, 281, anton(30), PAPER);
    do { size -= 4; head = lines(title, anton(size), INNER); } while(size > 60 && (head.length > 2 || head.some(function(l){ return ctx.measureText(l).width > INNER; })));
    y = 300;
    head.forEach(function(l, i){ text(l, PAD, y + size * 1.1 + i * size * 1.2, anton(size)); });
    y += Math.round(head.length * size * 1.2 + 34);

    /* Linke Spalte: Bild und Text, rechte Spalte: zwei Kästen. Die Texthöhe richtet sich nach der rechten Spalte. */
    var top = y, picH = Math.round(MAIN * 9 / 16), sy = top;
    if(pics.lead) ctx.drawImage(pics.lead, PAD, top, MAIN, picH);
    function sideHead(t){ rule(sy, 5, INK, SIDE_X, SIDE); text(t.toUpperCase(), SIDE_X, sy + 46, anton(32), turf); sy += 64; }
    if(final){
      sideHead('Champion ' + source.SEASON);
      logo(final.win.name, SIDE_X + SIDE / 2, sy, 230); sy += 244;
      lines(final.win.name, bold(40), SIDE).forEach(function(l){ text(l, SIDE_X + SIDE / 2, sy + 34, bold(40), INK, 'center'); sy += 44; });
      text('holt den Champions Ring', SIDE_X + SIDE / 2, sy + 28, plain(25), SOFT, 'center'); sy += 62;
    } else {
      var best = stars(week, games).slice(0, 2);
      if(best.length){
        sideHead('Spieler der Woche');
        best.forEach(function(s, i){ logo(s.team, SIDE_X + 42 + i * 84, sy, 96); });
        text(num(best[0].points), W - PAD, sy + 78, anton(best.length > 1 ? 62 : 84), RED, 'right'); text('PUNKTE', W - PAD, sy + 106, mono(20), SOFT, 'right'); sy += 126;
        best.forEach(function(s){
          lines(s.name, bold(32), SIDE).forEach(function(l){ text(l, SIDE_X, sy + 24, bold(32)); sy += 37; });
          text(s.team, SIDE_X, sy + 20, plain(25), SOFT); sy += 46;
        });
      }
    }
    if(pics.second){
      sideHead(pics.second.label);
      ctx.drawImage(pics.second.img, SIDE_X, sy, SIDE, Math.round(SIDE * 9 / 16)); sy += Math.round(SIDE * 9 / 16) + 12;
      lines(pics.second.title, bold(31), SIDE).forEach(function(l){ text(l, SIDE_X, sy + 26, bold(31)); sy += 36; });
      sy += 8;
    }

    /* Anfang eines Artikels als Blocksatz: so viele ganze Sätze, wie in die Höhe passen, mindestens einer */
    function opening(t, width, space){
      var parts = shared.plainRefs(t).replace(/^#{2,4}\s*/gm, '').replace(/\s*\n+\s*/g, ' ').replace(/([.!?…]["“»\]]*)\s+(?=[A-ZÄÖÜ"„«])/g, '$1\u0001').split('\u0001'), set = null;
      ctx.font = BODY;
      for(var n = 1; n <= parts.length; n++){
        var next = share.justify(ctx, parts.slice(0, n).join(' '), width, 0, 0, names);
        if(set && next.length * LINE > space + LINE) break;
        set = next;
      }
      return set;
    }
    function column(set, x, base, width){
      ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = BODY;
      set.forEach(function(w, i){ share.drawLine(ctx, { words: w, x: 0, last: i === set.length - 1 }, x, base + i * LINE, width); });
    }
    var names = {}, ty = top + picH + 22, room = Math.max(sy - ty, 7 * LINE);
    shared.TEAM_NAMES.join(' ').split(' ').forEach(function(w){ names[w] = names[w + 's'] = true; });
    var set = opening(lead.text, MAIN, room);
    column(set, PAD, ty + 26, MAIN);
    var bottom = Math.max(sy, ty + set.length * LINE);
    rule(top, bottom - top, THIN, PAD + MAIN + GAP / 2 - 1, 2);
    y = bottom + 34;

    /* Resultate: alles in festen Spalten */
    function band(t){ rule(y, 6); rule(y + 11, 2); text(t, PAD, y + 62, anton(40), turf); y += 78; }
    var month = article(week, 'manager-des-monats');
    if(month){
      band(month.label.toUpperCase());
      var PW = pics.month ? 440 : 0, ph = Math.round(PW * 9 / 16), tx = PAD + (PW ? PW + 32 : 0), tw = W - PAD - tx, my = y + 4;
      text(month.winner.toUpperCase(), tx, my + 20, mono(23), RED); my += 34;
      lines(month.title, bold(38), tw).forEach(function(l){ text(l, tx, my + 32, bold(38)); my += 44; });
      my += 10;
      var praise = opening(month.text, tw, y + 4 + ph - my + 2 * LINE);
      column(praise, tx, my + 26, tw);
      /* Das Bild ist so hoch wie der Text daneben, die Seiten werden dafür beschnitten */
      var high = Math.max(ph, my + praise.length * LINE - y - 8), wide = high * 16 / 9;
      if(pics.month){
        ctx.save(); ctx.beginPath(); ctx.rect(PAD, y + 4, PW, high); ctx.clip();
        ctx.drawImage(pics.month, PAD + (PW - wide) / 2, y + 4, wide, high); ctx.restore();
      }
      y += 4 + high + 34;
    }
    band('RESULTATE');
    var ROW = 76, CELL = 118, mid = W / 2, nameW = mid - CELL - 18 - (PAD + 66);
    groups(week, games).forEach(function(g){
      if(g.label){ text(g.label.toUpperCase(), PAD, y + 24, mono(23), RED); y += 36; }
      g.games.forEach(function(m){
        logo(m.left.name, PAD + 26, y + 7, 60); logo(m.right.name, W - PAD - 26, y + 7, 60);
        fit(m.left.name, PAD + 66, y + 48, nameW, 33, m.tie || m.left === m.win ? INK : SOFT);
        fit(m.right.name, W - PAD - 66, y + 48, nameW, 33, m.tie || m.right === m.win ? INK : SOFT, 'right');
        ctx.fillStyle = turf; ctx.fillRect(mid - CELL, y + 9, CELL * 2, 56);
        ctx.fillStyle = PAPER; ctx.fillRect(mid - 1, y + 9, 2, 56);
        text(num(m.left.pts), mid - CELL / 2, y + 51, anton(37), !m.tie && m.left === m.win ? AMBER : PAPER, 'center');
        text(num(m.right.pts), mid + CELL / 2, y + 51, anton(37), !m.tie && m.right === m.win ? AMBER : PAPER, 'center');
        y += ROW; rule(y - 2, 1, THIN);
      });
      y += 12;
    });
    y += 20;

    /* Kleinanzeigen, zwei pro Zeile, gleich hoch */
    var ads = adsFor(week, games), AW = (INNER - 24) / 2, IN = 22;
    if(ads.length) band('KLEINANZEIGEN');
    for(var i = 0; i < ads.length; i += 2){
      var pair = ads.slice(i, i + 2).map(function(a){ return { a: a, t: lines(a.text, plain(26), AW - 2 * IN) }; });
      var h = 76 + Math.max(pair[0].t.length, pair[1].t.length) * 34 + 50;
      pair.forEach(function(p, k){
        var x = PAD + k * (AW + 24), dark = (i / 2 + k) % 2 === 1;
        if(dark){ ctx.fillStyle = turf; ctx.fillRect(x, y, AW, h); } else { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, AW - 3, h - 3); }
        text(p.a.title.toUpperCase(), x + IN, y + 52, anton(34), dark ? AMBER : RED);
        p.t.forEach(function(l, j){ text(l, x + IN, y + 92 + j * 34, plain(26), dark ? PAPER : INK); });
        text(p.a.team, x + AW - IN, y + h - 20, bold(26), dark ? PAPER : INK, 'right');
      });
      y += h + 24;
    }

    rule(y + 6, 2); text('ALLE ARTIKEL: ' + share.site(), PAD, y + 46, mono(22), SOFT); y += 76;
    var out = document.createElement('canvas');
    out.width = W; out.height = y; out.getContext('2d').drawImage(canvas, 0, 0);
    return out;
  }

  /* Zweite Geschichte am Rand: im Finale das Spiel um Platz 3, sonst die Transfer-Kolumne, sonst das knappste Spiel */
  function second(week, games){
    function report(g){ return g && source.articles.filter(function(a){ return a.type === 'spiel' && a.week === week && a.teams.indexOf(g.win.name) >= 0 && a.teams.indexOf(g.lose.name) >= 0; })[0]; }
    var third = week === FINAL && report(games.filter(function(g){ return g.tier === 'WINNERS_CONSOLATION_LADDER'; })[0]);
    if(third) return [third, 'Platz 3'];
    var tx = article(week, 'transfers');
    if(tx) return [tx, 'Transfers'];
    var close = report(most(games, function(g){ return -g.gap; }));
    return close ? [close, 'Krimi'] : null;
  }
  function make(week){
    var games = gamesOf(week), two = second(week, games), month = article(week, 'manager-des-monats'), logos = {}, teams = games.reduce(function(l, g){ return l.concat(g.win.name, g.lose.name); }, []);
    return Promise.all([share.ready(true), picture(article(week, 'spieltag')), two ? picture(two[0]) : null, month ? picture(month) : null].concat(teams.map(function(t){ return image(shared.teamLogoUrl(t, true)).then(function(i){ logos[t] = i; }); }))).then(function(r){
      return draw(week, { lead: r[1], second: r[2] && { img: r[2], label: two[1], title: two[0].title }, month: r[3] }, logos, games);
    });
  }
  function title(week){ return article(week, 'spieltag').title; }
  /* Für Vorlesegeräte: was auf dem Bild steht */
  function alt(week){
    var month = article(week, 'manager-des-monats');
    return 'Titelseite Woche ' + week + ': ' + title(week) + '. ' + (month ? month.label + ': ' + month.winner + ', ' + month.title + '. ' : '') + 'Resultate: ' + gamesOf(week).map(function(g){ return g.left.name + ' ' + num(g.left.pts) + ' zu ' + num(g.right.pts) + ' ' + g.right.name; }).join(', ') + '.';
  }
  window.PlaybookTitelseite = { load: load, has: has, make: make, title: title, alt: alt, ads: function(week){ return adsFor(week, gamesOf(week)); } };
})();
