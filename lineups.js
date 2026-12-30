/* Fantasy Playbook – Aufstellungen beider Teams eines gespielten Duells, Position für Position.
   Eingebunden in schedule.html und team.html. Quelle ist data/weekly-lineups.json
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
    loading = loading || Promise.all(['weekly-lineups', 'power-rankings', 'roster', 'transactions'].map(getJson)).then(function(r){
      if(!r[0] || !r[0].weeks){ loading = null; return null; }
      return { weeks: r[0].weeks, players: buildPlayers(r[1] && r[1].data, r[2] && r[2].data, r[3] && r[3].data) };
    });
    return loading;
  }

  function side(data, week, teamId){
    var wk = data.weeks[week] || {}, starters = [], bench = [];
    Object.keys(wk).forEach(function(id){
      if(wk[id][0] !== teamId) return;
      var p = data.players[id] || { name: 'Unbekannter Spieler', pos: '' };
      (wk[id][1] ? starters : bench).push({ name: p.name, pos: p.pos, points: wk[id][2] || 0 });
    });
    function byPoints(a, b){ return b.points - a.points; }
    starters.sort(byPoints); bench.sort(byPoints);
    var rows = [], left = starters.slice();
    function take(pos){
      var i = left.findIndex(function(p){ return p.pos === pos; });
      return i < 0 ? null : left.splice(i, 1)[0];
    }
    SLOTS.forEach(function(s){ for(var i = 0; i < s[1]; i++) rows.push({ slot: s[0], p: take(s[0]) }); });
    var k = take('K'), def = take('DST');
    rows.push({ slot: 'FLEX', p: left[0] || null }, { slot: 'FLEX', p: left[1] || null }, { slot: 'K', p: k }, { slot: 'DEF', p: def });
    return { count: starters.length, rows: rows, bench: bench, total: starters.reduce(function(sum, p){ return sum + p.points; }, 0) };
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

  global.PlaybookLineups = { fill: fill, load: load, buildPlayers: buildPlayers };
})(window);
