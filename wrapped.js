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
    bench: ['Er sass bequem, du eher nicht.', 'Die teuerste Sitzgelegenheit der Saison.', 'Von da aus zählt es leider nicht.'],
    totw: ['Ein Stammplatz auf der grossen Bühne.', 'Applaus, Blumen, Konfetti. Das volle Programm.', 'Die Ligaspitze kennt eure Trikots inzwischen auswendig.'],
    peak: ['Oben gibt es Kuchen und die beste Aussicht der Liga.', 'Picknick auspacken, du hast es dir verdient.', 'Und das alles ohne Seilbahn.']
  };
  var POS = { QB: 'Quarterback', RB: 'Running Backs', WR: 'Wide Receiver', TE: 'Tight Ends', K: 'Kicker', DST: 'Defense' };

  /* Schweizer Gipfel für den Höhenmeter-Vergleich, von hoch nach tief */
  var PEAKS = [['Titlis', 3238], ['Gornergrat', 3089], ['Schilthorn', 2970], ['Faulhorn', 2681], ['Säntis', 2502], ['Lauberhorn', 2472], ['Niesen', 2362], ['Stockhorn', 2190], ['Pilatus', 2128], ['Rigi', 1797]];

  /* Welche Liga-Bestmarken früherer Saisons in dieser Saison gefallen sind, in der Reihenfolge der Wochen.
     Jeder Rekord: { kind, week, team, player, points, before, beforeTeam }; der letzte je Art gilt heute. */
  function records(d, year){
    var S = global.PlaybookSeason, L = global.PlaybookLineups, hall = (d.history && d.history.hallOfFame) || {}, out = [], old = {}, names = {}, over = [];
    (d.standings || []).forEach(function(t){ names[t.id] = t.name; });
    function mark(key){ return (hall[key] || []).filter(function(x){ return x.year < year; }).sort(function(a, b){ return b.points - a.points; })[0]; }
    var team = old.week = mark('mostTeamPointsWeek'), player = old.player = mark('mostPlayerPointsWeek');
    old.season = mark('mostTeamPointsSeason');
    function hit(kind, now, before, start){
      if(now.points <= start.points) return before;
      over.push({ kind: kind, team: now.team, player: now.player, points: now.points, week: now.week });
      if(now.points <= before.points) return before;
      out.push({ kind: kind, week: now.week, team: now.team, player: now.player, points: now.points, before: before.points, beforeTeam: before.team });
      return now;
    }
    var games = S.teamGames(d.scoreboard).sort(function(a, b){ return a.week - b.week || b.my - a.my; });
    if(team) games.forEach(function(g){ team = hit('week', { team: g.team, points: g.my, week: g.week }, team, old.week); });
    if(player && d.lineups) Object.keys(d.lineups.weeks).map(Number).sort(function(a, b){ return a - b; }).forEach(function(w){
      L.weekRoster(d.lineups, w).forEach(function(p){ if(p.started) player = hit('player', { team: names[p.teamId], player: p.name, points: p.points, week: w }, player, old.player); });
    });
    /* Punkte der Saison: nur die Liga-Phase, so führt sie auch die Hall of Fame */
    if(old.season && (d.standings || []).every(function(t){ return t.wins + t.losses + (t.ties || 0) >= S.REGULAR_WEEKS; })){
      var season = old.season;
      d.standings.slice().sort(function(a, b){ return b.pointsFor - a.pointsFor; }).forEach(function(t){ season = hit('season', { team: t.name, points: t.pointsFor }, season, old.season); });
    }
    return { broken: out, over: over, old: old };
  }

  /* Kleine Honorierungen: Rangliste über alle Teams je Titel. Nur Erfreuliches, Rang 1 bis 3 zählt. */
  function honours(d, name){
    var S = global.PlaybookSeason, L = global.PlaybookLineups, pool = {}, order = [];
    if(!d.lineups) return [];
    function put(title, team, value, show, sub){
      if(!pool[title]){ pool[title] = []; order.push(title); }
      pool[title].push({ team: team, value: value, show: show, sub: sub });
    }
    var games = S.teamGames(d.scoreboard).sort(function(a, b){ return a.week - b.week; }), stats = (d.seasonStats && d.seasonStats.teams) || {};
    d.standings.forEach(function(t){
      var my = games.filter(function(g){ return g.team === t.name; }), run = 0, serie = 0, close = 0, bench = 0, rockets = 0, used = {}, top = {};
      if(my.length < 6) return;
      my.forEach(function(g){
        run = g.my > g.them ? run + 1 : 0; serie = Math.max(serie, run);
        if(g.my > g.them && g.my - g.them <= 10) close++;
        L.weekRoster(d.lineups, g.week, t.id).forEach(function(p){
          if(!p.started){ bench += p.points; return; }
          used[p.id] = 1;
          if(p.points >= 30) rockets++;
          if(!top[p.pos] || p.points > top[p.pos].points) top[p.pos] = { name: p.name, points: p.points, week: g.week };
        });
      });
      function sum(list){ return list.reduce(function(s, g){ return s + g.my; }, 0); }
      var mean = sum(my) / my.length, spread = Math.sqrt(my.reduce(function(s, g){ return s + Math.pow(g.my - mean, 2); }, 0) / my.length);
      var low = my.slice().sort(function(a, b){ return a.my - b.my; })[0], against = my.reduce(function(s, g){ return s + g.them; }, 0), late = (sum(my.slice(-5)) - sum(my.slice(0, 5))) / 5, n = Object.keys(used).length;
      [['RB', 'Laufwunder'], ['WR', 'Fangmaschine'], ['TE', 'Riese des Tages'], ['QB', 'Kanonenarm'], ['K', 'Goldener Fuss'], ['DST', 'Betonmauer']].forEach(function(x){
        var p = top[x[0]];
        if(p) put(x[1], t.name, p.points, S.num(p.points), p.name + ', Woche ' + p.week);
      });
      if(stats[t.id]) put('Favoritenschreck', t.name, stats[t.id].upsetWins || 0, stats[t.id].upsetWins || 0, 'Siege als Aussenseiter');
      if(late > 0) put('Spätzünder', t.name, late, S.signed(late), 'Punkte pro Woche, Schluss gegen Start');
      put('Raketenbasis', t.name, rockets, rockets, 'Auftritte mit 30 oder mehr Punkten');
      put('Lauf des Jahres', t.name, serie, serie, 'Siege am Stück');
      spread = Math.round(spread * 10) / 10;
      put('Schweizer Uhrwerk', t.name, -spread, '±' + S.num(spread), 'kleinste Schwankung von Woche zu Woche');
      put('Achterbahn-Ticket', t.name, spread, '±' + S.num(spread), 'grösste Schwankung, nie langweilig');
      put('Sicherheitsnetz', t.name, low.my, S.num(low.my), 'selbst in der schwächsten Woche');
      put('Treue Seele', t.name, -n, n, 'Spieler genügten für die ganze Saison');
      put('Grösste Garderobe', t.name, n, n, 'verschiedene Spieler aufgestellt');
      put('Krimi-Nerven', t.name, close, close, 'Siege mit höchstens 10 Punkten Vorsprung');
      put('Schatzkammer', t.name, bench, S.num(bench), 'Punkte in Reserve auf der Bank');
      put('Dickes Fell', t.name, against, S.num(against), 'Gegenpunkte tapfer weggesteckt');
      put('Sofort hellwach', t.name, my[0].my, S.num(my[0].my), 'Punkte gleich am ersten Spieltag');
      [['WR', 'Lufthoheit', 'Punkte aller Wide Receiver'], ['RB', 'Laufkultur', 'Punkte aller Running Backs']].forEach(function(x){
        var p = stats[t.id] && stats[t.id].positions[x[0]];
        if(p) put(x[1], t.name, p.total, S.num(p.total), x[2]);
      });
      put('Blitzstart', t.name, sum(my.slice(0, 3)), S.num(sum(my.slice(0, 3))), 'Punkte in den ersten drei Wochen');
    });
    var won = [];
    order.forEach(function(title, i){
      var me = pool[title].filter(function(x){ return x.team === name; })[0];
      if(!me || !me.value) return;
      var rank = pool[title].filter(function(x){ return x.value > me.value; }).length + 1, tied = pool[title].filter(function(x){ return x.value === me.value; }).length;
      if(rank <= 3 && rank + tied <= 5) won.push({ rank: rank, i: i, row: [['🥇', '🥈', '🥉'][rank - 1] + ' ' + title, String(me.show), me.sub] });
    });
    return won.sort(function(a, b){ return a.rank - b.rank || a.i - b.i; }).slice(0, 5).map(function(x){ return x.row; });
  }

  /* story = data/wrapped-story.json. Ein Kommentar dort gilt nur zusammen mit dem Schlüssel, zu dem er geschrieben wurde. */
  function cards(d, name, year, story){
    var S = global.PlaybookSeason, L = global.PlaybookLineups, out = [];
    var me = (d.standings || []).filter(function(t){ return t.name === name; })[0];
    if(!me) return out;
    var tale = (story && story.season === year && story.teams && story.teams[name]) || {}, notes = tale.notes || {}, seed = 0;
    for(var c = 0; c < name.length; c++) seed += name.charCodeAt(c);
    function rec(w, l, t){ return w + '-' + l + (t ? '-' + t : ''); }
    function add(id, icon, kicker, big, fact, text){ out.push({ id: id, icon: icon, kicker: kicker, big: String(big), fact: fact || '', text: text || '' }); }
    function list(id, kicker, big, rows){ out.push({ id: id, icon: '', kicker: kicker, big: big, fact: '', text: '', rows: rows }); }
    function spare(kind){ var v = SPARE[kind]; return v[(seed + kind.length) % v.length]; }
    function say(kind, key){ return notes[kind] && notes[kind][0] === String(key) ? notes[kind][1] : spare(kind); }
    function chapter(i){ var k = (tale.chapters || [])[i]; if(k) add('chapter' + (i + 1), k[0], 'Kapitel ' + (i + 1), k[1], '', k[2]); }
    function versus(g){ return 'Woche ' + g.week + ' gegen ' + g.opp + ', ' + S.num(g.my) + ' – ' + S.num(g.them); }
    function weeks(n){ return n + (n === 1 ? ' Woche' : ' Wochen'); }
    function byGap(a, b){ return (b.my - b.them) - (a.my - a.them); }

    var all = S.teamGames(d.scoreboard), games = all.filter(function(g){ return g.team === name; });
    var over = S.isOver(d.bracket), played = games.length;
    var byPoints = d.standings.slice().sort(function(a, b){ return b.pointsFor - a.pointsFor; });
    var rank = byPoints.findIndex(function(t){ return t.id === me.id; }) + 1;

    /* Alles aus den damaligen Aufstellungen, Spieler zählen nur als Starter für dieses Team */
    var stars = [], used = 0, seat = null, rockets = 0, honour = {};
    if(d.lineups){
      var by = {};
      games.forEach(function(g){
        if(!d.lineups.weeks[g.week]) return;
        var roster = L.weekRoster(d.lineups, g.week, me.id);
        roster.forEach(function(p){
          if(!p.started){ if(!seat || p.points > seat.points) seat = { name: p.name, pos: p.pos, points: p.points, game: g, roster: roster }; return; }
          var r = by[p.id] = by[p.id] || { name: p.name, points: 0, weeks: 0 };
          r.points += p.points; r.weeks++;
          if(p.points >= 30) rockets++;
        });
        L.best(d.lineups, g.week).rows.forEach(function(r){
          if(!r.p) return;
          var h = honour[r.p.teamId] = honour[r.p.teamId] || { count: 0, by: {} }, x = h.by[r.p.name] = h.by[r.p.name] || { name: r.p.name, n: 0, points: 0 };
          h.count++; x.n++; x.points += r.p.points;
        });
      });
      stars = Object.keys(by).map(function(id){ return by[id]; }).sort(function(a, b){ return b.points - a.points; });
      used = stars.length;
    }

    add('intro', '🏈', 'Saison-Wrapped ' + year, name, '', 'Deine Saison in Karten. Alles ist wirklich passiert, auch wenn du manches lieber vergessen würdest.' + (over ? '' : ' Zwischenstand vor dem letzten Spieltag.'));
    var basics = rec(me.wins, me.losses, me.ties) + ' in der Liga-Phase, ' + S.num(me.pointsFor) + ' Punkte, Rang ' + rank + ' von ' + byPoints.length + ' nach Punkten.';
    if(tale.type) add('type', '🃏', 'Dein Saison-Typ', tale.type[0], basics, tale.type[1]);
    else add('type', '📋', 'Bilanz der Liga-Phase', rec(me.wins, me.losses, me.ties), basics);
    chapter(0);

    var mvp = stars[0];
    if(mvp) add('mvp', '⭐', 'Wertvollster Spieler', mvp.name, S.num(mvp.points) + ' Punkte als Starter in ' + weeks(mvp.weeks) + '.', say('mvp', mvp.name));
    var elite = honour[me.id];
    if(elite){
      var regular = Object.keys(elite.by).map(function(k){ return elite.by[k]; }).sort(function(a, b){ return b.n - a.n || b.points - a.points; })[0];
      var ahead = Object.keys(honour).filter(function(id){ return honour[id].count > elite.count; }).length;
      add('totw', '🏅', 'Im Team der Woche', elite.count, (elite.count === 1 ? 'Nomination' : 'Nominationen') + ' in ' + weeks(played) + '.' + (ahead === 0 ? ' Mehr hat niemand in der Liga.' : ahead < 3 ? ' Platz ' + (ahead + 1) + ' in der Liga.' : '') + (regular.n > 1 ? ' Am häufigsten dabei: ' + regular.name + ', ' + regular.n + '-mal.' : '') + (rockets > 1 ? ' Dazu ' + rockets + ' Auftritte mit 30 oder mehr Punkten.' : ''), say('totw', regular.name));
    }

    if(played){
      var top = games.slice().sort(function(a, b){ return b.my - a.my; })[0], duels = [];
      var better = all.filter(function(g){ return g.my > top.my; }).length;
      add('best', '🚀', 'Beste Woche', S.num(top.my), 'Punkte in Woche ' + top.week + ' gegen ' + top.opp + '.' + (better === 0 ? ' Mehr hat diese Saison niemand geholt.' : better < 10 ? ' Platz ' + (better + 1) + ' aller Team-Wochen der Liga.' : ''), say('best', top.week));
      var wins = games.filter(function(g){ return g.my > g.them; }).sort(byGap), losses = games.filter(function(g){ return g.my < g.them; }).sort(byGap), tight = wins[wins.length - 1];
      if(wins.length) duels.push(['💪 Höchster Sieg', '+' + S.num(wins[0].my - wins[0].them), versus(wins[0])]);
      if(wins.length > 1) duels.push(['😅 Knappster Sieg', '+' + S.num(tight.my - tight.them), versus(tight)]);
      if(losses.length) duels.push(['💔 Knappste Niederlage', '−' + S.num(losses[0].them - losses[0].my), versus(losses[0])]);

      var opp = {};
      games.forEach(function(g){
        var r = opp[g.opp] = opp[g.opp] || { name: g.opp, w: 0, l: 0, gap: 0 };
        if(g.my > g.them) r.w++; else if(g.my < g.them) r.l++;
        r.gap += g.my - g.them;
      });
      var foes = Object.keys(opp).map(function(k){ return opp[k]; }).sort(function(a, b){ return (a.w - a.l) - (b.w - b.l) || b.l - a.l || a.gap - b.gap; }), fear = foes[0];
      var buddy = foes.filter(function(f){ return f.w > f.l; }).sort(function(a, b){ return (b.w - b.l) - (a.w - a.l) || b.w - a.w || b.gap - a.gap; })[0];
      if(buddy) duels.push(['🤗 Lieblingsgegner', buddy.w + ':' + buddy.l, buddy.name]);
      if(fear.l > fear.w) duels.push(['👹 Angstgegner', fear.w + ':' + fear.l, fear.name]);
      if(duels.length) list('duels', 'Siege, Dramen, Lieblingsgegner', 'Deine Duelle', duels);
      chapter(1);
    }

    var mine = d.seasonStats && d.seasonStats.teams && d.seasonStats.teams[me.id], hands = [];
    var picks = S.draftReview(d.power, d.seasonStats, d.lineups && d.lineups.injuries).picks.filter(function(p){ return p.team === name && p.pos !== 'K' && p.pos !== 'DST'; }).sort(function(a, b){ return b.value - a.value; });
    function drafted(p){ return p.name + ', Runde ' + p.round + ', ' + p.pos + '-Rang ' + p.finishRank; }
    var hit = picks[0], miss = picks.filter(function(p){ return p.round <= 8 && p.value < 0 && !p.hurt; }).pop();
    if(hit && hit.value > 0) hands.push(['🎯 Bester Pick', S.signed(hit.value), drafted(hit)]);

    var waiver = ((d.analyses && d.analyses.waiverBalance) || []).filter(function(t){ return t.teamId === me.id; })[0];
    function gained(m){ var x = m && /(?:sichert sich| holt) (.+)$/.exec(m.title); return x && x[1]; }
    var good = waiver && waiver.best && waiver.best.net > 0 && gained(waiver.best);
    if(good) hands.push(['🧲 Bester Zugang', S.signed(waiver.best.net), good + (waiver.best.credit ? ', mit Gutschrift für verletzte Wochen' : '')]);
    var loyal = stars.slice(1).sort(function(a, b){ return b.weeks - a.weeks || b.points - a.points; })[0];
    if(loyal && loyal.weeks > 7) hands.push(['🫡 Treuester Begleiter', loyal.weeks + '×', loyal.name + ', ' + S.num(loyal.points) + ' Punkte']);
    if(used) hands.push(['🎠 Kader-Karussell', used, 'verschiedene Spieler aufgestellt']);
    if(miss) hands.push(['💸 Teurer Irrtum', S.signed(miss.value), drafted(miss)]);
    if(hands.length) list('hands', 'Draft und Transfers, in Punkten', 'Deine Griffe', hands);

    if(seat){
      var starter = seat.roster.filter(function(p){ return p.started && p.pos === seat.pos; }), only = starter.length === 1 ? starter[0] : null;
      add('bench', '🛋️', 'Teuerster Bankplatz', seat.name, S.num(seat.points) + ' Punkte auf der Bank in Woche ' + seat.game.week + '.' + (only ? ' ' + only.name + ' spielte und holte ' + S.num(only.points) + '.' : '') +
        (mine && mine.benchGapTotal ? ' Mit der jeweils besten Aufstellung wären es über die ganze Saison ' + S.num(mine.benchGapTotal) + ' Punkte mehr gewesen.' : ''), say('bench', seat.name + ' ' + seat.game.week));
    }
    chapter(2);

    /* Ab hier wird nur noch gefeiert */
    if(played){
      var total = games.reduce(function(sum, g){ return sum + g.my; }, 0), at = PEAKS.findIndex(function(x){ return x[1] < total; }), next = PEAKS[at - 1];
      if(at >= 0) add('peak', '⛰️', 'Jeder Punkt ein Höhenmeter', Math.floor(total) + ' m', 'Damit steht dein Team höher als der Gipfel ' + PEAKS[at][0] + ' (' + PEAKS[at][1] + ' m).' + (next ? ' Bis zum nächsten Gipfel, ' + next[0] + ', fehlen ' + Math.ceil(next[1] - total) + ' m.' : ''), spare('peak'));
    }
    if(tale.quirk) add('quirk', tale.quirk[0], 'Kurioses', tale.quirk[1], '', tale.quirk[2]);

    var rec26 = records(d, year), KIND = { week: 'Team-Woche', season: 'Team-Saison', player: 'Spieler-Woche' }, now = {};
    rec26.broken.forEach(function(x){ now[x.kind] = x; });
    var own = rec26.broken.filter(function(x){ return x.team === name; }), above = rec26.over.filter(function(x){ return x.team === name && x.kind !== 'season'; }), lost = Object.keys(now).filter(function(k){ return rec26.old[k].team === name && now[k].team !== name; });
    function told(key, fallback){ return notes.records && notes.records[0] === key ? notes.records[1] : fallback; }
    if(own.length) add('records', '📈', own.length === 1 ? 'Rekord gebrochen' : 'Rekorde gebrochen', own.length === 1 ? S.num(own[0].points) : own.length + ' Rekorde', own.map(function(x){
      return KIND[x.kind] + ': ' + (x.player ? x.player + ' mit ' + S.num(x.points) + ' Punkten' : S.num(x.points) + ' Punkte') + (x.week ? ' in Woche ' + x.week : '') + ', vorher ' + S.num(x.before) + '.' + (now[x.kind] !== x ? ' Später von ' + now[x.kind].team + ' überboten.' : '');
    }).join(' '), told(own.map(function(x){ return S.num(x.points); }).join(' '), 'Das steht jetzt in den Geschichtsbüchern.'));
    else if(above.length){
      var peak = above.slice().sort(function(a, b){ return b.points - a.points; })[0];
      add('records', '📈', 'Besser als der alte Rekord', S.num(peak.points), (peak.player ? peak.player + ' in Woche ' + peak.week : 'Punkte in Woche ' + peak.week) + '. Der alte Liga-Rekord lag bei ' + S.num(rec26.old[peak.kind].points) + '.' + (above.length > 1 ? ' Insgesamt ' + above.length + '-mal warst du darüber.' : ''), told(S.num(peak.points), 'Nur waren andere noch einen Tick schneller.'));
    } else if(lost.length) add('records', '📜', 'Rekorde weitergereicht', lost.length === 1 ? '1 Bestmarke' : lost.length + ' Bestmarken', lost.map(function(k){ return KIND[k] + ': deine ' + S.num(rec26.old[k].points) + ' von ' + rec26.old[k].year + ' gegen ' + S.num(now[k].points) + ' von ' + now[k].team + '.'; }).join(' '), told(String(lost.length), 'Rekorde sind Leihgaben. Hol sie dir zurück.'));
    else {
      /* Beste Bilanz früherer Saisons, falls sie diese Saison niemand erreicht hat */
      var past = [];
      Object.keys((d.history && d.history.seasons) || {}).forEach(function(y){ if(y < year) d.history.seasons[y].finalStandings.forEach(function(t){ past.push({ year: y, name: t.name, w: t.wins, l: t.losses, t: t.ties }); }); });
      past.sort(function(a, b){ return b.w - a.w; });
      var lead = d.standings.slice().sort(function(a, b){ return b.wins - a.wins; })[0];
      if(past[0] && past[0].name === name && past[0].w > lead.wins) add('records', '🛡️', 'Rekord verteidigt', rec(past[0].w, past[0].l, past[0].t), 'Deine Bilanz von ' + past[0].year + ' bleibt die beste der Liga-Geschichte. ' + lead.name + ' kam dieses Jahr mit ' + rec(lead.wins, lead.losses, lead.ties) + ' am nächsten.', told(rec(past[0].w, past[0].l, past[0].t), 'Daran dürfen sich andere noch lange die Zähne ausbeissen.'));
    }
    var fallen = Object.keys(KIND).filter(function(k){ return now[k]; });
    if(fallen.length) list('marks', 'Rekorde der Liga', 'Rekordsaison', fallen.map(function(k){
      var x = now[k], o = rec26.old[k];
      return [KIND[k], S.num(x.points), (x.player ? x.player + ', ' : '') + x.team + (x.week ? ', Woche ' + x.week : ''), 'Bisher ' + S.num(o.points) + ', ' + o.team + ' ' + o.year];
    }));

    /* Medaillen; die grossen Saison-Awards stehen zuoberst */
    var won = over ? S.awards(d).filter(function(a){ return a.teams.indexOf(name) >= 0 && a.title !== 'Meistertitel' && a.title !== 'Draft-Fehlgriff' && a.title !== 'Bank-Krone' && a.title !== 'Härtester Spielplan' && a.title !== 'Dauergast im Team der Woche'; }).map(function(a){ return ['🎖️ ' + a.title, 'Award', a.player ? a.player : a.teams.length > 1 ? 'geteilt mit ' + S.joinNames(a.teams.filter(function(t){ return t !== name; })) : 'der einzige der Liga']; }) : [];
    var medals = won.slice(0, 2).concat(honours(d, name)).slice(0, 5);
    if(medals.length) list('honours', 'Kleine Honorierungen', 'Medaillenspiegel', medals);

    var place = S.placements(d.bracket)[me.id], champion = over && place === 1;
    if(over){
      var last = games.filter(function(g){ return g.week === 17; })[0];
      add('end', champion ? TITLE_ICON : '🏁', champion ? 'Meistertitel ' + year : 'Endplatzierung', champion ? 'Champion!' : 'Platz ' + place, last ? 'Woche 17: ' + S.num(last.my) + ' – ' + S.num(last.them) + ' gegen ' + last.opp + '.' : '',
        tale.end && last && last.my !== last.them ? tale.end[last.my > last.them ? 0 : 1] : 'Bis zur nächsten Saison.');
    } else add('end', '⏳', 'Das letzte Kapitel', 'Fortsetzung folgt', '', 'Woche 17 schreibt das Ende. Danach steht hier, auf welchem Platz deine Saison endet.');

    out.push({ id: 'summary', icon: '', kicker: 'Saison ' + year + ' auf einen Blick', big: name, fact: '', text: '',
      stars: stars.slice(0, 5).map(function(p){ return [p.name, S.num(p.points)]; }),
      stats: [['Bilanz', rec(me.wins, me.losses, me.ties)], ['Punkte', S.num(me.pointsFor)], ['Beste Woche', played ? S.num(top.my) : '–'], over ? ['Endplatz', String(place)] : ['Saison-Typ', tale.type ? tale.type[0] : '–']] });
    /* Letzte Karte: Dank, und sobald die Saisonreise geschrieben ist, der Verweis auf den News-Artikel */
    var journey = d.recap && String(d.recap.season) === String(year) && d.recap.teams && d.recap.teams[me.id], ready = !!(journey && journey.recap);
    if(tale.thanks || ready){
      var bye = tale.thanks || ['🗞️', 'Deine Saisonreise', ''];
      add('thanks', bye[0], 'Zum Schluss', bye[1], '', bye[2] + (ready ? ' Deine ganze Saisonreise steht in den News.' : ''));
      if(ready) out[out.length - 1].link = 'news.html#' + year + '-saison-team-' + me.id;
    }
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
    var P = global.PlaybookShare, inner = W - 2 * PAD, size = 214, lines, list = !!(card.stars || card.rows);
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

  /* Übergang zur Karte und Art, wie der Text hereinkommt, passend zum Thema der Karte. Nachbarn unterscheiden sich immer. */
  var MOVES = {
    intro: ['iris', 'rise'], type: ['flip', 'type'], chapter1: ['page', 'type'], mvp: ['iris', 'stamp'], totw: ['zoom', 'spin', 1], best: ['ball', 'rise', 1],
    duels: ['stripes', 'sides'], chapter2: ['page', 'type'], hands: ['push', 'drop'], bench: ['tear', 'drop'], chapter3: ['fall', 'type'],
    peak: ['slant', 'rise'], quirk: ['flip', 'type'], records: ['zoom', 'stamp', 1], marks: ['stripes', 'sides'], honours: ['blocks', 'drop', 1],
    end: ['ball', 'stamp'], summary: ['push', 'sides'], thanks: ['iris', 'type', 1]
  };
  var CHANGE = 0.3;
  var TITLE_ICON = '🏆'; // Symbol für den Titel auf der Schlusskarte
  function bounce(x){
    x = Math.max(0, Math.min(1, x));
    return x < 0.6 ? Math.pow(x / 0.6, 2) : 1 - 0.14 * (1 - Math.pow((x - 0.8) / 0.2, 2));
  }

  /* Zeichnet den Moment k (0 bis 1) zwischen der vorigen Karte (last) und der neuen (next) */
  function change(ctx, kind, k, last, next){
    var x, y, i, e = ease(k);
    function old(){ ctx.drawImage(last, 0, 0, W, H); }
    function place(paint, dx, dy, sx, sy, turn){
      ctx.save(); ctx.translate(W / 2 + dx, H / 2 + dy); ctx.rotate(turn || 0); ctx.scale(sx, sy); ctx.translate(-W / 2, -H / 2); paint(); ctx.restore();
    }
    function through(path){ old(); ctx.save(); ctx.beginPath(); path(); ctx.clip(); next(); ctx.restore(); }
    ctx.fillStyle = '#12100d'; ctx.fillRect(0, 0, W, H);
    if(kind === 'iris') through(function(){ ctx.arc(PAD + 60, 250, e * 1550, 0, 7); });
    else if(kind === 'stripes') through(function(){
      for(i = 0; i < 10; i++){ var w = W * ease(k * 1.6 - i * 0.06); ctx.rect(i % 2 ? W - w : 0, i * H / 10, w, H / 10 + 1); }
    });
    else if(kind === 'blocks') through(function(){
      for(y = 0; y < 5; y++) for(x = 0; x < 4; x++){ var g = ease(k * 2.1 - ((x * 7 + y * 5) % 11) * 0.1), u = W / 4, v = H / 5; ctx.rect((x + 0.5 - g / 2) * u - 1, (y + 0.5 - g / 2) * v - 1, u * g + 2, v * g + 2); }
    });
    else if(kind === 'slant') through(function(){ var p = e * (W + 500); ctx.moveTo(0, 0); ctx.lineTo(p, 0); ctx.lineTo(p - 500, H); ctx.lineTo(0, H); });
    else if(kind === 'page' || kind === 'push' || kind === 'back'){
      var dx = kind === 'page' ? 0 : kind === 'push' ? -W : W, dy = kind === 'page' ? -H : 0;
      place(old, dx * e, dy * e, 1, 1); place(next, dx * (e - 1), dy * (e - 1), 1, 1);
    }
    else if(kind === 'flip'){ var c = Math.cos(k * Math.PI), z = 1 - 0.12 * Math.sin(k * Math.PI); place(c > 0 ? old : next, 0, 0, Math.max(0.01, Math.abs(c)) * z, z); }
    else if(kind === 'fall'){ old(); place(next, 0, (bounce(k) - 1) * H, 1, 1); }
    else if(kind === 'zoom'){ old(); ctx.globalAlpha = Math.min(1, k * 2.5); place(next, 0, 0, 2.4 - 1.4 * e, 2.4 - 1.4 * e); ctx.globalAlpha = 1; }
    else if(kind === 'tear'){
      next();
      [-1, 1].forEach(function(side){
        place(function(){
          ctx.beginPath(); ctx.moveTo(side < 0 ? 0 : W, 0);
          for(i = 0; i <= 18; i++) ctx.lineTo(W / 2 + (i % 2 ? 34 : -34) + ((i * 37) % 23), i * H / 18);
          ctx.lineTo(side < 0 ? 0 : W, H); ctx.closePath(); ctx.clip(); old();
        }, side * k * k * W * 0.75, k * k * 160, 1, 1, side * k * 0.35);
      });
    }
    else { /* ball: der Football fliegt durchs Bild und zieht die neue Karte hinter sich her */
      var bx = -160 + k * (W + 320), by = H * 0.5 - Math.sin(k * Math.PI) * 330;
      through(function(){ ctx.rect(0, 0, Math.max(0, bx), H); });
      ctx.save(); ctx.translate(bx, by); ctx.rotate(k * 9); ctx.font = '230px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏈', 0, 0); ctx.restore();
    }
  }
  /* Konfetti für die guten Karten; am Ende der Einblendung ist es weg, damit das geteilte Bild sauber bleibt */
  function confetti(ctx, t){
    if(t <= 0.3 || t >= 1) return;
    var k = (t - 0.3) / 0.7, colors = ['#E9A73B', '#F3EFE4', '#8f3022', '#1E4638', '#6fae8f'];
    ctx.save(); ctx.globalAlpha *= Math.min(1, (1 - k) * 3);
    for(var i = 0; i < 70; i++){
      ctx.save();
      ctx.translate((i * 397) % W + Math.sin(k * 7 + i) * 40, -120 - (i * 211) % 700 + k * (H + 500) * (0.8 + (i % 5) * 0.12));
      ctx.rotate(i + k * (i % 2 ? 9 : -9)); ctx.fillStyle = colors[i % 5]; ctx.fillRect(-13, -8, 26, 16); ctx.restore();
    }
    ctx.restore();
  }

  /* t = Fortschritt der Einblendung von 0 bis 1; ohne t kommt die fertige Karte. last = Bild der vorigen Karte
     für den Übergang, back = es geht rückwärts. */
  /* Team-Logos fürs Titelbild vorab laden; fehlt eines, bleibt dort das Icon der Karte */
  var logos = {};
  function loadLogos(){
    var shared = global.DraftRoomShared;
    return Promise.all(shared.TEAM_NAMES.map(function(name){
      return new Promise(function(done){
        var img = new Image();
        img.onload = function(){ logos[name] = img; done(); };
        img.onerror = done;
        img.src = shared.teamLogoUrl(name, true);
      });
    }));
  }
  function draw(canvas, card, index, count, team, year, scale, t, last, back){
    var P = global.PlaybookShare, ctx = canvas.getContext('2d'), look = looks()[index % 4], inner = W - 2 * PAD;
    if(t == null) t = 1;
    if(canvas.width !== Math.round(W * scale)){ canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
    var p = plan(ctx, card), move = MOVES[card.id] || ['push', 'rise'], style = move[1];
    if(last && t < CHANGE) change(ctx, back ? 'back' : move[0], t / CHANGE, last, paintCard); else paintCard();
    return canvas;

    /* Zeigt etwas ab dem Zeitpunkt from; how = 'big' für die grosse Zeile, sonst Zeile n des Textes */
    function reveal(from, paint, dy, how, n){
      var raw = (t - from) / 0.28, k = ease(raw), flat = dy === 0;
      if(k <= 0) return;
      ctx.save(); ctx.globalAlpha *= k;
      if(flat || k === 1) { /* Icon und fertige Zeilen stehen still */ }
      else if(style === 'sides') ctx.translate((1 - k) * (n % 2 ? 420 : -420), 0);
      else if(style === 'drop') ctx.translate(0, (bounce(raw) - 1) * (how === 'big' ? 420 : 90));
      else if((style === 'stamp' || style === 'spin') && how === 'big'){
        var z = style === 'stamp' ? 2.6 - 1.6 * k : 0.2 + 0.8 * k, mid = p.top + p.size * 0.6;
        ctx.translate(PAD + 200, mid); if(style === 'spin') ctx.rotate((1 - k) * -2.4); ctx.scale(z, z); ctx.translate(-PAD - 200, -mid);
      }
      else ctx.translate(0, (1 - k) * 46);
      paint(k); ctx.restore();
    }
    /* Schreibmaschine: so viele Zeichen der Zeile sind schon getippt */
    function typed(str, from, before, all, span){
      if(style !== 'type' || t >= 1) return str;
      return str.slice(0, Math.max(0, Math.round((t - from) / span * all) - before));
    }
    function paintCard(){
      ctx.save();
      ctx.fillStyle = look.bg; ctx.fillRect(0, 0, W, H);
      /* Yard-Linien wie auf dem Feld, ganz durchgezogen nur dort, wo kein Text steht */
      ctx.fillStyle = look.line;
      for(var y = 135; y < H; y += 135){
        if(y === 135 || y === 1215) ctx.fillRect(0, y, W, 4);
        else { ctx.fillRect(0, y, 60, 4); ctx.fillRect(W - 60, y, 60, 4); }
        for(var k = 1; k < 5; k++){ ctx.fillRect(24, y + k * 27, 26, 4); ctx.fillRect(W - 50, y + k * 27, 26, 4); }
      }
      ctx.textAlign = 'left'; ctx.fillStyle = look.ink;
      P.fitText(ctx, index && !card.stars && card.id !== 'marks' ? team : 'SWISS LEAGUE', PAD, 110, inner - 130, 32, '600 $px "IBM Plex Mono", monospace', 20);
      ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText((index + 1) + '/' + count, W - PAD, 110);
      ctx.textAlign = 'left';

      if(index === 0 && logos[team]) reveal(0.1, function(k){
        ctx.translate(PAD + 90, 240); ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); ctx.rotate((1 - k) * -0.5);
        ctx.drawImage(logos[team], -90, -103, 180, 205);
      }, 0);
      else if(card.icon) reveal(0.1, function(k){
        ctx.translate(PAD + 60, 250); ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); ctx.rotate((1 - k) * -0.5);
        ctx.fillStyle = look.ink; ctx.font = '130px sans-serif'; ctx.fillText(card.icon, -66, 46);
      }, 0);
      reveal(0.2, function(){ ctx.fillStyle = look.ink; P.fitText(ctx, card.kicker.toUpperCase(), PAD, card.stars || card.rows ? 220 : 396, inner, 40, '600 $px "IBM Plex Mono", monospace', 24); });

      /* Zahlen zählen hoch, Wörter gleiten Zeile für Zeile herein */
      var number = /^([+−]?)(\d+)(\.\d)?$/.exec(card.big);
      var bigAll = card.big.length, bigDone = 0;
      p.lines.forEach(function(l, i){
        var done = bigDone; bigDone += l.join(' ').length;
        reveal(style === 'type' ? 0.24 : 0.26 + i * 0.07, function(){
          var show = typed(l.join(' '), 0.26, done, bigAll, 0.24);
          if(number && t < 0.8){
            var v = parseFloat(number[2] + (number[3] || '')) * ease((t - 0.24) / 0.56);
            show = number[1] + (number[3] ? v.toFixed(1) : Math.round(v));
          }
          ctx.fillStyle = look.big; ctx.font = p.size + 'px Anton, sans-serif'; ctx.fillText(show, PAD - 4, p.top + p.size + i * p.size * 1.14);
        }, null, 'big', i);
      });

      if(card.stars) table(ctx, card, p, look, reveal);
      else if(card.rows) rows(ctx, card, p, look, reveal);
      else {
        var at = p.end + 96;
        p.fact.forEach(function(l, i){
          reveal(0.42 + i * 0.03, function(){ ctx.globalAlpha *= 0.82; ctx.fillStyle = look.ink; ctx.font = '600 ' + (p.text - 6) + 'px "Source Serif 4", Georgia, serif'; ctx.fillText(l.join(' '), PAD, at + i * (p.text - 6) * 1.3); }, null, 'text', i);
        });
        if(p.fact.length) at += p.fact.length * (p.text - 6) * 1.3 + 34;
        var bodyDone = 0;
        p.body.forEach(function(l, i){
          var done = bodyDone; bodyDone += l.join(' ').length;
          reveal(style === 'type' ? 0.46 : 0.52 + i * 0.03, function(){ ctx.fillStyle = look.ink; ctx.font = '600 ' + p.text + 'px "Source Serif 4", Georgia, serif'; ctx.fillText(typed(l.join(' '), 0.5, done, card.text.length, 0.46), PAD, at + i * p.text * 1.32); }, null, 'text', i + 1);
        });
      }
      ctx.fillStyle = look.ink; ctx.font = '700 40px "Source Serif 4", Georgia, serif'; ctx.fillText('Fantasy Playbook', PAD, H - 74);
      ctx.textAlign = 'right'; ctx.font = '600 32px "IBM Plex Mono", monospace'; ctx.fillText('Saison ' + year, W - PAD, H - 76);
      if(move[2] || (card.id === 'end' && card.icon === TITLE_ICON)) confetti(ctx, t);
      ctx.restore();
    }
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
      }, null, 'text', i);
    });
    card.stats.forEach(function(s, i){
      reveal(0.62 + i * 0.04, function(){
        var x = PAD + (i % 2) * (inner / 2 + 12), at = 910 + (i >> 1) * 150;
        ctx.fillStyle = look.ink; ctx.font = '600 28px "IBM Plex Mono", monospace'; ctx.fillText(s[0].toUpperCase(), x, at);
        ctx.fillStyle = look.big; P.fitText(ctx, s[1].toUpperCase(), x, at + 80, inner / 2 - 20, 68, '$px Anton, sans-serif', 24);
      }, null, 'text', i);
    });
  }

  /* Listenkarte: links Titel, rechts Wert, darunter ein oder zwei kleine Zeilen */
  function rows(ctx, card, p, look, reveal){
    var P = global.PlaybookShare, inner = W - 2 * PAD, first = p.end + 100, step = Math.min(210, (H - 170 - first) / card.rows.length);
    card.rows.forEach(function(r, i){
      reveal(0.36 + i * 0.07, function(){
        var y = first + i * step;
        ctx.textAlign = 'right'; ctx.fillStyle = look.big; ctx.font = '66px Anton, sans-serif'; ctx.fillText(String(r[1]), W - PAD, y + 8);
        var room = inner - ctx.measureText(String(r[1])).width - 30;
        ctx.textAlign = 'left'; ctx.fillStyle = look.ink; P.fitText(ctx, r[0], PAD, y, room, 52, '700 $px "Source Serif 4", Georgia, serif', 28);
        ctx.globalAlpha *= 0.86;
        r.slice(2).forEach(function(t, k){ P.fitText(ctx, t, PAD, y + 50 + k * 48, k ? inner : room, 39, '600 $px "Source Serif 4", Georgia, serif', 24); });
      }, null, 'text', i);
    });
  }

  global.PlaybookWrapped = { cards: cards, draw: draw, loadLogos: loadLogos };
})(window);
