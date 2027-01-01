/* Fantasy Playbook – Saisonverlauf als Kurve: Tabellenplatz aller Teams nach jeder Woche der Liga-Phase.
   Eingebunden in schedule.html. places() rechnet nur, mount() zeichnet. */
(function(global){
  var REGULAR_WEEKS = 15, ROW = 36, AXIS = 26, HEAD = 26;

  function winPct(t){ var n = t.wins + t.losses + t.ties; return n ? Math.round((t.wins + t.ties / 2) / n * 1e6) : 0; }

  /* Gleiche Reihenfolge wie die Tabelle, siehe sortByRecord() in scripts/sync-espn.mjs: Bilanz, Direktvergleich, Punkte.
     Bei drei oder mehr Teams gleichauf zählt der Direktvergleich nur, wenn alle gleich viele Duelle untereinander hatten. */
  function sortTable(teams, games){
    var h2h = {};
    teams.forEach(function(t){
      var level = teams.filter(function(o){ return winPct(o) === winPct(t); }).map(function(o){ return o.id; }), won = 0, n = 0;
      games.forEach(function(g){
        if((g.homeId !== t.id && g.awayId !== t.id) || level.indexOf(g.homeId) < 0 || level.indexOf(g.awayId) < 0) return;
        n++;
        won += g.winner === 'TIE' ? 0.5 : (g.winner === 'HOME') === (g.homeId === t.id) ? 1 : 0;
      });
      h2h[t.id] = { level: level, games: n, value: n ? won / n : 0.5 };
    });
    function duel(t){
      var x = h2h[t.id];
      return x.level.length < 3 || x.level.every(function(id){ return h2h[id].games === x.games; }) ? x.value : 0;
    }
    return teams.slice().sort(function(a, b){ return winPct(b) - winPct(a) || duel(b) - duel(a) || b.pointsFor - a.pointsFor; });
  }

  /* { weeks: [1, 2, …], teams: [{ name, conf, rows: [{ week, place, confPlace, wins, losses, ties }] }] }, Teams nach dem letzten Stand.
     conferences = { Name: 'NFC' | 'AFC' }. Die Conference wird wie im Sync für sich sortiert, der Direktvergleich zählt dort nur untereinander.
     Nur lückenlos gewertete Wochen, eine angefangene Woche zählt noch nicht. */
  function places(scoreboard, conferences){
    var byId = {}, games = [], weeks = [], order = [];
    (scoreboard || []).filter(function(w){ return w.week <= REGULAR_WEEKS; }).sort(function(a, b){ return a.week - b.week; }).every(function(w){
      var done = w.week === weeks.length + 1 && w.games.length && w.games.every(function(g){ return g.winner === 'HOME' || g.winner === 'AWAY' || g.winner === 'TIE'; });
      if(!done) return false;
      weeks.push(w.week);
      w.games.forEach(function(g){
        games.push(g);
        [['HOME', g.homeId, g.homeName, g.homeScore], ['AWAY', g.awayId, g.awayName, g.awayScore]].forEach(function(s){
          var t = byId[s[1]] = byId[s[1]] || { id: s[1], name: s[2], conf: (conferences || {})[s[2]] || '', wins: 0, losses: 0, ties: 0, pointsFor: 0, rows: [] };
          t.pointsFor += s[3];
          if(g.winner === 'TIE') t.ties++; else if(g.winner === s[0]) t.wins++; else t.losses++;
        });
      });
      order = sortTable(Object.keys(byId).map(function(id){ return byId[id]; }), games);
      order.forEach(function(t, i){ t.rows.push({ week: w.week, place: i + 1, wins: t.wins, losses: t.losses, ties: t.ties }); });
      order.map(function(t){ return t.conf; }).filter(function(c, i, all){ return c && all.indexOf(c) === i; }).forEach(function(c){
        sortTable(order.filter(function(t){ return t.conf === c; }), games).forEach(function(t, i){ t.rows[t.rows.length - 1].confPlace = i + 1; });
      });
      return true;
    });
    return { weeks: weeks, teams: order };
  }

  function esc(str){ return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rec(r){ return r.wins + '-' + r.losses + (r.ties ? '-' + r.ties : ''); }

  /* Zeichnet in el. o = { myTeam, conferences, logo(name) }. Gibt false zurück, solange es noch keine Kurve gibt (weniger als zwei Wochen). */
  function mount(el, scoreboard, o){
    var data = places(scoreboard, o.conferences), weeks = data.weeks, teams = data.teams;
    if(weeks.length < 2) return false;
    var mine = teams.filter(function(t){ return t.name === o.myTeam; })[0] || null, picked = mine ? null : teams[0], week = weeks.length, width = 0;
    /* Ansichten: eine Gruppe für die ganze Liga oder je eine für NFC und AFC. top = Abstand der Gruppe von oben */
    var byConf = ['NFC', 'AFC'].map(function(c){ return { label: c, teams: teams.filter(function(t){ return t.conf === c; }) }; }), groups, height, conf = false;
    function last(t){ return t.rows[t.rows.length - 1]; }
    function place(r){ return conf ? r.confPlace : r.place; }

    el.innerHTML = (byConf[0].teams.length && byConf[1].teams.length ? '<div class="sv-tabs">' + [['league', 'Liga'], ['conf', 'Nach Conference']].map(function(v){ return '<button type="button" data-view="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="sv-card"><div class="sv-read" aria-live="polite"></div><div class="sv-main">' +
      '<div class="sv-plot" tabindex="0" role="slider" aria-label="Woche" aria-valuemin="1" aria-valuemax="' + weeks.length + '"></div>' +
      '<div class="sv-teams"></div></div></div><div class="sv-sr"></div>';
    var read = el.querySelector('.sv-read'), plot = el.querySelector('.sv-plot'), list = el.querySelector('.sv-teams'), tabs = el.querySelectorAll('.sv-tabs button');

    function setView(toConf){
      conf = toConf;
      groups = conf ? byConf : [{ label: '', teams: teams }];
      var top = 0;
      groups.forEach(function(g){
        g.teams = g.teams.slice().sort(function(a, b){ return place(last(a)) - place(last(b)); });
        if(g.label) top += HEAD;
        g.top = top;
        g.teams.forEach(function(t){ t.top = top; });
        top += g.teams.length * ROW;
      });
      height = top;
      plot.style.height = (height + AXIS) + 'px';
      tabs.forEach(function(b){ b.setAttribute('aria-pressed', (b.dataset.view === 'conf') === conf ? 'true' : 'false'); });
      list.innerHTML = groups.map(function(g){
        return (g.label ? '<div class="sv-conf"></div>' : '') + g.teams.map(function(t){
          return '<button type="button" data-i="' + teams.indexOf(t) + '" aria-label="' + esc(t.name) + ', Platz ' + place(last(t)) + '" title="' + esc(t.name) + '"' + (t === mine ? ' class="is-mine"' : '') + '><i>' + place(last(t)) + '</i>' + o.logo(t.name) + '<span>' + esc(t.name) + '</span></button>';
        }).join('');
      }).join('');
      el.querySelector('.sv-sr').innerHTML = '<table><caption>' + (conf ? 'Platz in der Conference' : 'Tabellenplatz') + ' nach jeder Woche</caption><thead><tr><th>Team</th>' + weeks.map(function(w){ return '<th>Woche ' + w + '</th>'; }).join('') + '</tr></thead><tbody>' +
        groups.map(function(g){ return g.teams.map(function(t){ return '<tr><th>' + esc(t.name) + (g.label ? ', ' + g.label : '') + '</th>' + t.rows.map(function(r){ return '<td>' + place(r) + '</td>'; }).join('') + '</tr>'; }).join(''); }).join('') + '</tbody></table>';
      update();
    }

    function x(w){ return 10 + (w - 1) * (width - 20) / (weeks.length - 1); }
    function y(t, r){ return t.top + (place(r) - 0.5) * ROW; }
    function path(t){ return 'M' + t.rows.map(function(r){ return x(r.week).toFixed(1) + ' ' + y(t, r); }).join('L'); }
    function dots(t, cls){ return t.rows.map(function(r){ return '<circle class="' + cls + '" cx="' + x(r.week).toFixed(1) + '" cy="' + y(t, r) + '" r="' + (r.week === week ? 5.5 : 3) + '"/>'; }).join(''); }

    function draw(){
      if(!width) return;
      var h = height, step = weeks.length > 8 ? 5 : 1;
      plot.innerHTML = '<svg width="' + width + '" height="' + (h + AXIS) + '" aria-hidden="true">' +
        groups.map(function(g){ return '<line class="sv-cross" x1="' + x(week) + '" x2="' + x(week) + '" y1="' + (g.top + 4) + '" y2="' + (g.top + g.teams.length * ROW) + '"/>'; }).join('') +
        groups.map(function(g){ return g.label ? '<text class="sv-label" x="10" y="' + (g.top - 9) + '">' + g.label + '</text>' : ''; }).join('') +
        teams.map(function(t){ return t === mine || t === picked ? '' : '<path class="sv-line" d="' + path(t) + '"/>'; }).join('') +
        [[picked, 'is-picked'], [mine, 'is-mine']].map(function(p){ return p[0] ? '<path class="sv-line sv-edge" d="' + path(p[0]) + '"/><path class="sv-line ' + p[1] + '" d="' + path(p[0]) + '"/>' + dots(p[0], p[1]) : ''; }).join('') +
        weeks.filter(function(w){ return w === 1 || w % step === 0; }).map(function(w){ return '<text x="' + x(w) + '" y="' + (h + 18) + '" text-anchor="middle">' + w + '</text>'; }).join('') + '</svg>';
    }
    function row(t, cls){
      var r = t.rows[week - 1];
      return '<div class="sv-row"><b class="sv-key ' + cls + '"></b><span>' + esc(t.name) + (conf ? ' <small>' + t.conf + '</small>' : '') + '</span><strong>Platz ' + place(r) + '</strong><em>' + rec(r) + '</em></div>';
    }
    function update(){
      /* Immer zwei Zeilen, damit beim Antippen nichts verspringt */
      read.innerHTML = '<div class="sv-week">Nach Woche ' + week + '</div>' + (mine ? row(mine, 'is-mine') : '') + (picked ? row(picked, 'is-picked') : '') +
        (mine && picked ? '' : '<div class="sv-row sv-hint">Tippe rechts ' + (mine ? 'auf ein Team zum Vergleich.' : 'ein Team an.') + '</div>');
      plot.setAttribute('aria-valuenow', week);
      plot.setAttribute('aria-valuetext', [mine, picked].filter(Boolean).map(function(t){ return t.name + (conf ? ' ' + t.conf : '') + ' Platz ' + place(t.rows[week - 1]); }).join(', ') + ' nach Woche ' + week);
      list.querySelectorAll('button').forEach(function(b){
        var t = teams[b.dataset.i], on = t === picked;
        b.classList.toggle('is-picked', on);
        b.setAttribute('aria-pressed', on || t === mine ? 'true' : 'false');
      });
      draw();
    }
    function setWeek(w){
      w = Math.max(1, Math.min(weeks.length, w));
      if(w !== week){ week = w; update(); }
    }
    function fromPointer(e){ setWeek(Math.round((e.clientX - plot.getBoundingClientRect().left - 10) / ((width - 20) / (weeks.length - 1))) + 1); }

    plot.addEventListener('pointerdown', fromPointer);
    plot.addEventListener('pointermove', fromPointer);
    plot.addEventListener('keydown', function(e){
      var to = { ArrowLeft: week - 1, ArrowDown: week - 1, ArrowRight: week + 1, ArrowUp: week + 1, Home: 1, End: weeks.length }[e.key];
      if(to === undefined) return;
      e.preventDefault();
      setWeek(to);
    });
    list.addEventListener('click', function(e){
      var b = e.target.closest('button'), t = b && teams[b.dataset.i];
      if(!t) return;
      if(t === mine) picked = null; else if(t !== picked) picked = t; else if(mine) picked = null;
      update();
    });
    tabs.forEach(function(b){ b.addEventListener('click', function(){ setView(b.dataset.view === 'conf'); }); });
    /* Zugeklappt ist die Breite 0, gezeichnet wird beim Aufklappen und beim Drehen des Handys */
    function measure(){ var w = plot.clientWidth; if(w && w !== width){ width = w; draw(); } }
    if(global.ResizeObserver) new global.ResizeObserver(measure).observe(plot);
    else { global.addEventListener('resize', measure); var d = el.closest('details'); if(d) d.addEventListener('toggle', measure); }
    setView(false);
    measure();
    return true;
  }

  global.PlaybookSeasonCurve = { places: places, mount: mount };
})(typeof window !== 'undefined' ? window : globalThis);
