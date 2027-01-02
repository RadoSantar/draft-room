/* Fantasy Playbook – Aufstellungen beider Teams eines gespielten Duells, Position für Position.
   Dazu die beste Aufstellung einer Woche (perfekte Saison, Team der Woche).
   Eingebunden in schedule.html, tabelle.html, news.html, team.html, vergleich.html, hall-of-fame.html und wrapped.html,
   dazu scripts/archive-season.mjs. Quelle ist data/weekly-lineups.json
   ({ weeks: { Woche: { Spieler-ID: [Team-ID, Starter 0/1, Punkte] } } }), der Slot ist dort nicht
   gespeichert: Pro Position belegen die punktbesten Starter die festen Plätze, der Rest steht im FLEX. */
(function(global){
  var SLOTS = [['QB', 1], ['RB', 2], ['WR', 2], ['TE', 2]];
  var LABEL = { DST: 'DEF' };
  var loading = null;

  function getJson(name){
    return fetch('data/' + name + '.json', { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function esc(str){ return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* Namen und Positionen aus Draft, Kadern und den Transfer-Texten ("… holt Name (POS, NFL-Team) …"),
     so sind auch Spieler dabei, die nur kurz in einem Kader standen. */
  function buildPlayers(power, roster, transactions){
    var out = {};
    (transactions || []).forEach(function(t){
      if(t.playerId == null || out[t.playerId]) return;
      var m = /(?:holt|auf) (.+?) \(([A-Z]+), ([^)]*)\)/.exec(t.detail || '');
      if(m) out[t.playerId] = { name: m[1], pos: m[2] };
    });
    (power || []).forEach(function(t){ (t.board || []).forEach(function(p){ if(p.id != null) out[p.id] = { name: p.name, pos: p.pos }; }); });
    (roster || []).forEach(function(t){ t.starters.concat(t.bench).forEach(function(p){ out[p.playerId] = { name: p.name, pos: p.pos }; }); });
    return out;
  }
  function load(){
    loading = loading || Promise.all(['weekly-lineups', 'power-rankings', 'roster', 'transactions', 'injuries'].map(getJson)).then(function(r){
      if(!r[0] || !r[0].weeks){ loading = null; return null; }
      return { weeks: r[0].weeks, players: buildPlayers(r[1] && r[1].data, r[2] && r[2].data, r[3] && r[3].data), injuries: r[4] };
    });
    return loading;
  }

  /* Wer in dieser Woche in einem Kader stand (nicht der heutige Kader), beste zuerst. Ohne teamId die ganze Liga. */
  function weekRoster(data, week, teamId){
    var wk = data.weeks[week] || {};
    return Object.keys(wk).filter(function(id){ return teamId == null || wk[id][0] === teamId; }).map(function(id){
      var p = data.players[id] || { name: 'Unbekannter Spieler', pos: '' };
      return { id: id, name: p.name, pos: p.pos, teamId: wk[id][0], started: !!wk[id][1], points: wk[id][2] || 0 };
    }).sort(function(a, b){ return b.points - a.points; });
  }
  /* Belegt die elf Plätze mit den Spielern, die in der Liste am weitesten vorne stehen. */
  function slotRows(players){
    var rows = [], left = players.slice();
    function take(pos){
      var i = left.findIndex(function(p){ return p.pos === pos; });
      return i < 0 ? null : left.splice(i, 1)[0];
    }
    SLOTS.forEach(function(s){ for(var i = 0; i < s[1]; i++) rows.push({ slot: s[0], p: take(s[0]) }); });
    var k = take('K'), def = take('DST');
    left = left.filter(function(p){ return p.pos === 'RB' || p.pos === 'WR' || p.pos === 'TE' || !p.pos; });
    rows.push({ slot: 'FLEX', p: left[0] || null }, { slot: 'FLEX', p: left[1] || null }, { slot: 'K', p: k }, { slot: 'DEF', p: def });
    return rows;
  }
  function sum(rows){ return rows.reduce(function(s, r){ return s + (r.p ? r.p.points : 0); }, 0); }
  function side(data, week, teamId){
    var all = weekRoster(data, week, teamId);
    var starters = all.filter(function(p){ return p.started; }), rows = slotRows(starters);
    return { count: starters.length, rows: rows, bench: all.filter(function(p){ return !p.started; }), total: starters.reduce(function(s, p){ return s + p.points; }, 0) };
  }

  /* Beste Aufstellung einer Woche: für ein Team aus dessen damaligem Kader, ohne teamId aus allen Kadern der Liga. */
  function best(data, week, teamId){
    var rows = slotRows(weekRoster(data, week, teamId));
    return { rows: rows, total: sum(rows) };
  }
  /* Liga-Phase, wenn alle jede Woche ihre beste Aufstellung gestellt hätten. conf = { Teamname: 'NFC'|'AFC' }.
     Gleichstand wie in der echten Tabelle: direkte Duelle, dann Punkte. */
  function perfectSeason(data, scoreboard, lastWeek, conf){
    var rows = {}, games = [];
    function row(id, name){ return rows[name] = rows[name] || { id: id, team: name, wins: 0, losses: 0, ties: 0, realWins: 0, realLosses: 0, realTies: 0, points: 0, realPoints: 0 }; }
    function book(r, my, them, real, pts){
      r[(real ? 'real' : '') + (real ? (my > them ? 'Wins' : my < them ? 'Losses' : 'Ties') : (my > them ? 'wins' : my < them ? 'losses' : 'ties'))]++;
      r[real ? 'realPoints' : 'points'] += pts;
    }
    (scoreboard || []).forEach(function(wk){
      if(wk.week > lastWeek || !data.weeks[wk.week]) return;
      (wk.games || []).forEach(function(g){
        if(g.winner !== 'HOME' && g.winner !== 'AWAY' && g.winner !== 'TIE') return;
        var h = row(g.homeId, g.homeName), a = row(g.awayId, g.awayName);
        var hp = best(data, wk.week, g.homeId).total, ap = best(data, wk.week, g.awayId).total;
        book(h, hp, ap, false, hp); book(a, ap, hp, false, ap);
        book(h, g.homeScore, g.awayScore, true, g.homeScore); book(a, g.awayScore, g.homeScore, true, g.awayScore);
        games.push({ week: wk.week, home: g.homeName, away: g.awayName, hp: hp, ap: ap, flipped: (hp - ap) * (g.homeScore - g.awayScore) < 0 });
      });
    });
    function pct(r){ return (r.wins + r.ties / 2) / (r.wins + r.losses + r.ties); }
    function sorted(list){
      function h2h(r){
        var tied = list.filter(function(o){ return pct(o) === pct(r); }).map(function(o){ return o.team; }), w = 0, n = 0;
        games.forEach(function(g){
          if(tied.indexOf(g.home) < 0 || tied.indexOf(g.away) < 0 || (g.home !== r.team && g.away !== r.team)) return;
          var my = g.home === r.team ? g.hp : g.ap, them = g.home === r.team ? g.ap : g.hp;
          n++; w += my > them ? 1 : (my === them ? 0.5 : 0);
        });
        return { n: n, v: n ? w / n : 0, size: tied.length };
      }
      var rec = {};
      list.forEach(function(r){ rec[r.team] = h2h(r); });
      return list.slice().sort(function(a, b){
        var d = pct(b) - pct(a); if(d) return d;
        var group = list.filter(function(o){ return pct(o) === pct(a); });
        var even = group.length < 3 || group.every(function(o){ return rec[o.team].n === rec[a.team].n; });
        return (even ? rec[b.team].v - rec[a.team].v : 0) || b.points - a.points;
      });
    }
    var list = sorted(Object.keys(rows).map(function(k){ return rows[k]; })), playoffs = [];
    ['NFC', 'AFC'].forEach(function(c){ playoffs = playoffs.concat(sorted(list.filter(function(r){ return conf && conf[r.team] === c; })).slice(0, 2).map(function(r){ return r.team; })); });
    return { rows: list, games: games, playoffs: playoffs };
  }

  function cell(p, cls, withPos){
    return '<span class="lu-name ' + cls + '">' + (p ? esc(p.name) + (withPos ? '<small>' + (LABEL[p.pos] || p.pos) + '</small>' : '') : (withPos ? '' : '–')) + '</span>';
  }
  function pts(p){ return '<span class="lu-pts">' + (p ? p.points.toFixed(1) : '') + '</span>'; }
  function row(a, b, label, bench){
    var win = !bench && a && b && a.points !== b.points ? (a.points > b.points ? ' win-a' : ' win-b') : '';
    return '<div class="lu-row' + win + '">' + cell(a, 'lu-a', bench) + pts(a) + '<span class="lu-slot">' + label + '</span>' + pts(b) + cell(b, 'lu-b', bench) + '</div>';
  }
  /* a, b = { id, name } in der Reihenfolge, in der die Seite das Duell zeigt */
  function html(data, week, a, b){
    if(!data) return '<p class="lu-note">Die Aufstellungen konnten nicht geladen werden.</p>';
    var A = side(data, week, a.id), B = side(data, week, b.id);
    if(!A.count || !B.count) return '<p class="lu-note">Für diese Woche sind keine Aufstellungen gespeichert.</p>';
    var bench = '';
    for(var i = 0; i < Math.max(A.bench.length, B.bench.length); i++) bench += row(A.bench[i], B.bench[i], '', true);
    return '<div class="lu"><div class="lu-row lu-head"><span class="lu-name lu-a">' + esc(a.name) + '</span><span class="lu-slot">vs</span><span class="lu-name lu-b">' + esc(b.name) + '</span></div>' +
      A.rows.map(function(r, i){ return row(r.p, B.rows[i].p, r.slot); }).join('') +
      '<div class="lu-row lu-total"><span class="lu-name lu-a">Total</span><span class="lu-pts">' + A.total.toFixed(1) + '</span><span class="lu-slot"></span><span class="lu-pts">' + B.total.toFixed(1) + '</span><span class="lu-name lu-b">Total</span></div>' +
      '<details class="lu-bench js-animatable"><summary>Bank</summary><div class="details-content">' + bench + '</div></details></div>';
  }
  /* Füllt el beim ersten Aufruf; weitere Aufrufe tun nichts. swap(put) ist optional und bestimmt,
     wie der geladene Inhalt eingesetzt wird (z.B. animiert). */
  function fill(el, week, a, b, swap){
    if(el.dataset.lineup) return;
    el.dataset.lineup = '1';
    el.innerHTML = '<p class="lu-note">Aufstellungen werden geladen…</p>';
    load().then(function(data){
      function put(){ el.innerHTML = html(data, week, a, b); global.DraftRoomShared.initAnimatableDetails(el); }
      if(swap) swap(put); else put();
      if(!data) delete el.dataset.lineup;
    });
  }

  /* Team der Woche: die elf Besten aus allen Kadern der Liga, mit Teamnamen aus scoreboard.json */
  function weekTeam(data, week, scoreboard){
    var names = {}, b = best(data, week);
    (scoreboard || []).forEach(function(w){ (w.games || []).forEach(function(g){ names[g.homeId] = g.homeName; names[g.awayId] = g.awayName; }); });
    return { week: week, total: b.total, rows: b.rows.filter(function(r){ return r.p; }).map(function(r){ return { slot: r.slot, p: r.p, team: names[r.p.teamId] || '' }; }) };
  }
  function weekTeamHtml(t){
    var my = global.DraftRoomShared.getMyTeam();
    return '<div class="lu wt" data-elf-week="' + t.week + '">' + t.rows.map(function(r){
      return '<div class="wt-row' + (r.team === my ? ' is-mine' : '') + '"><span class="lu-slot">' + r.slot + '</span><span class="lu-name"><strong>' + esc(r.p.name) + '</strong><small>' + esc(r.team) + (r.p.started ? '' : ' · auf der Bank') + '</small></span><span class="lu-pts">' + r.p.points.toFixed(1) + '</span></div>';
    }).join('') + '<div class="wt-row wt-total"><span></span><span>Total</span><span class="lu-pts">' + t.total.toFixed(1) + '</span></div></div>';
  }
  if(global.PlaybookShare) global.PlaybookShare.register('week-team', function(btn){
    var card = btn.closest('.details-content').querySelector('.wt'), week = card.dataset.elfWeek, my = global.DraftRoomShared.getMyTeam();
    var rows = Array.prototype.map.call(card.querySelectorAll('.wt-row:not(.wt-total)'), function(el){
      var team = el.querySelector('small').textContent;
      return { mine: team.split(' · ')[0] === my, cells: [el.querySelector('.lu-slot').textContent, el.querySelector('strong').textContent, team, el.querySelector('.lu-pts').textContent] };
    });
    return { title: 'Das Team der Woche ' + week, kicker: 'Woche ' + week, note: 'Zusammen ' + card.querySelector('.wt-total .lu-pts').textContent + ' Punkte. Zur Auswahl standen alle Spieler, die in dieser Woche in einem Kader der Liga waren.',
      cols: [{ label: 'Pos', width: 100 }, { label: 'Spieler', serif: true }, { label: 'Team', width: 400 }, { label: 'Punkte', width: 130, align: 'right' }], groups: [{ rows: rows }] };
  });

  global.PlaybookLineups = { fill: fill, load: load, best: best, weekTeam: weekTeam, weekTeamHtml: weekTeamHtml, weekRoster: weekRoster, perfectSeason: perfectSeason, buildPlayers: buildPlayers };
})(window);
