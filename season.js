/* Fantasy Playbook – Auswertungen über eine ganze Saison: Endplatzierung, «Was wäre wenn»-Tabelle,
   Draft-Rückschau und Saison-Awards. Nur Rechnen, kein DOM; die Seiten holen die data/*.json selbst.
   Eingebunden in hall-of-fame.html, power-rankings.html, schedule.html und team.html. */
(function(global){
  var REGULAR_WEEKS = 15;

  function isOver(bracket){
    var cb = bracket && bracket.champBracket;
    return !!(cb && cb.final && cb.final.winner);
  }

  /* Endplatzierung pro Team-ID. Gleiche Regel wie finalPlacements() in scripts/season-recap.mjs. */
  function placements(bracket){
    var place = {};
    ((bracket && bracket.seeds) || []).forEach(function(s){ place[s.id] = s.seed; });
    function set(m, hi, lo){
      if(!m || !m.winner || !m.teamA || !m.teamB) return;
      place[(m.winner === 'A' ? m.teamA : m.teamB).id] = hi;
      place[(m.winner === 'A' ? m.teamB : m.teamA).id] = lo;
    }
    var cb = (bracket && bracket.champBracket) || {}, cons = (bracket && bracket.consBracket) || {};
    set(cb.final, 1, 2); set(cb.thirdPlace, 3, 4);
    set(cons.place56, 5, 6); set(cons.place78, 7, 8); set(cons.place910, 9, 10);
    return place;
  }

  /* Alle gewerteten Spiele, je einmal aus Sicht beider Teams. */
  function teamGames(scoreboard){
    var out = [];
    (scoreboard || []).forEach(function(wk){
      (wk.games || []).forEach(function(g){
        if(g.winner !== 'HOME' && g.winner !== 'AWAY' && g.winner !== 'TIE') return;
        out.push({ week: wk.week, team: g.homeName, opp: g.awayName, my: g.homeScore, them: g.awayScore });
        out.push({ week: wk.week, team: g.awayName, opp: g.homeName, my: g.awayScore, them: g.homeScore });
      });
    });
    return out;
  }

  /* «Was wäre wenn»: jede Woche der Liga-Phase gegen alle neun anderen Teams gewertet.
     expected = Siege, die diese Punkte im Schnitt wert waren; luck = echte Siege minus expected. */
  function allPlay(scoreboard){
    var byWeek = {}, rows = {};
    teamGames(scoreboard).forEach(function(g){
      if(g.week <= REGULAR_WEEKS) (byWeek[g.week] = byWeek[g.week] || []).push(g);
    });
    Object.keys(byWeek).forEach(function(w){
      byWeek[w].forEach(function(g){
        var r = rows[g.team] = rows[g.team] || { team: g.team, wins: 0, losses: 0, ties: 0, realWins: 0, realLosses: 0, realTies: 0, expected: 0 };
        var points = 0;
        byWeek[w].forEach(function(o){
          if(o.team === g.team) return;
          if(g.my > o.my){ r.wins++; points++; } else if(g.my < o.my) r.losses++; else { r.ties++; points += 0.5; }
        });
        r.expected += points / (byWeek[w].length - 1);
        if(g.my > g.them) r.realWins++; else if(g.my < g.them) r.realLosses++; else r.realTies++;
      });
    });
    return Object.keys(rows).map(function(k){
      var r = rows[k];
      r.luck = Math.round((r.realWins + r.realTies / 2 - r.expected) * 10) / 10;
      return r;
    }).sort(function(a, b){ return b.expected - a.expected; });
  }

  /* Draft-Rückschau: Wer als zwölfter RB gedraftet wurde, muss so viele Punkte bringen wie der
     zwölftbeste gedraftete RB der Saison. value = Punkte über oder unter dieser Erwartung.
     Punkte zählen nur in Wochen, in denen der Spieler in unserer Liga in einem Kader stand. */
  function draftReview(power, seasonStats){
    var players = (seasonStats && seasonStats.players) || {}, byPos = {}, picks = [], totals = {};
    (power || []).forEach(function(t){
      (t.board || []).forEach(function(p){
        var rec = players[p.id];
        (byPos[p.pos] = byPos[p.pos] || []).push({ name: p.name, pos: p.pos, round: p.r, overall: p.ov, team: t.name, points: rec ? rec.totalPoints : 0 });
      });
    });
    Object.keys(byPos).forEach(function(pos){
      var drafted = byPos[pos].sort(function(a, b){ return a.overall - b.overall; });
      var ranked = drafted.slice().sort(function(a, b){ return b.points - a.points; });
      drafted.forEach(function(p, i){
        p.draftRank = i + 1;
        p.finishRank = ranked.filter(function(o){ return o.points > p.points; }).length + 1;
        p.value = p.points - ranked[i].points;
        picks.push(p);
        if(pos !== 'K' && pos !== 'DST') totals[p.team] = (totals[p.team] || 0) + p.value;
      });
    });
    return {
      picks: picks,
      teams: Object.keys(totals).map(function(n){ return { team: n, value: totals[n] }; }).sort(function(a, b){ return b.value - a.value; })
    };
  }

  /* Alle Einträge mit dem höchsten Wert, damit bei Gleichstand niemand fehlt. */
  function topAll(list, value){
    var best = null;
    list.forEach(function(x){ var v = value(x); if(v != null && !isNaN(v) && (best === null || v > best)) best = v; });
    return best === null ? [] : list.filter(function(x){ return value(x) === best; });
  }
  function joinNames(names){
    return names.length < 2 ? (names[0] || '') : names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1];
  }

  function num(n){ return (Math.round(n * 10) / 10).toFixed(1); }
  function signed(n){ return (n > 0 ? '+' : (n < 0 ? '−' : '±')) + num(Math.abs(n)); }

  /* Titel bewusst neutral formuliert, weil die Awards an Managerinnen und Manager gehen. */
  function awards(d){
    var out = [];
    function add(icon, title, teams, text){ if(teams.length) out.push({ icon: icon, title: title, teams: teams, text: text }); }
    var names = {};
    (d.standings || []).forEach(function(s){ names[s.id] = s.name; });

    if(isOver(d.bracket)){
      var f = d.bracket.champBracket.final, aWon = f.winner === 'A';
      add('🏆', 'Meistertitel', [(aWon ? f.teamA : f.teamB).name], 'Finale gegen ' + (aWon ? f.teamB : f.teamA).name + ' mit ' + num(aWon ? f.scoreA : f.scoreB) + ' – ' + num(aWon ? f.scoreB : f.scoreA) + ' gewonnen.');
    }
    var pf = topAll(d.standings || [], function(s){ return s.pointsFor; });
    if(pf.length) add('🔥', 'Punktemaschine', pf.map(function(s){ return s.name; }), num(pf[0].pointsFor) + ' Punkte in der Liga-Phase.');

    var games = teamGames(d.scoreboard);
    var week = topAll(games, function(g){ return g.my; });
    if(week.length) add('🚀', 'Beste Team-Woche', week.map(function(g){ return g.team; }), num(week[0].my) + ' Punkte in Woche ' + week.map(function(g){ return g.week; }).join(' und ') + '.');

    var perf = topAll((((d.seasonStats || {}).records || {}).topWeeklyPerformances) || [], function(p){ return p.points; });
    if(perf.length) add('⭐', 'Beste Spieler-Woche', perf.map(function(p){ return p.team; }), perf.map(function(p){ return p.name + ' (' + p.pos + ') in Woche ' + p.week; }).join(', ') + ' mit ' + num(perf[0].points) + ' Punkten.');

    var trades = topAll(((d.analyses || {}).tradeBalance || []).filter(function(t){ return t.best && t.best.net > 0; }), function(t){ return t.best.net; });
    if(trades.length) add('🤝', 'Bester Trade', trades.map(function(t){ return t.name; }), trades.map(function(t){ return t.best.title.replace(/^Trade: /, ''); }).join(', ') + ', ' + signed(trades[0].best.net) + ' Punkte.');
    var waiver = topAll((d.analyses || {}).waiverBalance || [], function(t){ return t.net; });
    if(waiver.length) add('🧲', 'Bestes Händchen am Waiver Wire', waiver.map(function(t){ return t.name; }), signed(waiver[0].net) + ' Punkte aus ' + waiver.map(function(t){ return t.moves; }).join(' bzw. ') + ' Transfers.');

    var draft = draftReview(d.power, d.seasonStats);
    var skill = draft.picks.filter(function(p){ return p.pos !== 'K' && p.pos !== 'DST'; });
    function pickText(p){ return p.name + ' in Runde ' + p.round + ': als ' + p.pos + ' Nummer ' + p.draftRank + ' gedraftet, auf Rang ' + p.finishRank + ' gelandet.'; }
    if(Object.keys(((d.seasonStats || {}).players) || {}).length){
      var hit = topAll(skill, function(p){ return p.value; }), miss = topAll(skill, function(p){ return -p.value; });
      add('🎯', 'Draft-Volltreffer', hit.map(function(p){ return p.team; }), hit.map(pickText).join(' '));
      add('💸', 'Draft-Fehlgriff', miss.map(function(p){ return p.team; }), miss.map(pickText).join(' '));
    }

    var ap = allPlay(d.scoreboard);
    var bad = topAll(ap.filter(function(r){ return r.luck < 0; }), function(r){ return -r.luck; });
    var good = topAll(ap.filter(function(r){ return r.luck > 0; }), function(r){ return r.luck; });
    if(bad.length) add('😭', 'Pechvogel', bad.map(function(r){ return r.team; }), num(-bad[0].luck) + ' Siege weniger, als die Punkte wert waren.');
    if(good.length) add('🍀', 'Glückskind', good.map(function(r){ return r.team; }), num(good[0].luck) + ' Siege mehr, als die Punkte wert waren.');

    /* Gegenpunkte pro Woche in der Liga-Phase, gleich gerechnet wie «Gegner-Schnitt» auf der Team-Seite */
    var hard = topAll((d.standings || []).filter(function(s){ return s.wins + s.losses + (s.ties || 0) > 0 && s.pointsAgainst > 0; }), function(s){ return s.pointsAgainst / (s.wins + s.losses + (s.ties || 0)); });
    if(hard.length) add('🧗', 'Härtester Spielplan', hard.map(function(s){ return s.name; }), 'Die Gegner holten im Schnitt ' + num(hard[0].pointsAgainst / (hard[0].wins + hard[0].losses + (hard[0].ties || 0))) + ' Punkte pro Woche, mehr als bei allen anderen Teams.');

    var st = (d.seasonStats || {}).teams || {};
    var bench = topAll(Object.keys(st).map(function(id){ return { name: names[id], v: st[id].benchGapTotal || 0, games: st[id].games }; }).filter(function(t){ return t.name && t.v > 0; }), function(t){ return t.v; });
    if(bench.length) add('🪑', 'Bank-Krone', bench.map(function(t){ return t.name; }), num(bench[0].v) + ' Punkte in ' + bench[0].games + ' Wochen auf der Bank liegen gelassen.');
    return out;
  }

  global.PlaybookSeason = {
    REGULAR_WEEKS: REGULAR_WEEKS, isOver: isOver, placements: placements, teamGames: teamGames, allPlay: allPlay,
    draftReview: draftReview, topAll: topAll, joinNames: joinNames, awards: awards, num: num, signed: signed
  };
})(window);
