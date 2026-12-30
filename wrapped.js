/* Fantasy Playbook – Saison-Wrapped: rechnet aus den Saisondaten die Karten eines Teams und zeichnet sie.
   Zahlen kommen immer aus den Daten; fehlt etwas, fällt die Karte weg. Die Geschichten und Kommentare
   zu den echten Ereignissen stehen in data/wrapped-story.json.
   Eingebunden in wrapped.html, braucht season.js, lineups.js und share.js. */
(function(global){
  var W = 1080, H = 1350, PAD = 84;

  /* Ausweichtexte, falls ein handgeschriebener Kommentar nicht mehr zu den Zahlen passt (z.B. nach dem letzten Spieltag). */
  var SPARE = {
    mvp: ['Einer trägt, der Rest hält das Trikot.', 'Ohne ihn wäre das hier ein kurzer Rückblick.', 'Bitte einmal kräftig auf die Schulter klopfen.'],
    best: ['An diesem Tag hättest du auch mit verbundenen Augen gewonnen gegen fast jeden.', 'So laut war es sonst nie.', 'Einrahmen, aufhängen, jedem Besuch zeigen.'],
    worst: ['Decken wir den Mantel des Schweigens darüber.', 'An manchen Tagen bleibt man besser liegen.', 'Diese Woche hat es offiziell nie gegeben.'],
    win: ['Der Gegner spricht bis heute nicht darüber.', 'Das war kein Spiel, das war eine Ansage.', 'Mitleid gab es an diesem Tag keines.'],
    loss: ['Das tut auch heute noch weh.', 'So knapp, so gemein.', 'Ein Kicker mehr oder weniger, und die Welt sähe anders aus.'],
    rival: ['Dieses Kapitel darf nächste Saison gern umgeschrieben werden.', 'Manche Gegner verfolgen einen bis in den Schlaf.', 'Rache ist fürs nächste Jahr vorgemerkt.'],
    strong: ['Hier fürchtet sich die Konkurrenz zu Recht.', 'Wenigstens darauf war Verlass.', 'Davon hätten andere gern ein Stück.'],
    weak: ['Da ist noch Luft nach oben, sehr viel Luft.', 'Eine Einladung für den nächsten Draft.', 'Darüber reden wir beim nächsten Bier.'],
    pick: ['Diesen Griff erzählst du noch deinen Enkeln.', 'Die anderen haben geschlafen, du nicht.', 'Schnäppchenjagd auf höchstem Niveau.'],
    flop: ['Am Draft-Tag sah das noch nach einer guten Idee aus.', 'Reden wir von etwas anderem.', 'Kopf hoch, das passiert den Besten.'],
    add: ['Augen auf am Waiver Wire, das zahlt sich aus.', 'Des einen Abfall, des anderen Schatz.', 'Ein Griff mit Fingerspitzengefühl.'],
    regret: ['Der Umtausch ist leider ausgeschlossen.', 'Nicht jeder Transfer ist eine Liebesgeschichte.', 'Der Waiver Wire nimmt, der Waiver Wire gibt.'],
    bench: ['Er sass bequem, du eher nicht.', 'Die teuerste Sitzgelegenheit der Saison.', 'Von da aus zählt es leider nicht.'],
    blown: ['Die Punkte waren da, nur am falschen Ort.', 'Hinterher ist man immer schlauer.', 'Die Bank bedankt sich für die gute Verpflegung.'],
    moves: ['Stillstand sieht anders aus.', 'Der Drucker für die Trikotnamen läuft heiss.', 'Ein Kader ist schliesslich kein Museum.'],
    calm: ['Vertrauen ist auch eine Strategie.', 'Wer nicht rennt, stolpert auch nicht.', 'Ruhe im Karton, Ruhe im Kader.'],
    lucky: ['Danke an den Spielplan, Blumen bitte direkt dorthin.', 'Auch Glück muss man erst einmal haben.', 'Das Kleeblatt bleibt am besten im Portemonnaie.'],
    unlucky: ['Der Spielplan hatte offenbar etwas gegen dich.', 'Beschwerden bitte direkt an die Football-Götter.', 'Irgendwo lacht gerade eine schwarze Katze.'],
    even: ['Gerechter geht es nicht. Ausreden sind damit gestrichen.', 'Kein Glück, kein Pech, nur du.']
  };
  var POS = { QB: 'Quarterback', RB: 'Running Backs', WR: 'Wide Receiver', TE: 'Tight Ends', K: 'Kicker', DST: 'Defense' };

  /* story = data/wrapped-story.json. Ein Kommentar dort gilt nur zusammen mit dem Schlüssel, zu dem er geschrieben wurde. */
  function cards(d, name, year, story){
    var S = global.PlaybookSeason, L = global.PlaybookLineups, out = [];
    var me = (d.standings || []).filter(function(t){ return t.name === name; })[0];
    if(!me) return out;
    var tale = (story && story.season === year && story.teams && story.teams[name]) || {}, notes = tale.notes || {}, seed = 0;
    for(var c = 0; c < name.length; c++) seed += name.charCodeAt(c);
    function rec(w, l, t){ return w + '-' + l + (t ? '-' + t : ''); }
    function add(id, icon, kicker, big, fact, text){ out.push({ id: id, icon: icon, kicker: kicker, big: String(big), fact: fact || '', text: text || '' }); }
    function spare(kind){ var v = SPARE[kind]; return v[(seed + kind.length) % v.length]; }
    function say(kind, key){ return notes[kind] && notes[kind][0] === String(key) ? notes[kind][1] : spare(kind); }
    function chapter(i){ var k = (tale.chapters || [])[i]; if(k) add('chapter' + (i + 1), k[0], 'Kapitel ' + (i + 1), k[1], '', k[2]); }
    function versus(g){ return S.num(g.my) + ' – ' + S.num(g.them) + ' gegen ' + g.opp + ' in Woche ' + g.week + '.'; }
    function weeks(n){ return n + (n === 1 ? ' Woche' : ' Wochen'); }
    function byGap(a, b){ return (b.my - b.them) - (a.my - a.them); }

    var all = S.teamGames(d.scoreboard), games = all.filter(function(g){ return g.team === name; });
    var over = S.isOver(d.bracket), played = games.length;
    var byPoints = d.standings.slice().sort(function(a, b){ return b.pointsFor - a.pointsFor; });
    var rank = byPoints.findIndex(function(t){ return t.id === me.id; }) + 1;

    /* Alles aus den damaligen Aufstellungen, Spieler zählen nur als Starter für dieses Team */
    var stars = [], used = 0, blown = 0, seat = null;
    if(d.lineups){
      var by = {};
      games.forEach(function(g){
        if(!d.lineups.weeks[g.week]) return;
        var roster = L.weekRoster(d.lineups, g.week, me.id);
        roster.forEach(function(p){
          if(!p.started){ if(!seat || p.points > seat.points) seat = { name: p.name, pos: p.pos, points: p.points, game: g, roster: roster }; return; }
          var r = by[p.id] = by[p.id] || { name: p.name, points: 0, weeks: 0 };
          r.points += p.points; r.weeks++;
        });
        if(g.my < g.them && L.best(d.lineups, g.week, me.id).total > g.them) blown++;
      });
      stars = Object.keys(by).map(function(id){ return by[id]; }).sort(function(a, b){ return b.points - a.points; });
      used = stars.length;
    }

    add('intro', '🏈', 'Saison-Wrapped ' + year, name, '', 'Deine Saison in Karten. Alles ist wirklich passiert, auch wenn du manches lieber vergessen würdest.' + (over ? '' : ' Zwischenstand vor dem letzten Spieltag.'));
    add('record', '📋', 'Bilanz der Liga-Phase', rec(me.wins, me.losses, me.ties), S.num(me.pointsFor) + ' Punkte, ' + (rank === 1 ? 'so viele wie kein anderes Team.' : 'Rang ' + rank + ' von ' + byPoints.length + ' nach Punkten.'),
      me.wins > 9 ? 'Das liest sich gut. Lies es ruhig noch einmal.' : me.wins > 6 ? 'Mal Held, mal Mitläufer. Langweilig war es nie.' : 'Zahlen können grausam sein. Diese hier haben es besonders gut geübt.');
    if(tale.type) add('type', '🃏', 'Dein Saison-Typ', tale.type[0], '', tale.type[1]);
    chapter(0);

    var mvp = stars[0];
    if(mvp) add('mvp', '⭐', 'Wertvollster Spieler', mvp.name, S.num(mvp.points) + ' Punkte als Starter in ' + weeks(mvp.weeks) + '.', say('mvp', mvp.name));

    if(played){
      var sorted = games.slice().sort(function(a, b){ return b.my - a.my; }), top = sorted[0], low = sorted[played - 1];
      var better = all.filter(function(g){ return g.my > top.my; }).length;
      add('best', '🚀', 'Beste Woche', S.num(top.my), 'Punkte in Woche ' + top.week + ' gegen ' + top.opp + '.' + (better === 0 ? ' Mehr hat diese Saison niemand geholt.' : better < 10 ? ' Platz ' + (better + 1) + ' aller Team-Wochen der Liga.' : ''), say('best', top.week));
      add('worst', '🕳️', 'Schlechteste Woche', S.num(low.my), 'Punkte in Woche ' + low.week + ' gegen ' + low.opp + '.', say('worst', low.week));
      var wins = games.filter(function(g){ return g.my > g.them; }).sort(byGap), losses = games.filter(function(g){ return g.my < g.them; }).sort(byGap);
      if(wins.length) add('win', '💪', 'Höchster Sieg', '+' + S.num(wins[0].my - wins[0].them), versus(wins[0]), say('win', wins[0].week));
      if(losses.length) add('loss', '💔', 'Knappste Niederlage', '−' + S.num(losses[0].them - losses[0].my), versus(losses[0]), say('loss', losses[0].week));
      chapter(1);

      var opp = {};
      games.forEach(function(g){
        var r = opp[g.opp] = opp[g.opp] || { name: g.opp, w: 0, l: 0, gap: 0 };
        if(g.my > g.them) r.w++; else if(g.my < g.them) r.l++;
        r.gap += g.my - g.them;
      });
      var fear = Object.keys(opp).map(function(k){ return opp[k]; }).sort(function(a, b){ return (a.w - a.l) - (b.w - b.l) || b.l - a.l || a.gap - b.gap; })[0];
      if(fear.l > fear.w) add('rival', '👹', 'Angstgegner', fear.name, 'Bilanz ' + fear.w + ':' + fear.l + ', total ' + S.signed(fear.gap) + ' Punkte.', say('rival', fear.name + ' ' + fear.w + ':' + fear.l));
    }

    /* Rang jeder Position im Schnitt pro Woche */
    var teams = (d.seasonStats && d.seasonStats.teams) || {}, mine = teams[me.id];
    if(mine && mine.positions){
      var avg = function(t, pos){ var p = t.positions && t.positions[pos]; return p && p.games ? p.total / p.games : 0; };
      var ranks = Object.keys(POS).filter(function(pos){ return mine.positions[pos]; }).map(function(pos){
        var v = avg(mine, pos);
        return { pos: pos, avg: v, rank: Object.keys(teams).filter(function(id){ return avg(teams[id], pos) > v; }).length + 1 };
      }).sort(function(a, b){ return a.rank - b.rank; });
      var line = function(r){ return 'Rang ' + r.rank + ' von ' + Object.keys(teams).length + ' in der Liga, ' + S.num(r.avg) + ' Punkte pro Woche.'; };
      /* Bei Gleichstand die Position, zu der ein Kommentar geschrieben ist */
      var pickPos = function(kind, end){ var tied = ranks.filter(function(r){ return r.rank === end.rank; }); return tied.filter(function(r){ return notes[kind] && notes[kind][0] === r.pos + r.rank; })[0] || end; };
      var hi = ranks.length && pickPos('strong', ranks[0]), lo = ranks.length && pickPos('weak', ranks[ranks.length - 1]);
      if(hi && hi.rank !== lo.rank){
        add('strong', '💎', 'Dein Prunkstück', POS[hi.pos], line(hi), say('strong', hi.pos + hi.rank));
        add('weak', '🚧', 'Deine Baustelle', POS[lo.pos], line(lo), say('weak', lo.pos + lo.rank));
      }
    }

    var picks = S.draftReview(d.power, d.seasonStats).picks.filter(function(p){ return p.team === name && p.pos !== 'K' && p.pos !== 'DST'; }).sort(function(a, b){ return b.value - a.value; });
    function drafted(p){ return 'Runde ' + p.round + '. Als ' + p.pos + ' Nummer ' + p.draftRank + ' gedraftet, auf Rang ' + p.finishRank + ' gelandet.'; }
    var hit = picks[0], miss = picks.filter(function(p){ return p.round <= 8 && p.value < 0; }).pop();
    if(hit && hit.value > 0) add('pick', '🎯', 'Bester Pick im Draft', hit.name, drafted(hit), say('pick', hit.name));
    if(miss) add('flop', '💸', 'Fehlgriff im Draft', miss.name, drafted(miss), say('flop', miss.name));

    var waiver = ((d.analyses && d.analyses.waiverBalance) || []).filter(function(t){ return t.teamId === me.id; })[0];
    function gained(m){ var x = m && /(?:sichert sich| holt) (.+)$/.exec(m.title); return x && x[1]; }
    var good = waiver && waiver.best && waiver.best.net > 0 && gained(waiver.best), bad = waiver && waiver.worst && gained(waiver.worst);
    if(good) add('add', '🧲', 'Bester Zugang', good, S.signed(waiver.best.net) + ' Punkte hat dieser Transfer gebracht.', say('add', good));
    if(bad && bad !== good) add('regret', '🙈', waiver.worst.net < 0 ? 'Transfer zum Vergessen' : 'Schwächster Zugang', bad, S.signed(waiver.worst.net) + ' Punkte hat dieser Transfer ' + (waiver.worst.net < 0 ? 'gekostet.' : 'gebracht.'), say('regret', bad));
    if(used) add('moves', '🎠', 'Kader-Karussell', used, 'verschiedene Spieler standen in ' + weeks(played) + ' in deiner Startaufstellung.', spare(used >= 32 ? 'moves' : 'calm'));

    if(seat){
      var starter = seat.roster.filter(function(p){ return p.started && p.pos === seat.pos; }), only = starter.length === 1 ? starter[0] : null;
      add('bench', '🛋️', 'Teuerster Bankplatz', seat.name, S.num(seat.points) + ' Punkte auf der Bank in Woche ' + seat.game.week + '.' + (only ? ' ' + only.name + ' spielte und holte ' + S.num(only.points) + '.' : ''), say('bench', seat.name + ' ' + seat.game.week));
    }
    /* Gleiche Saisonsumme wie beim Award «Bank-Krone», also mit den Playoff-Wochen */
    if(mine && mine.benchGapTotal) add('blown', '🪑', 'Auf der Bank verschenkt', S.num(mine.benchGapTotal), 'Punkte in ' + weeks(mine.games) + '.' + (blown ? ' ' + (blown === 1 ? 'Eine Niederlage wäre' : blown + ' Niederlagen wären') + ' mit der besten Aufstellung ein Sieg gewesen.' : ''), say('blown', blown));

    var luck = S.allPlay(d.scoreboard).filter(function(r){ return r.team === name; })[0];
    if(luck) add('luck', luck.luck > 0 ? '🍀' : luck.luck < 0 ? '🐈‍⬛' : '⚖️', luck.luck > 0 ? 'Glück gehabt' : luck.luck < 0 ? 'Pech gehabt' : 'Ausgleichende Gerechtigkeit', S.signed(luck.luck), 'Siege im Vergleich dazu, was deine Punkte im Schnitt wert waren.', spare(luck.luck > 0 ? 'lucky' : luck.luck < 0 ? 'unlucky' : 'even'));
    chapter(2);

    var place = S.placements(d.bracket)[me.id], champion = over && place === 1;
    if(over){
      var won = S.awards(d).filter(function(a){ return a.teams.indexOf(name) >= 0 && a.title !== 'Meistertitel'; }).map(function(a){ return a.title; });
      if(won.length) add('awards', '🎖️', won.length === 1 ? 'Dein Award' : 'Deine Awards', won.length, S.joinNames(won) + '.', 'Bitte einen Platz im Regal freiräumen.');
      var last = games.filter(function(g){ return g.week === 17; })[0];
      add('end', champion ? '🏆' : '🏁', champion ? 'Meistertitel ' + year : 'Endplatzierung', champion ? 'Meister!' : 'Platz ' + place, last ? 'Woche 17: ' + S.num(last.my) + ' – ' + S.num(last.them) + ' gegen ' + last.opp + '.' : '',
        tale.end && last && last.my !== last.them ? tale.end[last.my > last.them ? 0 : 1] : 'Bis zur nächsten Saison.');
    } else add('end', '⏳', 'Das letzte Kapitel', 'Fortsetzung folgt', '', 'Woche 17 schreibt das Ende. Danach steht hier, auf welchem Platz deine Saison endet.');

    out.push({ id: 'summary', icon: '', kicker: 'Saison ' + year + ' auf einen Blick', big: name, fact: '', text: '',
      stars: stars.slice(0, 5).map(function(p){ return [p.name, S.num(p.points)]; }),
      stats: [['Bilanz', rec(me.wins, me.losses, me.ties)], ['Punkte', S.num(me.pointsFor)], ['Beste Woche', played ? S.num(top.my) : '–'], over ? ['Endplatz', String(place)] : ['Saison-Typ', tale.type ? tale.type[0] : '–']] });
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
  function ease(x){ x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); }

  /* Schriftgrössen und Umbrüche einer Karte: einmal rechnen, dann für jedes Bild der Animation verwenden */
  function plan(ctx, card){
    if(card.plan) return card.plan;
    var P = global.PlaybookShare, inner = W - 2 * PAD, size = 214, lines, list = !!card.stars;
    do { size -= 6; ctx.font = size + 'px Anton, sans-serif'; lines = P.wrap(ctx, card.big.toUpperCase(), inner); }
    while(size > 60 && (lines.length * size * 1.14 > (list ? 170 : 330) || lines.some(function(l){ return ctx.measureText(l.join(' ')).width > inner; })));
    var top = list ? 250 : 430, end = top + size + (lines.length - 1) * size * 1.14, text = 54, fact, body, room = H - 150;
    do {
      text -= 2;
      ctx.font = '600 ' + (text - 6) + 'px "Source Serif 4", Georgia, serif'; fact = card.fact ? P.wrap(ctx, card.fact, inner) : [];
      ctx.font = '600 ' + text + 'px "Source Serif 4", Georgia, serif'; body = card.text ? P.wrap(ctx, card.text, inner) : [];
    } while(text > 32 && end + 96 + fact.length * (text - 6) * 1.3 + (fact.length && body.length ? 34 : 0) + (body.length - 1) * text * 1.32 > room);
    return card.plan = { size: size, lines: lines, top: top, end: end, text: text, fact: fact, body: body };
  }

  /* t = Fortschritt der Einblendung von 0 bis 1; ohne t kommt die fertige Karte. Während der Einblendung
     bleibt rechts die vorige Karte stehen, bis die neue Farbe darübergewischt ist. */
  function draw(canvas, card, index, count, team, year, scale, t){
    var P = global.PlaybookShare, ctx = canvas.getContext('2d'), look = looks()[index % 4], inner = W - 2 * PAD;
    if(t == null) t = 1;
    if(canvas.width !== Math.round(W * scale)){ canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1; ctx.save();
    if(t < 0.22){ ctx.beginPath(); ctx.rect(0, 0, W * ease(t / 0.22), H); ctx.clip(); }
    var p = plan(ctx, card);
    /* Zeigt etwas ab dem Zeitpunkt from, von leicht unten eingeblendet */
    function reveal(from, paint, dy){
      var k = ease((t - from) / 0.28);
      if(k <= 0) return;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * (dy == null ? 46 : dy)); paint(k); ctx.restore();
    }
    ctx.fillStyle = look.bg; ctx.fillRect(0, 0, W, H);
    /* Yard-Linien wie auf dem Feld, ganz durchgezogen nur dort, wo kein Text steht */
    ctx.fillStyle = look.line;
    for(var y = 135; y < H; y += 135){
      if(y === 135 || y === 1215) ctx.fillRect(0, y, W, 4);
      else { ctx.fillRect(0, y, 60, 4); ctx.fillRect(W - 60, y, 60, 4); }
      for(var k = 1; k < 5; k++){ ctx.fillRect(24, y + k * 27, 26, 4); ctx.fillRect(W - 50, y + k * 27, 26, 4); }
    }
    ctx.textAlign = 'left'; ctx.fillStyle = look.ink;
    P.fitText(ctx, index && !card.stars ? team : 'SWISS LEAGUE', PAD, 110, inner - 130, 32, '600 $px "IBM Plex Mono", monospace', 20);
    ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText((index + 1) + '/' + count, W - PAD, 110);
    ctx.textAlign = 'left';

    if(card.icon) reveal(0.1, function(k){
      ctx.translate(PAD + 60, 250); ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); ctx.rotate((1 - k) * -0.5);
      ctx.fillStyle = look.ink; ctx.font = '130px sans-serif'; ctx.fillText(card.icon, -66, 46);
    }, 0);
    reveal(0.18, function(){ ctx.fillStyle = look.ink; P.fitText(ctx, card.kicker.toUpperCase(), PAD, card.stars ? 220 : 396, inner, 40, '600 $px "IBM Plex Mono", monospace', 24); });

    /* Zahlen zählen hoch, Wörter gleiten Zeile für Zeile herein */
    var number = /^([+−]?)(\d+)(\.\d)?$/.exec(card.big);
    p.lines.forEach(function(l, i){
      reveal(0.24 + i * 0.07, function(){
        var show = l.join(' ');
        if(number && t < 0.8){
          var v = parseFloat(number[2] + (number[3] || '')) * ease((t - 0.24) / 0.56);
          show = number[1] + (number[3] ? v.toFixed(1) : Math.round(v));
        }
        ctx.fillStyle = look.big; ctx.font = p.size + 'px Anton, sans-serif'; ctx.fillText(show, PAD - 4, p.top + p.size + i * p.size * 1.14);
      });
    });

    if(card.stars) table(ctx, card, p, look, reveal);
    else {
      var at = p.end + 96;
      p.fact.forEach(function(l, i){
        reveal(0.42 + i * 0.03, function(){ ctx.globalAlpha *= 0.82; ctx.fillStyle = look.ink; ctx.font = '600 ' + (p.text - 6) + 'px "Source Serif 4", Georgia, serif'; ctx.fillText(l.join(' '), PAD, at + i * (p.text - 6) * 1.3); });
      });
      if(p.fact.length) at += p.fact.length * (p.text - 6) * 1.3 + 34;
      p.body.forEach(function(l, i){
        reveal(0.52 + i * 0.03, function(){ ctx.fillStyle = look.ink; ctx.font = '600 ' + p.text + 'px "Source Serif 4", Georgia, serif'; ctx.fillText(l.join(' '), PAD, at + i * p.text * 1.32); });
      });
    }
    ctx.fillStyle = look.ink; ctx.font = '700 40px "Source Serif 4", Georgia, serif'; ctx.fillText('Fantasy Playbook', PAD, H - 74);
    ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText('Saison ' + year, W - PAD, H - 76);
    ctx.restore();
    return canvas;
  }
  /* Schlusskarte: die fünf besten Spieler und vier Kennzahlen */
  function table(ctx, card, p, look, reveal){
    var P = global.PlaybookShare, y = p.end + 80, inner = W - 2 * PAD;
    reveal(0.36, function(){ ctx.fillStyle = look.ink; ctx.font = '600 30px "IBM Plex Mono", monospace'; ctx.fillText('DEINE BESTEN STARTER', PAD, y); });
    card.stars.forEach(function(s, i){
      reveal(0.4 + i * 0.05, function(){
        var at = y + 66 + i * 66;
        ctx.fillStyle = look.big; ctx.font = '600 34px "IBM Plex Mono", monospace'; ctx.fillText(String(i + 1), PAD, at);
        ctx.fillStyle = look.ink; P.fitText(ctx, s[0], PAD + 54, at, inner - 230, 46, '700 $px "Source Serif 4", Georgia, serif', 28);
        ctx.textAlign = 'right'; ctx.font = '600 38px "IBM Plex Mono", monospace'; ctx.fillText(s[1], W - PAD, at); ctx.textAlign = 'left';
      });
    });
    card.stats.forEach(function(s, i){
      reveal(0.62 + i * 0.04, function(){
        var x = PAD + (i % 2) * (inner / 2 + 12), at = 910 + (i >> 1) * 150;
        ctx.fillStyle = look.ink; ctx.font = '600 28px "IBM Plex Mono", monospace'; ctx.fillText(s[0].toUpperCase(), x, at);
        ctx.fillStyle = look.big; P.fitText(ctx, s[1].toUpperCase(), x, at + 80, inner / 2 - 20, 68, '$px Anton, sans-serif', 24);
      });
    });
  }

  global.PlaybookWrapped = { cards: cards, draw: draw };
})(window);
