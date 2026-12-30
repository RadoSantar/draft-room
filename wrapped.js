/* Fantasy Playbook – Saison-Wrapped: rechnet aus den Saisondaten die Karten eines Teams und zeichnet sie.
   Es steht nur auf einer Karte, was aus den Daten folgt; fehlt etwas, fällt die Karte weg.
   Eingebunden in wrapped.html, braucht season.js, lineups.js und share.js. */
(function(global){
  var W = 1080, H = 1350, PAD = 84;

  function cards(d, name, year){
    var S = global.PlaybookSeason, L = global.PlaybookLineups, out = [];
    var me = (d.standings || []).filter(function(t){ return t.name === name; })[0];
    if(!me) return out;
    function rec(w, l, t){ return w + '-' + l + (t ? '-' + t : ''); }
    function add(icon, kicker, big, text){ out.push({ icon: icon, kicker: kicker, big: String(big), text: text }); }
    function versus(g){ return S.num(g.my) + ' – ' + S.num(g.them) + ' gegen ' + g.opp + ' in Woche ' + g.week + '.'; }
    var all = S.teamGames(d.scoreboard), games = all.filter(function(g){ return g.team === name; });
    var over = S.isOver(d.bracket);

    add('🏈', 'Saison-Wrapped', name, 'Die Saison ' + year + ' in Zahlen.' + (over ? '' : ' Zwischenstand vor dem letzten Spieltag.'));

    var byPoints = d.standings.slice().sort(function(a, b){ return b.pointsFor - a.pointsFor; });
    var rank = byPoints.findIndex(function(t){ return t.id === me.id; }) + 1;
    add('📋', 'Bilanz der Liga-Phase', rec(me.wins, me.losses, me.ties), S.num(me.pointsFor) + ' Punkte, ' + (rank === 1 ? 'so viele wie kein anderes Team.' : 'Rang ' + rank + ' von ' + byPoints.length + ' nach Punkten.'));

    /* Bester Spieler: nur was er als Starter für dieses Team geholt hat */
    if(d.lineups){
      var pts = {}, wks = {}, names = {};
      Object.keys(d.lineups.weeks).forEach(function(w){
        L.weekRoster(d.lineups, w, me.id).forEach(function(p){
          if(!p.started) return;
          pts[p.id] = (pts[p.id] || 0) + p.points; wks[p.id] = (wks[p.id] || 0) + 1; names[p.id] = p.name;
        });
      });
      var mvp = Object.keys(pts).sort(function(a, b){ return pts[b] - pts[a]; })[0];
      if(mvp) add('⭐', 'Wertvollster Spieler', names[mvp], S.num(pts[mvp]) + ' Punkte als Starter in ' + wks[mvp] + (wks[mvp] === 1 ? ' Woche.' : ' Wochen.'));
    }

    if(games.length){
      var top = games.slice().sort(function(a, b){ return b.my - a.my; })[0];
      var better = all.filter(function(g){ return g.my > top.my; }).length;
      add('🚀', 'Beste Woche', S.num(top.my), 'Punkte in Woche ' + top.week + ' gegen ' + top.opp + '.' + (better === 0 ? ' Mehr hat diese Saison niemand geholt.' : better < 10 ? ' Platz ' + (better + 1) + ' aller Team-Wochen der Liga.' : ''));
      var wins = games.filter(function(g){ return g.my > g.them; }).sort(function(a, b){ return (b.my - b.them) - (a.my - a.them); });
      if(wins.length) add('💪', 'Höchster Sieg', '+' + S.num(wins[0].my - wins[0].them), versus(wins[0]));
      var losses = games.filter(function(g){ return g.my < g.them; }).sort(function(a, b){ return (a.them - a.my) - (b.them - b.my); });
      if(losses.length) add('💔', 'Bitterste Niederlage', '−' + S.num(losses[0].them - losses[0].my), versus(losses[0]));
    }

    var picks = S.draftReview(d.power, d.seasonStats).picks.filter(function(p){ return p.team === name && p.pos !== 'K' && p.pos !== 'DST' && p.points > 0; });
    var hit = picks.sort(function(a, b){ return b.value - a.value; })[0];
    if(hit && hit.value > 0) add('🎯', 'Bester Pick im Draft', hit.name, 'Runde ' + hit.round + '. Als ' + hit.pos + ' Nummer ' + hit.draftRank + ' gedraftet, auf Rang ' + hit.finishRank + ' gelandet.');

    var waiver = ((d.analyses && d.analyses.waiverBalance) || []).filter(function(t){ return t.teamId === me.id; })[0];
    var pickup = waiver && waiver.best && waiver.best.net > 0 && /(?:sichert sich| holt) (.+)$/.exec(waiver.best.title);
    if(pickup) add('🧲', 'Bester Zugang vom Waiver Wire', pickup[1], S.signed(waiver.best.net) + ' Punkte hat dieser Transfer gebracht.');

    if(d.lineups){
      var perfect = L.perfectSeason(d.lineups, d.scoreboard, S.REGULAR_WEEKS, {}).rows.filter(function(r){ return r.team === name; })[0];
      /* Gleiche Saisonsumme wie beim Award «Bank-Krone», also mit den Playoff-Wochen */
      var st = ((d.seasonStats || {}).teams || {})[me.id];
      if(perfect && st && st.benchGapTotal) add('🪑', 'Auf der Bank verschenkt', S.num(st.benchGapTotal), 'Punkte in ' + st.games + ' Wochen. ' + (perfect.wins === me.wins ? 'An der Anzahl Siege in der Liga-Phase hätte sich nichts geändert, wenn alle Teams immer perfekt aufgestellt hätten.' : 'Hätten alle Teams immer perfekt aufgestellt, wäre die Liga-Phase ' + rec(perfect.wins, perfect.losses, perfect.ties) + ' ausgegangen.'));
    }
    var luck = S.allPlay(d.scoreboard).filter(function(r){ return r.team === name; })[0];
    if(luck && luck.luck) add(luck.luck > 0 ? '🍀' : '😭', luck.luck > 0 ? 'Glück gehabt' : 'Pech gehabt', S.signed(luck.luck), 'Siege im Vergleich dazu, was die eigenen Punkte im Schnitt wert waren.');

    if(over){
      var place = S.placements(d.bracket)[me.id];
      var won = S.awards(d).filter(function(a){ return a.teams.indexOf(name) >= 0 && a.title !== 'Meistertitel'; }).map(function(a){ return a.title; });
      add(place === 1 ? '🏆' : '🏁', place === 1 ? 'Meistertitel ' + year : 'Endplatzierung', place === 1 ? 'Meister!' : 'Platz ' + place, won.length ? 'Awards: ' + S.joinNames(won) + '.' : 'Bis zur nächsten Saison.');
    } else add('⏳', 'Endplatzierung', 'Noch offen', 'Nach dem Finale steht hier, auf welchem Platz die Saison endet.');
    return out;
  }

  /* Vier Farbwelten im Wechsel, Text immer gut lesbar */
  function looks(){
    var css = getComputedStyle(document.documentElement);
    function v(n, f){ return css.getPropertyValue(n).trim() || f; }
    var turf = v('--turf', '#1E4638');
    return [
      { bg: turf, ink: '#F3EFE4', big: '#E9A73B', line: 'rgba(243,239,228,.14)' },
      { bg: '#E9A73B', ink: '#1d1b16', big: '#1d1b16', line: 'rgba(29,27,22,.12)' },
      { bg: '#f7f1e1', ink: '#1d1b16', big: turf, line: 'rgba(29,27,22,.09)' },
      { bg: '#8f3022', ink: '#F3EFE4', big: '#F3EFE4', line: 'rgba(243,239,228,.14)' }
    ];
  }
  function draw(canvas, card, index, count, team, year, scale){
    var P = global.PlaybookShare, ctx = canvas.getContext('2d'), look = looks()[index % 4], inner = W - 2 * PAD;
    canvas.width = W * scale; canvas.height = H * scale;
    ctx.scale(scale, scale);
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, W, H);
    /* Yard-Linien wie auf dem Feld, ganz durchgezogen nur dort, wo kein Text steht */
    ctx.fillStyle = look.line;
    for(var y = 135; y < H; y += 135){
      if(y === 135 || y === 1215) ctx.fillRect(0, y, W, 4);
      else { ctx.fillRect(0, y, 60, 4); ctx.fillRect(W - 60, y, 60, 4); }
      for(var k = 1; k < 5; k++){ ctx.fillRect(24, y + k * 27, 26, 4); ctx.fillRect(W - 50, y + k * 27, 26, 4); }
    }
    ctx.textAlign = 'left'; ctx.fillStyle = look.ink;
    P.fitText(ctx, index ? team : 'SWISS LEAGUE', PAD, 110, inner - 130, 32, '600 $px "IBM Plex Mono", monospace', 20);
    ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText((index + 1) + '/' + count, W - PAD, 110);

    ctx.textAlign = 'left'; ctx.font = '150px sans-serif'; ctx.fillText(card.icon, PAD - 6, 400);
    P.fitText(ctx, card.kicker.toUpperCase(), PAD, 510, inner, 42, '600 $px "IBM Plex Mono", monospace', 24);

    /* Grosse Zeile: so gross wie möglich, höchstens drei Zeilen */
    var size = 230, lines;
    do { size -= 6; ctx.font = size + 'px Anton, sans-serif'; lines = P.wrap(ctx, card.big.toUpperCase(), inner); }
    while(size > 70 && (lines.length * size * 1.14 > 440 || lines.some(function(l){ return ctx.measureText(l.join(' ')).width > inner; })));
    ctx.fillStyle = look.big;
    lines.forEach(function(l, i){ ctx.fillText(l.join(' '), PAD - 4, 560 + size + i * size * 1.14); });
    var end = 560 + size + (lines.length - 1) * size * 1.14;

    ctx.fillStyle = look.ink; ctx.font = '600 46px "Source Serif 4", Georgia, serif';
    P.wrap(ctx, card.text, inner).forEach(function(l, i){ ctx.fillText(l.join(' '), PAD, end + 96 + i * 62); });
    ctx.font = '700 40px "Source Serif 4", Georgia, serif'; ctx.fillText('Fantasy Playbook', PAD, H - 74);
    ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText('Saison ' + year, W - PAD, H - 76);
    return canvas;
  }

  global.PlaybookWrapped = { cards: cards, draw: draw };
})(window);
