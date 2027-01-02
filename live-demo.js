/* Nur Entwurf: stellt den echten Sonntag der Woche 16 (27.12.2026) nach und treibt live.js an.
   Quelle live-demo/woche-16.json: Spielzüge der NFL-Spiele von ESPN mit Uhrzeit, in Ligapunkte umgerechnet.
   Die Zwischenstände stimmen mit den damals gespeicherten aus data/live-snapshots.json überein. */
(function(global){
  var P = global.LivePunkte, KEY = 'draftroom-live-demo', STEP = 120;
  function ts(str){ return Date.parse(str) / 1000; }
  /* Sonntag 18:50 bis Montag 05:30, dann Montagabend-Spiel Dienstag 02:10 bis 05:30 (Schweizer Zeit) */
  var PARTS = [[ts('2026-12-27T17:50:00Z'), ts('2026-12-28T04:30:00Z')], [ts('2026-12-29T01:10:00Z'), ts('2026-12-29T04:30:00Z')]];
  var JUMPS = [['Vor Anpfiff', '2026-12-27T17:50:00Z'], ['21 Uhr', '2026-12-27T20:00:00Z'], ['Mitternacht', '2026-12-27T23:00:00Z'], ['4 Uhr früh', '2026-12-28T03:00:00Z'], ['Montagsspiel', '2026-12-29T03:00:00Z'], ['Schluss', '2026-12-29T04:30:00Z']];
  var len = PARTS.map(function(p){ return (p[1] - p[0]) / STEP; }), MAX = len[0] + len[1];
  function toTime(i){ return i <= len[0] ? PARTS[0][0] + i * STEP : PARTS[1][0] + (i - len[0]) * STEP; }
  function toIndex(t){ return t <= PARTS[0][1] ? Math.max(0, Math.round((t - PARTS[0][0]) / STEP)) : Math.round(len[0] + Math.max(0, t - PARTS[1][0]) / STEP); }
  function last(list, t){ var v = null; for(var i = 0; i < list.length && list[i][0] <= t; i++) v = list[i]; return v; }
  function hm(t){ return new Date(t * 1000).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }); }
  function day(t){ return new Date(t * 1000).toLocaleDateString('de-CH', { weekday: 'long', timeZone: 'Europe/Zurich' }); }

  function gameAt(g, nfl, t){
    var opp = g.home === nfl ? g.away : g.home;
    if(t < g.start) return { left: 1, live: false, text: (t < g.start - 43200 ? day(g.start).slice(0, 2) + ' ' : '') + hm(g.start) + ' ' + opp };
    var x = last(g.tl, t) || [0, 1, '15:00', 0, 0], own = g.home === nfl ? [x[3], x[4]] : [x[4], x[3]];
    if(t >= g.end) return { left: 0, live: false, text: 'fertig ' + (g.home === nfl ? g.fh + ':' + g.fa : g.fa + ':' + g.fh) + ' ' + opp };
    var c = x[2] === 'HZ' ? 0 : x[2].split(':').reduce(function(m, s){ return m * 60 + +s; }, 0);
    return { left: x[1] > 4 ? 0.04 : Math.max(0.01, ((4 - x[1]) * 900 + c) / 3600), live: true,
      text: (x[2] === 'HZ' ? 'Halbzeit' : x[1] > 4 ? 'Verlängerung' : x[1] + '. Viertel') + ' ' + own.join(':') };
  }
  function build(data, t, light){
    var games = {};
    data.games.forEach(function(g){ games[g.id] = g; });
    var teams = {};
    Object.keys(data.players).forEach(function(id){
      var p = data.players[id], g = games[p.g], e = last(p.ev, t), st = g ? gameAt(g, p.nfl, t) : { left: 0, live: false, text: 'kein Spiel' };
      (teams[p.team] = teams[p.team] || []).push({ id: id, name: p.n, pos: p.pos, nfl: p.nfl, points: e ? e[1] : 0, proj: p.proj, left: st.left, game: st });
    });
    function side(id, name){
      return { id: id, name: name, players: teams[id], points: teams[id].reduce(function(s, p){ return s + p.points; }, 0) };
    }
    var duels = data.duels.map(function(d){ return { label: d.label, home: side(d.homeId, d.home), away: side(d.awayId, d.away) }; });
    return { week: data.week, at: t * 1000, duels: duels, feed: light ? [] : feed(data, t) };
  }
  function feed(data, t){
    var names = {}, out = [];
    data.duels.forEach(function(d){ names[d.homeId] = d.home; names[d.awayId] = d.away; });
    Object.keys(data.players).forEach(function(id){
      var p = data.players[id];
      p.ev.forEach(function(e, i){
        var plus = e[1] - (i ? p.ev[i - 1][1] : 0);
        if(e[0] <= t && e[0] > t - 5400 && plus >= 4 && !(p.pos === 16 && !i)) out.push({ at: e[0] * 1000, name: p.n, team: names[p.team], plus: plus });
      });
    });
    return out.sort(function(a, b){ return b.at - a.at; });
  }
  var cache = {};
  function history(data, idx){
    var out = data.duels.map(function(){ return []; });
    for(var i = 0; ; i = Math.min(i + 5, idx)){
      cache[i] = cache[i] || build(data, toTime(i), true).duels.map(function(d){ return P.chance(d.home, d.away); });
      cache[i].forEach(function(c, k){ out[k].push([toTime(i) * 1000, c]); });
      if(i >= idx) return out;
    }
  }

  /* draw(stand) wird bei jeder Änderung gerufen. other = { href, label } für den Knopf zur anderen Ansicht. */
  function start(draw, other){
    return fetch('live-demo/woche-16.json').then(function(r){ return r.json(); }).then(function(data){
      var idx = toIndex(ts(JUMPS[1][1])), timer = null;
      try { var saved = sessionStorage.getItem(KEY); if(saved !== null) idx = Math.min(MAX, Math.max(0, +saved || 0)); } catch(e){}
      var el = document.createElement('div');
      el.className = 'demo';
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', 'Nachgestellter Sonntag');
      el.innerHTML = '<div class="demo-in"><div class="demo-head"><span>Echter Spieltag, nachgestellt</span><b id="demoTime"></b></div>' +
        '<div class="demo-ctl"><button type="button" id="demoPlay">Abspielen</button><input type="range" id="demoRange" min="0" max="' + MAX + '" step="1" aria-label="Uhrzeit"></div>' +
        '<div class="demo-jumps"><a href="' + other.href + '">' + other.label + '</a>' + JUMPS.map(function(j, i){ return '<button type="button" data-jump="' + i + '">' + j[0] + '</button>'; }).join('') + '</div></div>';
      var header = document.querySelector('header.topbar');
      header.after(el);
      function place(){ el.style.setProperty('--demo-top', header.offsetHeight + 'px'); }
      place();
      if(global.ResizeObserver) new ResizeObserver(place).observe(header);
      var range = el.querySelector('#demoRange'), play = el.querySelector('#demoPlay'), time = el.querySelector('#demoTime');
      function show(){
        var t = toTime(idx), stand = build(data, t), h = history(data, idx);
        stand.duels.forEach(function(d, i){ d.history = h[i]; });
        range.value = idx;
        time.textContent = day(t) + ', ' + hm(t);
        range.setAttribute('aria-valuetext', time.textContent);
        try { sessionStorage.setItem(KEY, idx); } catch(e){}
        draw(stand);
      }
      function stop(){ clearInterval(timer); timer = null; play.textContent = 'Abspielen'; }
      play.addEventListener('click', function(){
        if(timer) return stop();
        if(idx >= MAX) idx = 0;
        play.textContent = 'Anhalten';
        timer = setInterval(function(){ idx++; if(idx >= MAX){ idx = MAX; stop(); } show(); }, 600);
      });
      range.addEventListener('input', function(){ stop(); idx = +range.value; show(); });
      el.querySelector('.demo-jumps').addEventListener('click', function(e){
        var b = e.target.closest('[data-jump]');
        if(b){ stop(); idx = toIndex(ts(JUMPS[b.dataset.jump][1])); show(); }
      });
      show();
      return { redraw: show };
    });
  }
  global.PlaybookLiveDemo = { start: start, on: /[?&]sonntag\b/.test(location.search) };
})(window);
