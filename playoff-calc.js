/* Fantasy Playbook – Rechenteil des Playoff-Rechners (playoff-rechner.html). Nur Rechnen, kein DOM.
   Regeln wie im Sync (scripts/sync-espn.mjs): die Top 2 jeder Conference kommen weiter, Gleichstände
   löst zuerst der Direktvergleich, dann die Punkte (sortByRecord()). Die Prozentzahlen folgen
   simulatePlayoffOdds(). Wird dort etwas geändert, hier nachziehen. */
(function(global){
  var REGULAR_WEEKS = 15, SPOTS = 2;
  var RUNS = 3000, PRIOR_GAMES = 4, DEFAULT_SCORE_SD = 28;
  var MAX_EXACT = 15; /* so viele offene Spiele werden vollständig durchgespielt (2^15 Ausgänge) */

  function decided(g){ return g.winner === 'HOME' || g.winner === 'AWAY' || g.winner === 'TIE'; }
  function gameKey(week, g){ return week + '-' + g.homeId + '-' + g.awayId; }
  function regular(scoreboard){
    return (scoreboard || []).filter(function(w){ return w.week <= REGULAR_WEEKS; }).sort(function(a, b){ return a.week - b.week; });
  }

  /* Letzte Woche der Liga-Phase, in der alle Spiele gewertet sind. */
  function lastWeek(scoreboard){
    var last = 0;
    regular(scoreboard).forEach(function(w){ if(w.week === last + 1 && w.games.length && w.games.every(decided)) last = w.week; });
    return last;
  }
  /* Jede Prozentzahl wäre falsch, wenn ESPN den Restspielplan nur teilweise liefert. */
  function isComplete(scoreboard, teams){
    var n = {};
    regular(scoreboard).forEach(function(w){ w.games.forEach(function(g){ n[g.homeId] = (n[g.homeId] || 0) + 1; n[g.awayId] = (n[g.awayId] || 0) + 1; }); });
    return teams.length > 0 && teams.every(function(t){ return n[t.id] === REGULAR_WEEKS; });
  }

  /* Ausgangslage nach Woche throughWeek. teams: [{ id, name, conf }]. replay = true behandelt alle
     späteren Wochen als offen, auch wenn sie schon gespielt sind. */
  function createState(scoreboard, teams, throughWeek, replay){
    var n = teams.length, idx = {}, i;
    teams.forEach(function(t, k){ idx[t.id] = k; });
    function zeros(len){ var a = []; for(i = 0; i < len; i++) a.push(0); return a; }
    var s = { teams: teams, n: n, throughWeek: throughWeek, wins: zeros(n), losses: zeros(n), ties: zeros(n), pf: zeros(n), h2hWins: zeros(n * n), h2hGames: zeros(n * n), open: [], confs: {} };
    teams.forEach(function(t, k){ (s.confs[t.conf] = s.confs[t.conf] || []).push(k); });
    var scores = teams.map(function(){ return []; });
    regular(scoreboard).forEach(function(w){
      w.games.forEach(function(g){
        var h = idx[g.homeId], a = idx[g.awayId];
        if((replay && w.week > throughWeek) || !decided(g)){ s.open.push({ key: gameKey(w.week, g), week: w.week, h: h, a: a }); return; }
        scores[h].push(g.homeScore); scores[a].push(g.awayScore);
        s.pf[h] += g.homeScore; s.pf[a] += g.awayScore;
        if(g.winner === 'TIE') addTie(s, h, a); else if(g.winner === 'HOME') addWin(s, h, a, 1); else addWin(s, a, h, 1);
      });
    });
    s.draws = drawScores(scores, s.open, throughWeek);
    return s;
  }
  function addWin(s, w, l, by){
    s.wins[w] += by; s.losses[l] += by;
    s.h2hWins[w * s.n + l] += by; s.h2hGames[w * s.n + l] += by; s.h2hGames[l * s.n + w] += by;
  }
  function addTie(s, a, b){
    s.ties[a]++; s.ties[b]++;
    s.h2hWins[a * s.n + b] += 0.5; s.h2hWins[b * s.n + a] += 0.5; s.h2hGames[a * s.n + b]++; s.h2hGames[b * s.n + a]++;
  }

  /* Die gewürfelten Punkte stehen einmal pro Ausgangslage fest. So ändern sich die Chancen nur durch
     die angetippten Resultate und nicht durch neuen Zufall. */
  function drawScores(scores, open, throughWeek){
    var all = [].concat.apply([], scores);
    var league = all.length ? sum(all) / all.length : 145, sq = 0, df = 0;
    var mean = scores.map(function(list){
      var own = list.length ? sum(list) / list.length : 0;
      list.forEach(function(x){ sq += (x - own) * (x - own); });
      df += Math.max(0, list.length - 1);
      return (sum(list) + PRIOR_GAMES * league) / (list.length + PRIOR_GAMES);
    });
    var sd = df >= 20 ? Math.sqrt(sq / df) : DEFAULT_SCORE_SD, seed = 7919 * (throughWeek + 1);
    function rand(){
      seed = (seed + 0x6D2B79F5) | 0;
      var x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    function gauss(){ return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()); }
    var out = new Float64Array(RUNS * open.length * 2), p = 0;
    for(var r = 0; r < RUNS; r++) for(var i = 0; i < open.length; i++){ out[p++] = mean[open[i].h] + sd * gauss(); out[p++] = mean[open[i].a] + sd * gauss(); }
    return out;
  }
  function sum(list){ return list.reduce(function(a, b){ return a + b; }, 0); }

  /* Bilanz und Direktvergleich als vergleichbare Zahlen. ESPN-Regel wie im Sync: bei drei oder mehr
     gleichauf liegenden Teams zählt der Direktvergleich nur, wenn alle gleich viele Duelle hatten. */
  function winPct(s, t){
    var played = s.wins[t] + s.losses[t] + s.ties[t];
    return played ? Math.round((s.wins[t] + s.ties[t] / 2) / played * 1e6) : 0;
  }
  function strengths(s, members){
    var pct = members.map(function(t){ return winPct(s, t); });
    var h2h = members.map(function(t, i){
      var w = 0, g = 0, level = 0;
      members.forEach(function(o, j){
        if(j === i || pct[j] !== pct[i]) return;
        level++; w += s.h2hWins[t * s.n + o]; g += s.h2hGames[t * s.n + o];
      });
      return { level: level, games: g, value: g ? w / g : 0.5 };
    });
    return members.map(function(t, i){
      var usable = h2h[i].level < 2 || members.every(function(o, j){ return pct[j] !== pct[i] || h2h[j].games === h2h[i].games; });
      return { t: t, pct: pct[i], level: h2h[i].level, h2h: h2h[i].level && usable ? h2h[i].value : 0 };
    });
  }
  /* > 0, wenn a vor b liegt; 0 = nur die Punkte können entscheiden */
  function compare(a, b){ return a.pct - b.pct || a.h2h - b.h2h; }
  function sorted(s, members){
    return strengths(s, members).sort(function(a, b){ return compare(b, a) || s.pf[b.t] - s.pf[a.t]; });
  }

  function applyPicks(s, picks, by){
    s.open.forEach(function(g){
      if(picks[g.key] === 'H') addWin(s, g.h, g.a, by); else if(picks[g.key] === 'A') addWin(s, g.a, g.h, by);
    });
  }

  /* 'in' / 'out' / 'open' je Team über alle Ausgänge der nicht angetippten Spiele. Künftige Punkte sind
     unbekannt: Liegen Teams auch im Direktvergleich gleichauf, ist der Platz zwischen ihnen offen. */
  function statuses(s, openGames){
    var always = [], ever = [], i, confs = Object.keys(s.confs).map(function(c){ return s.confs[c]; });
    for(i = 0; i < s.n; i++){ always.push(true); ever.push(false); }
    if(openGames.length > MAX_EXACT){
      var left = s.teams.map(function(){ return 0; });
      openGames.forEach(function(g){ left[g.h]++; left[g.a]++; });
      confs.forEach(function(m){
        m.forEach(function(t){
          var now = s.wins[t] + s.ties[t] / 2, reach = 0, gone = 0;
          m.forEach(function(o){
            if(o === t) return;
            var other = s.wins[o] + s.ties[o] / 2;
            if(other + left[o] >= now) reach++;
            if(other > now + left[t]) gone++;
          });
          always[t] = reach < SPOTS; ever[t] = gone < SPOTS;
        });
      });
    } else {
      var total = Math.pow(2, openGames.length), prev = 0, first = true;
      for(var mask = 0; mask < total; mask++){
        /* nur die Spiele umdrehen, die sich zum vorigen Ausgang ändern */
        for(i = 0; i < openGames.length; i++){
          var g = openGames[i], bit = (mask >> i) & 1;
          if(first) addWin(s, bit ? g.h : g.a, bit ? g.a : g.h, 1);
          else if(bit !== ((prev >> i) & 1)){ addWin(s, bit ? g.a : g.h, bit ? g.h : g.a, -1); addWin(s, bit ? g.h : g.a, bit ? g.a : g.h, 1); }
        }
        first = false; prev = mask;
        confs.forEach(function(m){
          var str = strengths(s, m);
          str.forEach(function(x){
            var ahead = 0, level = 0;
            str.forEach(function(o){ if(o === x) return; var c = compare(o, x); if(c > 0) ahead++; else if(c === 0) level++; });
            if(ahead + level >= SPOTS) always[x.t] = false;
            if(ahead < SPOTS) ever[x.t] = true;
          });
        });
      }
      openGames.forEach(function(g, k){ var bit = (prev >> k) & 1; addWin(s, bit ? g.h : g.a, bit ? g.a : g.h, -1); });
    }
    return always.map(function(a, k){ return a ? 'in' : (ever[k] ? 'open' : 'out'); });
  }

  function chances(s, picks){
    var count = s.teams.map(function(){ return 0; }), basePf = s.pf, m = s.open.length, winner = new Array(m);
    var confs = Object.keys(s.confs).map(function(c){ return s.confs[c]; });
    for(var r = 0; r < RUNS; r++){
      s.pf = basePf.slice();
      for(var i = 0; i < m; i++){
        var g = s.open[i], hs = s.draws[(r * m + i) * 2], as = s.draws[(r * m + i) * 2 + 1], pick = picks[g.key];
        /* widerspricht der Würfel dem getippten Sieger, tauschen die Teams ihre Punkte */
        if(pick && (hs >= as) !== (pick === 'H')){ var x = hs; hs = as; as = x; }
        s.pf[g.h] += hs; s.pf[g.a] += as;
        winner[i] = hs >= as;
        addWin(s, winner[i] ? g.h : g.a, winner[i] ? g.a : g.h, 1);
      }
      confs.forEach(function(c){ sorted(s, c).slice(0, SPOTS).forEach(function(t){ count[t.t]++; }); });
      for(i = 0; i < m; i++) addWin(s, winner[i] ? s.open[i].h : s.open[i].a, winner[i] ? s.open[i].a : s.open[i].h, -1);
    }
    s.pf = basePf;
    return count.map(function(c){ return c / RUNS; });
  }

  /* picks: { 'woche-heimId-gastId': 'H' | 'A' }. Liefert je Conference die Tabelle mit den getippten
     Resultaten und die vier Playoff-Teams nach Setzplatz. */
  function evaluate(s, picks){
    var pct = chances(s, picks);
    applyPicks(s, picks, 1);
    var status = statuses(s, s.open.filter(function(g){ return !picks[g.key]; }));
    var tables = {}, qualified = [];
    Object.keys(s.confs).sort().reverse().forEach(function(c){
      var order = sorted(s, s.confs[c]);
      tables[c] = order.map(function(x, i){
        var t = x.t, tied = order.filter(function(o){ return o !== x && o.pct === x.pct; });
        return {
          id: s.teams[t].id, name: s.teams[t].name, rank: i + 1, wins: s.wins[t], losses: s.losses[t], ties: s.ties[t], pointsFor: s.pf[t],
          tie: !tied.length ? '' : (tied.some(function(o){ return o.h2h === x.h2h; }) ? 'points' : 'h2h'),
          status: status[t], chance: status[t] === 'in' ? 1 : (status[t] === 'out' ? 0 : pct[t])
        };
      });
      order.slice(0, SPOTS).forEach(function(x){ qualified.push(x.t); });
    });
    var seeds = sorted(s, qualified).map(function(x, i){ return { seed: i + 1, id: s.teams[x.t].id, name: s.teams[x.t].name }; });
    applyPicks(s, picks, -1);
    return { tables: tables, seeds: seeds };
  }

  global.PlaybookPlayoffs = { REGULAR_WEEKS: REGULAR_WEEKS, lastWeek: lastWeek, isComplete: isComplete, createState: createState, evaluate: evaluate };
})(typeof window === 'undefined' ? globalThis : window);
