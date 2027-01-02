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
     Punkte zählen nur in Wochen, in denen der Spieler in unserer Liga in einem Kader stand.
     missed = verletzt verpasste Spiele (data/injuries.json). Ab HURT_GAMES, so lange dauert IR in der NFL
     mindestens, ist ein schwacher Pick Verletzungspech und kein Fehlgriff. */
  var HURT_GAMES = 4;
  function draftReview(power, seasonStats, injuries){
    var missed = (injuries && injuries.games) || {};
    var players = (seasonStats && seasonStats.players) || {}, byPos = {}, picks = [], totals = {};
    (power || []).forEach(function(t){
      (t.board || []).forEach(function(p){
        var rec = players[p.id];
        (byPos[p.pos] = byPos[p.pos] || []).push({ name: p.name, pos: p.pos, round: p.r, overall: p.ov, team: t.name, points: rec ? rec.totalPoints : 0, missed: missed[p.id] || 0, hurt: (missed[p.id] || 0) >= HURT_GAMES });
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

  /* Was wäre im Draft möglich gewesen? Beste Startaufstellung (1 QB, 2 RB, 2 WR, 2 Flex, 2 TE, K, DEF) nach
     Saisonpunkten aus den echten Draft-Plätzen eines Teams. Zu haben ist an jedem Platz nur, wer innert der
     nächsten REACH Picks wirklich wegging, die anderen Teams picken wie gehabt. Ohne diese Grenze hätten fast alle
     Teams denselben perfekten Draft. points = { Spieler-ID: Punkte }. Teams in der Reihenfolge des Drafts. */
  var REACH = 10, DRAFT_POS = ['QB', 'RB', 'WR', 'TE', 'K', 'DST'], DRAFT_MIN = [1, 2, 2, 2, 1, 1], DRAFT_FLEX = 2;
  function possibleDraft(power, points){
    var all = [];
    (power || []).forEach(function(t){
      (t.board || []).forEach(function(p){
        all.push({ id: p.id, name: p.name, pos: p.pos, round: p.r, overall: p.ov, team: t.name, points: points[p.id] || 0 });
      });
    });
    all.sort(function(a, b){ return a.overall - b.overall; });
    function flexUsed(c){ return Math.max(0, c[1] - DRAFT_MIN[1]) + Math.max(0, c[2] - DRAFT_MIN[2]); }
    function full(c){ return flexUsed(c) === DRAFT_FLEX && c.every(function(n, i){ return n >= DRAFT_MIN[i]; }); }
    /* Geht die Spieler in Draft-Reihenfolge durch. Zustand: letzter benutzter Platz und Anzahl je Position. Plätze, die
       für spätere Spieler nicht mehr infrage kommen, zählen als gleich, sonst dauert es auf dem Handy zu lang. */
    function best(picks, reach){
      var states = new Map([['', { last: -1, slot: -1, count: [0, 0, 0, 0, 0, 0], code: 0, sum: 0, player: null, prev: null }]]), top = null;
      all.forEach(function(p){
        var pos = DRAFT_POS.indexOf(p.pos), open = [];
        picks.forEach(function(own, i){ if(own.overall <= p.overall && p.overall < own.overall + reach) open.push(i); });
        if(pos < 0 || !open.length) return;
        var next = new Map();
        function put(s){
          var last = Math.max(s.last, open[0] - 1), key = last * 1e6 + s.code, old = next.get(key);
          if(!old || old.sum < s.sum) next.set(key, last === s.last ? s : { last: last, slot: s.slot, count: s.count, code: s.code, sum: s.sum, player: s.player, prev: s.prev });
        }
        states.forEach(function(s){
          put(s);
          if(s.count[pos] >= DRAFT_MIN[pos] && ((pos !== 1 && pos !== 2) || flexUsed(s.count) >= DRAFT_FLEX)) return;
          var count = s.count.slice();
          count[pos]++;
          open.forEach(function(i){
            /* bei Gleichstand den echten Pick behalten */
            if(i > s.last) put({ last: i, slot: i, count: count, code: s.code + Math.pow(8, pos), sum: s.sum + p.points + (picks[i].id === p.id ? 0.001 : 0), player: p, prev: s });
          });
        });
        states = next;
      });
      states.forEach(function(s){ if(full(s.count) && (!top || s.sum > top.sum)) top = s; });
      if(!top) return null;
      var rows = [];
      for(var s = top; s.player; s = s.prev) rows.unshift({ pick: picks[s.slot], player: s.player, same: picks[s.slot].id === s.player.id });
      return { rows: rows, points: rows.reduce(function(sum, r){ return sum + r.player.points; }, 0) };
    }
    return (power || []).map(function(t){
      var picks = all.filter(function(p){ return p.team === t.name; });
      var real = best(picks, 1), possible = best(picks, REACH);
      return real && possible ? { team: t.name, first: picks[0].overall, real: real.points, possible: possible.points, share: real.points / possible.points, rows: possible.rows } : null;
    }).filter(Boolean).sort(function(a, b){ return a.first - b.first; });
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
  /* Nominationen je Team im Team der Woche, nur gespielte Wochen, Bankspieler zählen mit (wie im Wrapped).
     Braucht lineups.js und d.lineups (PlaybookLineups.load()), sonst leer. */
  function weekTeamCounts(d){
    var L = global.PlaybookLineups, count = {}, done = {};
    if(!L || !d.lineups) return [];
    teamGames(d.scoreboard).forEach(function(g){
      if(done[g.week] || !d.lineups.weeks[g.week]) return;
      done[g.week] = true;
      L.weekTeam(d.lineups, g.week, d.scoreboard).rows.forEach(function(r){ if(r.team) count[r.team] = (count[r.team] || 0) + 1; });
    });
    return Object.keys(count).map(function(team){ return { team: team, count: count[team], weeks: Object.keys(done).length }; });
  }

  /* Wochen-Awards: jede gespielte Woche neu vergeben, sammeln sich pro Team. teams = { Name: [Wochen] }, bei Gleichstand
     zählt die Woche für alle. Drei davon brauchen d.lineups. id nie ändern, das Archiv speichert sie. */
  function weekAwards(d){
    var L = global.PlaybookLineups, all = teamGames(d.scoreboard), names = {}, weeks = [];
    (d.standings || []).forEach(function(s){ names[s.id] = s.name; });
    all.forEach(function(g){ if(weeks.indexOf(g.week) < 0) weeks.push(g.week); });
    function margin(g){ return g.my - g.them; }
    function my(g){ return g.my; }
    function won(w){ return w.games.filter(function(g){ return margin(g) > 0; }); }
    function lost(w){ return w.games.filter(function(g){ return margin(g) < 0; }); }
    function low(value){ return function(x){ return -value(x); }; }
    var defs = [
      ['week-win', '👑', 'Wochensieger', 'meiste Punkte der Liga', function(w){ return topAll(w.games, my); }],
      ['week-player', '🌟', 'Spieler der Woche', 'bester aufgestellter Spieler', function(w){
        return topAll((w.lineups ? L.weekRoster(d.lineups, w.week) : []).filter(function(p){ return p.started; }), function(p){ return p.points; }).map(function(p){ return { team: names[p.teamId] }; });
      }],
      ['week-eleven', '🏅', 'Elf der Woche', 'meiste Spieler im Team der Woche', function(w){
        var count = {};
        (w.lineups ? L.weekTeam(d.lineups, w.week, d.scoreboard).rows : []).forEach(function(r){ count[r.team] = (count[r.team] || 0) + 1; });
        return topAll(Object.keys(count).map(function(t){ return { team: t, n: count[t] }; }), function(x){ return x.n; });
      }],
      ['week-blowout', '💥', 'Kantersieg', 'höchster Sieg', function(w){ return topAll(won(w), margin); }],
      ['week-thriller', '😅', 'Krimi', 'knappster Sieg', function(w){ return topAll(won(w), low(margin)); }],
      ['week-lineup', '🧠', 'Goldenes Händchen', 'am wenigsten auf der Bank verschenkt', function(w){
        return topAll((w.lineups ? d.standings || [] : []).filter(function(s){ return w.games.some(function(g){ return g.team === s.name; }); }).map(function(s){
          var used = L.weekRoster(d.lineups, w.week, s.id).reduce(function(sum, p){ return sum + (p.started ? p.points : 0); }, 0);
          return { team: s.name, gap: Math.round((L.best(d.lineups, w.week, s.id).total - used) * 100) / 100 };
        }), low(function(x){ return x.gap; }));
      }],
      ['week-last', '🏮', 'Rote Laterne', 'wenigste Punkte der Liga', function(w){ return topAll(w.games, low(my)); }],
      ['week-unlucky', '💔', 'Pech der Woche', 'meiste Punkte und trotzdem verloren', function(w){ return topAll(lost(w), my); }],
      ['week-lucky', '🤞', 'Duselsieg', 'wenigste Punkte und trotzdem gewonnen', function(w){ return topAll(won(w), low(my)); }]
    ];
    return defs.map(function(x){
      var teams = {};
      weeks.forEach(function(week){
        x[4]({ week: week, games: all.filter(function(g){ return g.week === week; }), lineups: !!(L && d.lineups && d.lineups.weeks[week]) }).forEach(function(r){
          var list = teams[r.team] = teams[r.team] || [];
          if(list.indexOf(week) < 0) list.push(week);
        });
      });
      return { id: x[0], icon: x[1], title: x[2], text: x[3], teams: teams };
    }).filter(function(a){ return Object.keys(a.teams).length; });
  }

  /* Manager des Monats: vier Mal pro Saison, der letzte Abschnitt reicht über die Playoffs (alle zehn Teams spielen weiter).
     In jeder Disziplin bekommt das beste Team so viele Punkte, wie es Teams gibt, das letzte einen, Gleichstand teilt den besseren
     Rang. Bei gleicher Summe entscheidet der höhere Punkteschnitt. gain vergleicht mit den eigenen Wochen davor, darum zählt es
     im September nicht. Braucht lineups.js und d.lineups, sonst leer. done: alle Wochen gespielt, erst dann ist vergeben.
     Gezählt werden nur vollständig gespielte Wochen. id nie ändern, das Archiv und data/month-awards.json speichern sie. */
  var MONTHS = [['month-1', 'September', 1, 4], ['month-2', 'Oktober', 5, 8], ['month-3', 'November', 9, 12], ['month-4', 'Dezember', 13, 17]];
  function monthAwards(d){
    var L = global.PlaybookLineups, games = teamGames(d.scoreboard), full = {};
    if(!L || !d.lineups) return [];
    (d.scoreboard || []).forEach(function(w){
      full[w.week] = !!(w.games || []).length && !!d.lineups.weeks[w.week] && w.games.every(function(g){ return g.winner === 'HOME' || g.winner === 'AWAY' || g.winner === 'TIE'; });
    });
    function mean(list){ return list.reduce(function(s, g){ return s + g.my; }, 0) / list.length; }
    return MONTHS.map(function(m){
      var weeks = [];
      for(var w = m[2]; w <= m[3]; w++) if(full[w]) weeks.push(w);
      var rows = (d.standings || []).map(function(s){
        var mine = games.filter(function(g){ return g.team === s.name; });
        var now = mine.filter(function(g){ return weeks.indexOf(g.week) >= 0; }), before = mine.filter(function(g){ return g.week < m[2]; }), used = 0, best = 0;
        if(!now.length) return null;
        now.forEach(function(g){
          used += L.weekRoster(d.lineups, g.week, s.id).reduce(function(sum, p){ return sum + (p.started ? p.points : 0); }, 0);
          best += L.best(d.lineups, g.week, s.id).total;
        });
        function count(test){ return now.filter(test).length; }
        var wins = count(function(g){ return g.my > g.them; }), ties = count(function(g){ return g.my === g.them; });
        return { team: s.name, wins: wins, losses: now.length - wins - ties, ties: ties, avg: mean(now), lineup: best ? used / best * 100 : 0, gain: before.length ? mean(now) - mean(before) : null };
      }).filter(Boolean);
      var parts = [function(r){ return r.wins + r.ties / 2; }, function(r){ return r.avg; }, function(r){ return r.lineup; }];
      if(rows.length && rows.every(function(r){ return r.gain !== null; })) parts.push(function(r){ return r.gain; });
      rows.forEach(function(r){
        r.parts = parts.map(function(value){ return rows.length - rows.filter(function(o){ return value(o) > value(r) + 1e-9; }).length; });
        r.total = r.parts.reduce(function(a, b){ return a + b; }, 0);
      });
      rows.sort(function(a, b){ return b.total - a.total || b.avg - a.avg; });
      return { id: m[0], month: m[1], from: m[2], to: m[3], weeks: weeks, done: weeks.length === m[3] - m[2] + 1, max: rows.length * parts.length, rows: rows,
        teams: rows.filter(function(r){ return r.total === rows[0].total && r.avg === rows[0].avg; }).map(function(r){ return r.team; }) };
    }).filter(function(m){ return m.weeks.length; });
  }
  /* «3 von 4 Spielen gewonnen, 177.4 Punkte pro Woche …» */
  function monthText(m, r){
    return r.wins + ' von ' + m.weeks.length + (m.weeks.length === 1 ? ' Spiel' : ' Spielen') + ' gewonnen, ' + num(r.avg) + ' Punkte pro Woche, ' + Math.round(r.lineup) + ' Prozent aus dem Kader geholt' +
      (r.gain === null ? '' : ', ' + signed(r.gain) + ' gegenüber den Wochen davor') + '.';
  }

  /* Nur die vergebenen Monate, in der Form, die auch ins Archiv kommt */
  function monthSummary(d, file, year){
    return monthAwards(d).filter(function(m){ return m.done; }).map(function(m){
      return { id: m.id, month: m.month, teams: m.teams, total: m.rows[0].total, max: m.max, text: monthText(m, m.rows[0]), laudatio: monthLaudatio(file, year, m) };
    });
  }
  /* Text aus data/month-awards.json, sonst null. Passt er nicht zum Sieger (Punktekorrektur von ESPN), gilt er nicht. */
  function monthLaudatio(file, year, m){
    var t = file && Number(file.season) === Number(year) && m.done && (file.texts || {})[m.id];
    return t && t.team === m.teams[0] ? { headline: t.headline, text: t.text } : null;
  }

  /* Adresse der Laudatio auf der News-Seite, passend zu add() in news-artikel.js */
  function monthArticleId(year, m){ return year + '-w' + String(m.to).padStart(2, '0') + '-manager-des-monats'; }

  /* MVP der Saison: Jeder Starter wird in jedem gespielten Duell gedanklich durch einen durchschnittlichen Starter seiner
     Position ersetzt (Schnitt aller Starter der Liga in dieser Woche). Kippt das Resultat, hat er den Sieg gerettet.
     saves = gerettete Siege, in Halbfinale und Finale doppelt, ein gerettetes Unentschieden zählt halb. edge = Punkte über
     dem Schnitt, entscheidet bei Gleichstand. Gerechnet pro Spieler und Team, denn nach einem Trade beginnt er beim neuen
     Team von vorn. Braucht lineups.js und d.lineups, sonst leer. */
  function mvpRanking(d){
    var L = global.PlaybookLineups, cb = (d.bracket && d.bracket.champBracket) || {}, rows = {}, starters = {}, ids = {};
    if(!L || !d.lineups) return [];
    (d.standings || []).forEach(function(s){ ids[s.name] = s.id; });
    function playoff(g){
      function plays(m){ return !!m && m.week === g.week && [m.teamA, m.teamB].some(function(t){ return t && t.name === g.team; }); }
      return plays(cb.final) ? 'Finale' : plays(cb.semiA) || plays(cb.semiB) ? 'Halbfinale' : '';
    }
    function result(margin){ return margin > 0 ? 1 : margin < 0 ? 0 : 0.5; }
    teamGames(d.scoreboard).forEach(function(g){
      if(!d.lineups.weeks[g.week]) return;
      var wk = starters[g.week];
      if(!wk){
        wk = starters[g.week] = { list: L.weekRoster(d.lineups, g.week).filter(function(p){ return p.started && p.pos; }), sum: {}, n: {} };
        wk.list.forEach(function(p){ wk.sum[p.pos] = (wk.sum[p.pos] || 0) + p.points; wk.n[p.pos] = (wk.n[p.pos] || 0) + 1; });
      }
      wk.list.forEach(function(p){
        if(p.teamId !== ids[g.team]) return;
        var r = rows[p.id + '|' + g.team] = rows[p.id + '|' + g.team] || { name: p.name, pos: p.pos === 'DST' ? 'DEF' : p.pos, team: g.team, points: 0, edge: 0, saves: 0, weeks: [] };
        var more = p.points - wk.sum[p.pos] / wk.n[p.pos], saved = result(g.my - g.them) - result(g.my - g.them - more), stage = playoff(g);
        r.points += p.points;
        r.edge += more;
        if(saved > 0){ r.saves += saved * (stage ? 2 : 1); r.weeks.push({ week: g.week, stage: stage }); }
      });
    });
    return Object.keys(rows).map(function(k){ rows[k].edge = Math.round(rows[k].edge * 10) / 10; return rows[k]; })
      .sort(function(a, b){ return b.saves - a.saves || b.edge - a.edge || b.points - a.points; });
  }
  function savesText(n){ return (n % 1 ? num(n) : n) + (n === 1 ? ' geretteter Sieg' : ' gerettete Siege'); }
  function savedWeeks(r){
    var normal = r.weeks.filter(function(w){ return !w.stage; }).map(function(w){ return w.week; });
    return (normal.length ? ['Woche ' + joinNames(normal)] : []).concat(r.weeks.filter(function(w){ return w.stage; }).map(function(w){ return w.stage + ' doppelt'; })).join(', ');
  }

  function topFive(ranking){
    return ranking.slice(0, 5).map(function(r){ return { name: r.name, pos: r.pos, team: r.team, saves: r.saves, edge: r.edge, where: savedWeeks(r) }; });
  }
  /* Zwischenstand der MVP-Wertung während der Saison, nach dem Finale leer */
  function mvpRace(d){ return isOver(d.bracket) ? [] : topFive(mvpRanking(d)); }

  /* Bester Starter des Siegers im Finale, nach Punkten. Bei Gleichstand mehrere. */
  function finalsMvp(d){
    var L = global.PlaybookLineups;
    if(!L || !d.lineups || !isOver(d.bracket)) return [];
    var f = d.bracket.champBracket.final, champ = f.winner === 'A' ? f.teamA : f.teamB;
    return topAll(L.weekRoster(d.lineups, f.week, champ.id).filter(function(p){ return p.started; }), function(p){ return p.points; }).map(function(p){
      return { name: p.name, pos: p.pos === 'DST' ? 'DEF' : p.pos, team: champ.name, points: p.points };
    });
  }

  /* player und detail nur bei den Spieler-Awards (MVP): text enthält beides und reicht für alle anderen Anzeigen. */
  function awards(d){
    var out = [];
    function add(icon, title, teams, text){ if(teams.length) out.push({ icon: icon, title: title, teams: teams, text: text }); }
    function addPlayers(icon, title, list, detail, extra){
      if(!list.length) return;
      var names = joinNames(list.map(function(p){ return p.name + ' (' + p.pos + ')'; }));
      out.push(Object.assign({ icon: icon, title: title, teams: list.map(function(p){ return p.team; }).filter(function(t, i, all){ return all.indexOf(t) === i; }), text: names + ': ' + detail, player: names, detail: detail }, extra));
    }
    var names = {};
    (d.standings || []).forEach(function(s){ names[s.id] = s.name; });

    if(isOver(d.bracket)){
      var f = d.bracket.champBracket.final, aWon = f.winner === 'A';
      add('🏆', 'Meistertitel', [(aWon ? f.teamA : f.teamB).name], 'Finale gegen ' + (aWon ? f.teamB : f.teamA).name + ' mit ' + num(aWon ? f.scoreA : f.scoreB) + ' – ' + num(aWon ? f.scoreB : f.scoreA) + ' gewonnen.');
    }
    /* Der MVP wird erst nach dem Finale gekürt, vorher gibt es nur das MVP-Rennen, siehe mvpRace() */
    var ranking = isOver(d.bracket) ? mvpRanking(d) : [], best = ranking.filter(function(r){ return r.edge > 0 && r.saves === ranking[0].saves && r.edge === ranking[0].edge; });
    if(best.length) addPlayers('💎', 'MVP der Saison', best, (best[0].saves ? savesText(best[0].saves) + (best.length === 1 ? ' (' + savedWeeks(best[0]) + ')' : '') + ' und ' : '') + num(best[0].edge) + ' Punkte mehr als ein durchschnittlicher Starter seiner Position.',
      { ranking: topFive(ranking) });
    var star = finalsMvp(d);
    if(star.length) addPlayers('🏈', 'Finals-MVP', star, num(star[0].points) + ' Punkte im Finale, der beste Starter des Meisters.');
    var pf = topAll(d.standings || [], function(s){ return s.pointsFor; });
    if(pf.length) add('🔥', 'Punktemaschine', pf.map(function(s){ return s.name; }), num(pf[0].pointsFor) + ' Punkte in der Liga-Phase.');

    var games = teamGames(d.scoreboard);
    var week = topAll(games, function(g){ return g.my; });
    if(week.length) add('🚀', 'Beste Team-Woche', week.map(function(g){ return g.team; }), num(week[0].my) + ' Punkte in Woche ' + week.map(function(g){ return g.week; }).join(' und ') + '.');

    var perf = topAll((((d.seasonStats || {}).records || {}).topWeeklyPerformances) || [], function(p){ return p.points; });
    if(perf.length) add('⭐', 'Beste Spieler-Woche', perf.map(function(p){ return p.team; }), perf.map(function(p){ return p.name + ' (' + p.pos + ') in Woche ' + p.week; }).join(', ') + ' mit ' + num(perf[0].points) + ' Punkten.');

    var elite = topAll(weekTeamCounts(d), function(t){ return t.count; });
    if(elite.length) add('🏅', 'Dauergast im Team der Woche', elite.map(function(t){ return t.team; }), elite[0].count + (elite[0].count === 1 ? ' Nomination in ' : ' Nominationen in ') + elite[0].weeks + (elite[0].weeks === 1 ? ' Woche.' : ' Wochen.'));

    /* Verletzt verpasste Spiele zählen mit dem Schnitt des Spielers, siehe scripts/transaction-analyses.mjs */
    function credited(x){ return x.credit ? ' (mit Gutschrift für Verletzte)' : ''; }
    var trades = topAll(((d.analyses || {}).tradeBalance || []).filter(function(t){ return t.best && t.best.net > 0; }), function(t){ return t.best.net; });
    if(trades.length) add('🤝', 'Bester Trade', trades.map(function(t){ return t.name; }), trades.map(function(t){ return t.best.title.replace(/^Trade: /, ''); }).join(', ') + ', ' + signed(trades[0].best.net) + ' Punkte' + credited(trades[0].best) + '.');
    var waiver = topAll((d.analyses || {}).waiverBalance || [], function(t){ return t.moves ? t.net / t.moves : null; });
    if(waiver.length) add('🧲', 'Bestes Händchen am Waiver Wire', waiver.map(function(t){ return t.name; }), signed(waiver[0].net / waiver[0].moves) + ' Punkte pro Transfer' + credited(waiver[0]) + ', bei ' + waiver.map(function(t){ return t.moves; }).join(' bzw. ') + (waiver[waiver.length - 1].moves === 1 ? ' Transfer.' : ' Transfers.'));

    var draft = draftReview(d.power, d.seasonStats, d.lineups && d.lineups.injuries);
    var skill = draft.picks.filter(function(p){ return p.pos !== 'K' && p.pos !== 'DST'; });
    function pickText(p){ return p.name + ' in Runde ' + p.round + ': als ' + p.pos + ' Nummer ' + p.draftRank + ' gedraftet, auf Rang ' + p.finishRank + ' gelandet.'; }
    if(Object.keys(((d.seasonStats || {}).players) || {}).length){
      var hit = topAll(skill, function(p){ return p.value; }), miss = topAll(skill.filter(function(p){ return !p.hurt; }), function(p){ return -p.value; });
      add('🎯', 'Draft-Volltreffer', hit.map(function(p){ return p.team; }), hit.map(pickText).join(' '));
      add('💸', 'Draft-Fehlgriff', miss.map(function(p){ return p.team; }), miss.map(pickText).join(' '));
    }

    var ap = allPlay(d.scoreboard);
    var bad = topAll(ap.filter(function(r){ return r.luck < 0; }), function(r){ return -r.luck; });
    var good = topAll(ap.filter(function(r){ return r.luck > 0; }), function(r){ return r.luck; });
    if(bad.length) add('😭', 'Pechvogel', bad.map(function(r){ return r.team; }), num(-bad[0].luck) + ' Siege weniger, als die Punkte wert waren.');
    if(good.length) add('🍀', 'Glückskind', good.map(function(r){ return r.team; }), num(good[0].luck) + ' Siege mehr, als die Punkte wert waren.');

    /* Gegenpunkte pro Woche in der Liga-Phase, gleich gerechnet wie «Gegner-Schnitt» auf der Team-Seite */
    var hard = topAll((d.standings || []).filter(function(s){ return played(s) > 0 && s.pointsAgainst > 0; }), perWeekAgainst);
    if(hard.length) add('🧗', 'Härtester Spielplan', hard.map(function(s){ return s.name; }), num(perWeekAgainst(hard[0])) + ' Punkte pro Woche von den Gegnern kassiert.');

    var st = (d.seasonStats || {}).teams || {};
    var bench = topAll(Object.keys(st).map(function(id){ return { name: names[id], v: st[id].benchGapTotal || 0, games: st[id].games }; }).filter(function(t){ return t.name && t.v > 0; }), function(t){ return t.v; });
    if(bench.length) add('🪑', 'Bank-Krone', bench.map(function(t){ return t.name; }), num(bench[0].v) + ' Punkte in ' + bench[0].games + ' Wochen auf der Bank liegen gelassen.');
    return out;
  }

  /* ---- Saison-Archiv: was über den Saisonwechsel hinaus bleiben soll ----
     data/season-archive.json, geschrieben von scripts/archive-season.mjs im Dienstags-Sync, sobald das Finale entschieden ist:
     { seasons: { 2026: { teams: { id: Name }, season, hallOfFame, awards, weekAwards, monthAwards, records } } }. season und hallOfFame haben das
     Format von league-history.json. Ein Eintrag von Hand in league-history.json hat immer Vorrang. */

  /* Rekorde, die es erst ab 2026 gibt. id nie ändern, danach werden die Jahre verglichen. low: der kleinste Wert gewinnt. */
  var LOW_RECORDS = ['closest-win', 'cheapest-win', 'worst-week'];
  function records(d){
    var out = [], names = {}, games = teamGames(d.scoreboard), st = (d.seasonStats || {}).teams || {};
    (d.standings || []).forEach(function(s){ names[s.id] = s.name; });
    function add(id, title, list, value, display, team, text){
      var low = LOW_RECORDS.indexOf(id) >= 0, best = topAll(list, function(x){ return low ? -value(x) : value(x); });
      if(best.length) out.push({ id: id, title: title, value: Math.round(value(best[0]) * 100) / 100, display: display(value(best[0])), teams: best.map(team).filter(function(t, i, all){ return all.indexOf(t) === i; }), text: text ? best.map(text).join(', ') : '' });
    }
    function gameTeam(g){ return g.team; }
    function against(g){ return 'Woche ' + g.week + ' gegen ' + g.opp; }
    function margin(g){ return g.my - g.them; }
    function my(g){ return g.my; }
    var won = games.filter(function(g){ return margin(g) > 0; }), lost = games.filter(function(g){ return margin(g) < 0; });
    add('biggest-win', 'Höchster Sieg', won, margin, function(v){ return '+' + num(v); }, gameTeam, against);
    add('closest-win', 'Knappster Sieg', won, margin, function(v){ return '+' + num(v); }, gameTeam, against);
    add('bitter-loss', 'Bitterste Niederlage', lost, my, num, gameTeam, against);
    add('cheapest-win', 'Billigster Sieg', won, my, num, gameTeam, against);
    add('worst-week', 'Schwächste Woche', games, my, num, gameTeam, against);
    function teamField(id, title, field, display, text){
      add(id, title, Object.keys(st).filter(function(k){ return names[k] && st[k][field] > 0; }), function(k){ return st[k][field]; }, display, function(k){ return names[k]; }, null);
      if(text && out.length && out[out.length - 1].id === id) out[out.length - 1].text = text;
    }
    teamField('win-streak', 'Längste Siegesserie', 'longestWinStreak', function(v){ return v + (v === 1 ? ' Sieg' : ' Siege'); }, 'in Folge');
    teamField('week-highs', 'Meiste Wochenbestwerte', 'weeksAsHighScorer', function(v){ return v + 'x'; }, 'meiste Punkte der Liga');
    add('week-team', 'Meiste Spieler im Team der Woche', weekTeamCounts(d), function(t){ return t.count; }, String, function(t){ return t.team; }, null);
    if(out.length && out[out.length - 1].id === 'week-team') out[out.length - 1].text = 'Nominationen in einer Saison';
    add('most-moves', 'Fleissigster Transfermarkt', ((d.analyses || {}).waiverBalance || []).filter(function(t){ return t.moves > 0; }), function(t){ return t.moves; }, String, function(t){ return t.name; }, null);
    if(out.length && out[out.length - 1].id === 'most-moves') out[out.length - 1].text = 'Transfers in einer Saison';
    add('hardest-schedule', 'Härtester Spielplan', (d.standings || []).filter(function(s){ return played(s) > 0 && s.pointsAgainst > 0; }), perWeekAgainst, num, function(s){ return s.name; }, null);
    if(out.length && out[out.length - 1].id === 'hardest-schedule') out[out.length - 1].text = 'Gegenpunkte pro Woche';
    return out;
  }
  function played(s){ return s.wins + s.losses + (s.ties || 0); }
  function perWeekAgainst(s){ return s.pointsAgainst / played(s); }

  /* Bestwert pro Rekord über alle archivierten Jahre und die laufende Saison. live: records() der laufenden Saison. */
  function bestRecords(archive, year, live){
    var seasons = (archive && archive.seasons) || {}, all = {}, order = [];
    function take(list, y, isLive){
      (list || []).forEach(function(x){
        if(!all[x.id]){ all[x.id] = []; order.push(x.id); }
        all[x.id].push({ x: x, year: y, live: isLive });
      });
    }
    /* Ist das Jahr schon archiviert, gilt das Archiv */
    if(!seasons[year]) take(live, year, true);
    Object.keys(seasons).forEach(function(y){ take(seasons[y].records, Number(y), false); });
    return order.map(function(id){
      var low = LOW_RECORDS.indexOf(id) >= 0, best = topAll(all[id], function(e){ return low ? -e.x.value : e.x.value; }), x = best[0].x;
      return { id: id, title: x.title, display: x.display, years: best.map(function(e){ return e.year; }).sort(), live: best.some(function(e){ return e.live; }), text: best.length === 1 ? x.text : '',
        teams: best.reduce(function(t, e){ return t.concat(e.x.teams); }, []).filter(function(t, i, list){ return list.indexOf(t) === i; }) };
    });
  }

  /* Bestwerte der laufenden Saison, gleiche drei Kategorien wie hallOfFame in league-history.json. Nur entschiedene Spiele. */
  function seasonSummary(year, scoreboard, standings, seasonStats){
    var season = topAll(standings || [], function(s){ return s.pointsFor; })[0], week = topAll(teamGames(scoreboard), function(g){ return g.my; })[0];
    var p = (((seasonStats || {}).records || {}).topWeeklyPerformances || [])[0];
    return {
      year: year,
      bestTeamSeason: season ? { team: season.name, points: season.pointsFor } : null,
      bestTeamWeek: week ? { team: week.team, week: week.week, points: week.my } : null,
      bestPlayerWeek: p ? { player: p.name, pos: p.pos, team: p.team, week: p.week, points: p.points } : null
    };
  }

  /* Nach dem Finale zählt die laufende Saison sofort als abgeschlossen (Meister, Endplatzierung, Rekorde),
     auch wenn sie in league-history.json noch nicht von Hand eingetragen ist. Ein Eintrag dort hat Vorrang. */
  function closeSeason(history, year, standings, summary, bracket){
    if(!isOver(bracket)) return;
    var place = placements(bracket), cb = bracket.champBracket;
    var rows = (standings || []).map(function(s){
      return { rank: place[s.id], name: s.name, wins: s.wins, losses: s.losses, ties: s.ties, pointsFor: s.pointsFor };
    }).sort(function(a, b){ return a.rank - b.rank; });
    function match(m){
      return m && m.winner ? { week: m.week, team1: m.teamA.name, seed1: m.teamA.seed, score1: m.scoreA, team2: m.teamB.name, seed2: m.teamB.seed, score2: m.scoreB, winner: (m.winner === 'A' ? m.teamA : m.teamB).name } : null;
    }
    history.seasons = history.seasons || {};
    if(!history.seasons[year]) history.seasons[year] = {
      champion: rows[0].name, runnerUp: rows[1].name, thirdPlace: cb.thirdPlace && cb.thirdPlace.winner ? rows[2].name : null, finalStandings: rows,
      playoffs: { winnersBracket: { semifinal: [match(cb.semiA), match(cb.semiB)].filter(Boolean), championship: match(cb.final), thirdPlaceGame: match(cb.thirdPlace) },
        consolationBracket: { fifthPlaceGame: match((bracket.consBracket || {}).place56) } }
    };
    addToHall(history, 'champions', year, { team: history.seasons[year].champion });
    addToHall(history, 'mostTeamPointsSeason', year, summary.bestTeamSeason);
    addToHall(history, 'mostTeamPointsWeek', year, summary.bestTeamWeek);
    addToHall(history, 'mostPlayerPointsWeek', year, summary.bestPlayerWeek);
  }
  function addToHall(history, key, year, entry){
    var hof = history.hallOfFame = history.hallOfFame || {};
    hof[key] = hof[key] || [];
    if(entry && !hof[key].some(function(x){ return x.year === year; })) hof[key].push(Object.assign({ year: year }, entry));
  }

  /* league-history.json, ergänzt um archivierte Jahre, die dort noch fehlen */
  function withArchive(history, archive){
    history = history || {};
    history.seasons = history.seasons || {};
    var seasons = (archive && archive.seasons) || {};
    Object.keys(seasons).forEach(function(y){
      if(!history.seasons[y] && seasons[y].season) history.seasons[y] = seasons[y].season;
      Object.keys(seasons[y].hallOfFame || {}).forEach(function(key){
        seasons[y].hallOfFame[key].forEach(function(entry){ addToHall(history, key, Number(y), entry); });
      });
    });
    return history;
  }

  /* Awards aus den Jahren vor dem Archiv: nur, was die Hall of Fame von ESPN hergibt */
  function oldAwards(history, year){
    var s = (history.seasons || {})[year] || {}, hof = history.hallOfFame || {}, out = [];
    function entry(key){ return (hof[key] || []).filter(function(x){ return x.year === year; })[0]; }
    var f = s.playoffs && s.playoffs.winnersBracket && s.playoffs.winnersBracket.championship, first = f && f.team1 === f.winner;
    if(s.champion) out.push({ icon: '🏆', title: 'Meistertitel', teams: [s.champion], text: 'Finale gegen ' + s.runnerUp + (f ? ' mit ' + num(first ? f.score1 : f.score2) + ' – ' + num(first ? f.score2 : f.score1) : '') + ' gewonnen.' });
    var pf = entry('mostTeamPointsSeason'), week = entry('mostTeamPointsWeek'), p = entry('mostPlayerPointsWeek');
    if(pf) out.push({ icon: '🔥', title: 'Punktemaschine', teams: [pf.team], text: num(pf.points) + ' Punkte in der Saison.' });
    if(week) out.push({ icon: '🚀', title: 'Beste Team-Woche', teams: [week.team], text: num(week.points) + ' Punkte in Woche ' + week.week + '.' });
    if(p) out.push({ icon: '⭐', title: 'Beste Spieler-Woche', teams: [p.team], text: p.player + ' (' + p.pos + ') in Woche ' + p.week + ' mit ' + num(p.points) + ' Punkten.' });
    return out;
  }
  /* [{ year, awards, weekly, monthly }], neuestes Jahr zuerst. live, liveWeekly, liveMonthly: awards(), weekAwards() und die
     vergebenen Monate in der Form des Archivs, je von der laufenden Saison. */
  function awardsByYear(history, archive, year, live, liveWeekly, liveMonthly){
    var seasons = (archive && archive.seasons) || {}, years = [year];
    Object.keys((history && history.seasons) || {}).concat(Object.keys(seasons)).forEach(function(y){ if(years.indexOf(Number(y)) < 0) years.push(Number(y)); });
    return years.sort(function(a, b){ return b - a; }).map(function(y){
      return { year: y, awards: (seasons[y] && seasons[y].awards) || (y === year ? live : oldAwards(history, y)),
        weekly: (seasons[y] && seasons[y].weekAwards) || (y === year && liveWeekly) || [],
        monthly: (seasons[y] && seasons[y].monthAwards) || (y === year && liveMonthly) || [] };
    });
  }

  global.PlaybookSeason = {
    records: records, bestRecords: bestRecords, seasonSummary: seasonSummary, closeSeason: closeSeason, withArchive: withArchive, awardsByYear: awardsByYear, weekAwards: weekAwards, monthAwards: monthAwards, monthText: monthText, monthSummary: monthSummary, monthLaudatio: monthLaudatio, monthArticleId: monthArticleId,
    REGULAR_WEEKS: REGULAR_WEEKS, isOver: isOver, placements: placements, teamGames: teamGames, allPlay: allPlay,
    HURT_GAMES: HURT_GAMES, draftReview: draftReview, possibleDraft: possibleDraft, topAll: topAll, joinNames: joinNames, awards: awards, mvpRace: mvpRace, num: num, signed: signed
  };
})(window);
