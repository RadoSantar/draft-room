/* Fantasy Playbook – Rechenteil der Tipps (team-tips.js): erwartete Punkte pro Spiel, beste Aufstellung, Free Agents und
   Trades, die die eigene Startelf wirklich besser machen. Ohne Zugriff auf die Seite, läuft darum auch in Node.
   Ein Spieler ist { id, pos, e, … }, e sind die erwarteten Punkte pro Spiel aus expected().
   An der Saison 2026 nachgerechnet, siehe docs/session-log-2027-01-02-bessere-tipps.md. */
(function(global){
  /* Gleiche Plätze wie STARTER_SLOTS in scripts/scoring.mjs */
  var SLOTS = [['QB', ['QB'], 1], ['RB', ['RB'], 2], ['WR', ['WR'], 2], ['FLEX', ['RB', 'WR'], 2], ['TE', ['TE'], 2], ['K', ['K'], 1], ['DEF', ['DST'], 1]];
  var NFL_WEEKS = 18;
  /* So viele Spiele wiegt die Projektion. Am Saisonstart zählt fast nur sie, mit jedem Spiel mehr der Schnitt. Bei
     Kickern sagt der bisherige Schnitt kaum etwas aus. */
  var PROJ_GAMES = { QB: 12, RB: 8, WR: 6, TE: 6, K: 20 };
  /* Defenses: 2026 sagte weder der Schnitt noch die Projektion etwas über die nächsten Wochen (Korrelation 0).
     Darum gelten alle gleich viel (Liga-Schnitt 2026), und es gibt keinen Tipp, sie auszutauschen. */
  var DST_AVG = 7;

  function sum(list, fn){ return list.reduce(function(s, x){ return s + fn(x); }, 0); }

  /* proj ist bei ESPN die Projektion für den REST der Saison, darum durch die restlichen Spiele geteilt */
  function expected(pos, proj, total, games, lastWeek, bye){
    if(pos === 'DST') return DST_AVG;
    var left = Math.max(1, NFL_WEEKS - lastWeek - (bye > lastWeek ? 1 : 0)), k = PROJ_GAMES[pos];
    if(proj == null) return games ? total / games : 0;
    return (total + k * proj / left) / (games + k);
  }

  function byValue(a, b){ return b.e - a.e; }
  function lineup(players){
    var rest = players.slice().sort(byValue), starters = [];
    SLOTS.forEach(function(s){
      for(var n = 0; n < s[2]; n++){
        for(var i = 0; i < rest.length; i++) if(s[1].indexOf(rest[i].pos) >= 0){ starters.push({ slot: s[0], p: rest.splice(i, 1)[0] }); break; }
      }
    });
    return { starters: starters, bench: rest };
  }
  /* Punkte pro Woche, die die beste Aufstellung erwarten lässt */
  function strength(players){ return sum(lineup(players).starters, function(s){ return s.p.e; }); }
  function without(players, gone){ return players.filter(function(p){ return gone.indexOf(p) < 0; }); }

  /* Wer auf der Bank am wenigsten hilft: gemessen an einem durchschnittlichen Starter derselben Position */
  function weakest(players, norm){
    var bench = lineup(players).bench;
    return bench.sort(function(a, b){ return a.e / (norm[a.pos] || 1) - b.e / (norm[b.pos] || 1); })[0] || null;
  }

  /* Free Agents, nach Gewinn für die eigene Aufstellung. swap: wer dafür aus der Aufstellung fällt. */
  function upgrades(players, free, minGain){
    var now = lineup(players), base = sum(now.starters, function(s){ return s.p.e; });
    return free.map(function(f){
      var next = lineup(players.concat([f])), ids = next.starters.map(function(s){ return s.p; });
      var swap = now.starters.map(function(s){ return s.p; }).filter(function(p){ return ids.indexOf(p) < 0; })[0] || null;
      return { p: f, gain: sum(next.starters, function(s){ return s.p.e; }) - base, swap: swap };
    }).filter(function(u){ return u.gain >= minGain; }).sort(function(a, b){ return b.gain - a.gain; });
  }

  function pairs(list){
    var out = [];
    list.forEach(function(a, i){ out.push([a]); for(var j = i + 1; j < list.length; j++) out.push([a, list[j]]); });
    return out;
  }
  /* Was ein Spieler über dem Ersatz wert ist, den jeder haben kann. Erst das macht einen Quarterback (25 Punkte) und
     einen Running Back (12 Punkte) vergleichbar. Ersatz: der erste, der in der Liga nirgends mehr starten müsste. */
  var STARTERS = { QB: 1, RB: 3, WR: 3, TE: 2, K: 1, DST: 1 };
  function replacement(teams){
    var out = {};
    Object.keys(STARTERS).forEach(function(pos){
      var all = teams.reduce(function(list, t){ return list.concat(t.players.filter(function(p){ return p.pos === pos; })); }, []).sort(byValue);
      out[pos] = all.length ? all[Math.min(all.length - 1, STARTERS[pos] * teams.length)].e : 0;
    });
    return out;
  }
  /* Trades, bei denen BEIDE Aufstellungen besser werden und der Wert ungefähr aufgeht. Höchstens 2 Spieler pro Seite,
     die beste Idee pro Team. */
  function trades(mine, others, level, opt){
    function tradable(p){ return p.pos !== 'K' && p.pos !== 'DST'; }
    function worth(list){ return sum(list, function(p){ return Math.max(0, p.e - level[p.pos]); }); }
    var out = [], myBase = strength(mine), give = pairs(mine.filter(tradable)).map(function(g){ return { g: g, w: worth(g) }; });
    others.forEach(function(team){
      var best = null, base = strength(team.players);
      /* Nur wer bei mir in die Aufstellung käme, lohnt das Rechnen */
      var wanted = upgrades(mine, team.players.filter(tradable), 0.5).map(function(u){ return u.p; });
      pairs(team.players.filter(tradable)).forEach(function(get){
        if(!get.some(function(p){ return wanted.indexOf(p) >= 0; })) return;
        var gw = worth(get);
        give.forEach(function(x){
          if(Math.abs(x.w - gw) > Math.max(1, opt.maxGap * Math.max(x.w, gw))) return;
          var extra = 0.5 * (x.g.length + get.length - 2); /* einfache Trades bevorzugen */
          var a = strength(without(mine, x.g).concat(get)) - myBase;
          if(a < opt.min || (best && a - extra <= best.score)) return;
          var b = strength(without(team.players, get).concat(x.g)) - base;
          if(b < opt.min) return;
          var score = Math.min(a, b) - extra;
          if(!best || score > best.score) best = { team: team, give: x.g, get: get, mine: a, theirs: b, score: score };
        });
      });
      if(best) out.push(best);
    });
    return out.sort(function(a, b){ return b.score - a.score; });
  }

  var api = { SLOTS: SLOTS, expected: expected, lineup: lineup, strength: strength, weakest: weakest, upgrades: upgrades, replacement: replacement, trades: trades, without: without };
  if(typeof module === 'object' && module.exports) module.exports = api;
  else global.PlaybookTipsCalc = api;
})(typeof window === 'undefined' ? this : window);
