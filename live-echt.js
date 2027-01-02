/* Fantasy Playbook – echte Live-Daten für live.js. Läuft im Browser und im GitHub-Lauf (scripts/live-aufstellungen.mjs).
   Aufstellungen: live-daten/woche.json, geschrieben vom GitHub-Lauf (braucht das Liga-Login).
   Punkte und Spielstände: öffentlich bei ESPN, holt der Browser selbst. */
(function(global){
  var P = global.LivePunkte;
  var PLAYERS = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/';
  var GAMES = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=';
  var FILE = 'https://raw.githubusercontent.com/RadoSantar/draft-room/claude/project-thread-7rl737/live-daten/woche.json';
  var EVERY = 30000, FILE_EVERY = 180000;
  var ABBR = { 1:'ATL',2:'BUF',3:'CHI',4:'CIN',5:'CLE',6:'DAL',7:'DEN',8:'DET',9:'GB',10:'TEN',11:'IND',12:'KC',13:'LV',14:'LAR',15:'MIA',16:'MIN',17:'NE',18:'NO',19:'NYG',20:'NYJ',21:'PHI',22:'ARI',23:'PIT',24:'LAC',25:'SF',26:'SEA',27:'TB',28:'WSH',29:'CAR',30:'JAX',33:'BAL',34:'HOU' };
  function json(url, options){
    return fetch(url, options).then(function(r){ if(!r.ok) throw new Error(r.status + ' ' + url); return r.json(); });
  }
  /* Rohdaten der Spieler einer Woche: { id: { name, pos, nfl, out, points (null = noch nichts), proj } } */
  function fetchPlayers(season, week, ids){
    var filter = { players: { filterIds: { value: ids.map(Number) }, filterStatsForTopScoringPeriodIds: { value: 2, additionalValue: ['11' + season + week] } } };
    return json(PLAYERS + season + '/segments/0/leaguedefaults/3?view=kona_player_info&scoringPeriodId=' + week, { headers: { 'x-fantasy-filter': JSON.stringify(filter) }, cache: 'no-store' }).then(function(d){
      var out = {};
      (d.players || []).forEach(function(e){
        var p = e.player, pos = p.defaultPositionId;
        function stat(source){
          return (p.stats || []).filter(function(s){ return s.scoringPeriodId === week && s.statSourceId === source && s.statSplitTypeId === 1 && s.seasonId === +season; })[0];
        }
        var real = stat(0), proj = stat(1);
        out[p.id] = { name: p.fullName.replace(' D/ST', ''), pos: pos, nfl: ABBR[p.proTeamId] || '', out: /^(OUT|INJURY_RESERVE|SUSPENSION)$/.test(p.injuryStatus || ''),
          points: real ? P.points(pos, real.stats || {}) : null, proj: proj ? Math.round(P.projection(pos, proj.stats || {}) * 10) / 10 : 0 };
      });
      return out;
    });
  }
  /* NFL-Spiele der Woche je Team: { ATL: { start, state, period, clock, own, opp, score } } */
  function fetchGames(week){
    return json(GAMES + week, { cache: 'no-store' }).then(function(d){
      var out = {};
      (d.events || []).forEach(function(e){
        var c = e.competitions[0].competitors, s = e.status;
        c.forEach(function(x, i){
          var y = c[1 - i];
          out[x.team.abbreviation] = { start: Date.parse(e.date), state: s.type.state, name: s.type.name, period: s.period, clock: s.clock, own: +x.score || 0, other: +y.score || 0, opp: y.team.abbreviation };
        });
      });
      return out;
    });
  }
  function when(ms, now){
    var d = new Date(ms), o = { timeZone: 'Europe/Zurich' };
    var time = d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', timeZone: o.timeZone });
    return (ms - now > 12 * 3600e3 ? d.toLocaleDateString('de-CH', { weekday: 'short', timeZone: o.timeZone }).slice(0, 2) + ' ' : '') + time;
  }
  function gameOf(p, g, now){
    if(!g) return { left: 0, live: false, text: 'kein Spiel' };
    var score = g.own + ':' + g.other;
    if(g.state === 'post') return { left: 0, live: false, text: 'fertig ' + score + ' ' + g.opp };
    if(g.state === 'pre' || /POSTPONED|CANCELED/.test(g.name)) return p.out ? { left: 0, live: false, text: 'fällt aus' } : { left: 1, live: false, text: when(g.start, now) + ' ' + g.opp };
    var half = g.name === 'STATUS_HALFTIME';
    return { left: half ? 0.5 : g.period > 4 ? 0.04 : Math.max(0.01, ((4 - g.period) * 900 + (g.clock || 0)) / 3600), live: true,
      text: (half ? 'Halbzeit' : g.period > 4 ? 'Verlängerung' : g.period + '. Viertel') + ' ' + score };
  }
  /* file: { season, week, duels, lineups: { Team-ID: [Spieler-ID] } } */
  function build(file, players, games, at){
    function side(id, name){
      var list = (file.lineups[id] || []).map(function(pid){
        var p = players[pid] || { name: 'Unbekannt', pos: 0, nfl: '', points: null, proj: 0 }, g = gameOf(p, games[p.nfl], at);
        return { id: String(pid), name: p.name, pos: p.pos, nfl: p.nfl, points: p.points || 0, proj: p.proj, left: g.left, game: g };
      });
      return { id: id, name: name, players: list, points: list.reduce(function(s, p){ return s + p.points; }, 0) };
    }
    return { week: file.week, at: at, feed: [], duels: file.duels.map(function(d){ return { label: d.label, home: side(d.homeId, d.home), away: side(d.awayId, d.away) }; }) };
  }
  function ids(file){ return Object.keys(file.lineups).reduce(function(all, t){ return all.concat(file.lineups[t]); }, []); }
  /* Was seit before dazugekommen ist. before = { Spieler-ID: Punkte }, null = Spiel lief noch nicht */
  function gains(before, stand, at){
    var out = [];
    stand.duels.forEach(function(d){
      [d.home, d.away].forEach(function(t){
        t.players.forEach(function(p){
          var b = before[p.id], start = b == null;
          if(start && (p.pos === 16 || !p.points)) return;
          var plus = p.points - (b || 0);
          if(plus >= 4) out.push({ at: at, name: p.name, team: t.name, plus: plus });
        });
      });
    });
    return out;
  }
  function pointsOf(players){
    var out = {};
    Object.keys(players).forEach(function(id){ out[id] = players[id].points; });
    return out;
  }
  function loadFile(){ return json(FILE + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' }); }

  /* Holt laufend frische Daten und ruft draw(stand). Ruht, solange die Seite nicht sichtbar ist.
     Antwortet ESPN nicht, bleibt der letzte Stand mit seiner Uhrzeit stehen. Ohne gültige Datei: abgelehnt. */
  function start(draw){
    return loadFile().then(function(file){
      if(Date.now() > file.until) throw new Error('Woche vorbei');
      var last = file.points, local = [], stand = null, busy = false, fileAt = Date.now();
      function show(players, games, at){
        stand = build(file, players, games, at);
        stand.feed = local.concat(file.feed || []).sort(function(a, b){ return b.at - a.at; });
        stand.duels.forEach(function(d, i){
          d.history = (file.history[i] || []).concat([[at, P.chance(d.home, d.away)]]);
        });
        draw(stand);
      }
      function refresh(){
        if(busy || document.hidden) return Promise.resolve();
        busy = true;
        var newFile = Date.now() - fileAt > FILE_EVERY ? loadFile().then(function(f){
          fileAt = Date.now();
          if(f.at <= file.at) return;
          file = f;
          local = local.filter(function(x){ return x.at > f.at; });
        }).catch(function(){}) : Promise.resolve();
        return newFile.then(function(){ return Promise.all([fetchPlayers(file.season, file.week, ids(file)), fetchGames(file.week)]); }).then(function(r){
          var at = Date.now(), now = build(file, r[0], r[1], at);
          local = gains(last, now, at).concat(local);
          last = pointsOf(r[0]);
          show(r[0], r[1], at);
        }).catch(function(){}).then(function(){ busy = false; });
      }
      /* Sofort der Stand aus der Datei, dann ESPN */
      show(file.players, file.games, file.at);
      refresh();
      setInterval(refresh, EVERY);
      document.addEventListener('visibilitychange', refresh);
    });
  }
  global.PlaybookLiveEcht = { start: start, fetchPlayers: fetchPlayers, fetchGames: fetchGames, build: build, ids: ids, gains: gains, pointsOf: pointsOf };
})(typeof window !== 'undefined' ? window : globalThis);
