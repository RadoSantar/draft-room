/* Fantasy Playbook – Live-Stand am Spieltag: alle fünf Duelle mit Siegchance (Startseite und live.html).
   Zeichnet einen Stand, egal woher er kommt. Der Entwurf bekommt ihn aus live-demo.js (nachgestellter Sonntag).
   stand = { week, at (ms), duels: [{ label, home, away: { id, name, points, players: [..] }, history: [[ms, Chance]] }],
             feed: [{ at, name, team, plus }] }
   Spieler = { id, name, pos (ESPN), nfl, points, proj, left (1 bis 0), game: { text, live } } */
(function(global){
  var S = global.DraftRoomShared, P = global.LivePunkte;
  var POS = { 1: 'QB', 2: 'RB', 3: 'WR', 4: 'TE', 5: 'K', 16: 'DEF' };
  function esc(str){ return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(n){ return (n || 0).toFixed(1); }
  function clock(ms){ return new Date(ms).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }); }

  /* Chance der Heimseite in ganzen Prozent. Solange jemand spielt, nie 0 oder 100. */
  function percent(d){
    var c = P.chance(d.home, d.away), p = Math.round(c * 100);
    return isOpen(d) ? Math.min(99, Math.max(1, p)) : p;
  }
  function count(side, test){ return side.players.filter(test).length; }
  function playing(p){ return p.left > 0 && p.game.live; }
  function waiting(p){ return p.left > 0 && !p.game.live; }
  function isOpen(d){ return d.home.players.concat(d.away.players).some(function(p){ return p.left > 0; }); }
  function isMine(d, team){ return d.home.name === team || d.away.name === team; }
  function status(side){
    var now = count(side, playing), later = count(side, waiting);
    if(!now && !later) return 'alle fertig';
    return [now ? now + (now === 1 ? ' spielt' : ' spielen') : '', later ? later + (now ? ' später' : later === 1 ? ' kommt noch' : ' kommen noch') : ''].filter(Boolean).join(', ');
  }
  /* Eigenes Team immer links bzw. oben */
  function sides(d, team){
    var p = percent(d);
    return d.away.name === team ? { a: d.away, b: d.home, pa: 100 - p, pb: p, flip: true } : { a: d.home, b: d.away, pa: p, pb: 100 - p, flip: false };
  }
  function lead(x, y){ return x.points > y.points ? ' is-lead' : ''; }
  function row(side, other, pct, team, open){
    return '<span class="lv-team' + lead(side, other) + (side.name === team ? ' is-mine' : '') + '">' + S.teamLogoHtml(side.name) +
      '<span class="lv-name">' + esc(side.name) + '</span>' +
      '<span class="lv-pct' + (pct >= 50 ? ' is-fav' : '') + '">' + (open ? pct + ' %' : '') + '</span>' +
      '<b class="lv-score">' + num(side.points) + '</b></span>';
  }
  function bar(s){ return '<span class="lv-bar" aria-hidden="true"><i style="width:' + s.pa + '%"></i></span>'; }
  function live(stand){ return stand.duels.some(function(d){ return d.home.players.concat(d.away.players).some(playing); }); }
  function badge(stand){
    if(live(stand)) return '<span class="lv-dot">Live</span>';
    return stand.duels.some(isOpen) ? 'Pause' : 'Alle Spiele fertig';
  }

  /* Eigenes Duell, gross */
  function mineHtml(d, team, stand){
    var s = sides(d, team), open = isOpen(d), won = s.a.points > s.b.points;
    return '<span class="lv-top"><span>' + esc(d.label) + '</span><span>' + badge(stand) + '</span></span>' +
      '<span class="lv-big">' +
        [s.a, s.b].map(function(x, i){
          return '<span class="lv-side' + lead(x, i ? s.a : s.b) + '">' + S.teamLogoHtml(x.name, true) + '<span class="lv-name">' + esc(x.name) + '</span><b class="lv-score">' + num(x.points) + '</b><span class="lv-left">' + status(x) + '</span></span>';
        }).join('') + '</span>' +
      (open ? '<span class="lv-chance"><b>' + s.pa + ' %</b><span>Siegchance</span><b>' + s.pb + ' %</b></span>' + bar(s)
            : '<span class="lv-done">' + (s.a.points === s.b.points ? 'Unentschieden' : won ? 'Gewonnen' : 'Verloren') + '</span>');
  }
  function rowHtml(d, team){
    var s = sides(d, team), open = isOpen(d);
    return row(s.a, s.b, s.pa, team, open) + row(s.b, s.a, s.pb, team, open);
  }
  function order(stand, team){
    return stand.duels.slice().sort(function(a, b){ return isMine(b, team) - isMine(a, team); });
  }

  /* Startseite: eigenes Duell gross, die anderen vier darunter, alles eine Kachel */
  function homeHtml(stand, team, href){
    return '<a class="lv-card lv-home" href="' + href + '">' + order(stand, team).map(function(d){
      return isMine(d, team) ? '<span class="lv-mine">' + mineHtml(d, team, stand) + '</span>' : '<span class="lv-row">' + rowHtml(d, team) + '</span>';
    }).join('') + '<span class="lv-foot"><span>Stand ' + clock(stand.at) + '</span><span class="lv-more">Alle Aufstellungen</span></span></a>';
  }

  /* Aufstellungen Position für Position */
  var SLOTS = [['QB', [1]], ['RB', [2]], ['RB', [2]], ['WR', [3]], ['WR', [3]], ['TE', [4]], ['TE', [4]], ['FLEX', [2, 3, 4]], ['FLEX', [2, 3, 4]], ['K', [5]], ['DEF', [16]]];
  function slots(players){
    var rest = players.slice().sort(function(a, b){ return b.proj - a.proj; });
    return SLOTS.map(function(s){
      var i = rest.findIndex(function(p){ return s[1].indexOf(p.pos) >= 0; });
      return i < 0 ? null : rest.splice(i, 1)[0];
    });
  }
  function shortName(p){
    var parts = p.name.split(' ');
    return p.pos === 16 || parts.length < 2 ? p.name : parts[0].charAt(0) + '. ' + parts.slice(1).join(' ');
  }
  function playerHtml(p, right){
    if(!p) return '<span class="lv-pl is-empty">leer</span><b></b>';
    var cls = playing(p) ? ' is-on' : p.left > 0 ? ' is-later' : '';
    var who = '<span class="lv-pl' + cls + '"><span>' + esc(shortName(p)) + '</span><small>' + esc(p.game.text) + '</small></span>';
    var pts = '<b class="' + cls + '">' + (waiting(p) ? '–' : num(p.points)) + '</b>';
    return right ? pts + who : who + pts;
  }
  function lineupHtml(d, team){
    var s = sides(d, team), a = slots(s.a.players), b = slots(s.b.players);
    return '<div class="lv-lineup">' + SLOTS.map(function(slot, i){
      return '<div class="lv-line">' + playerHtml(a[i]) + '<i>' + slot[0] + '</i>' + playerHtml(b[i], true) + '</div>';
    }).join('') + '</div>';
  }
  /* Verlauf der Siegchance: oben das linke Team, unten das rechte */
  function curveHtml(d, team){
    var s = sides(d, team), h = d.history;
    if(!h || h.length < 3) return '';
    var w = 320, top = 100, n = h.length - 1;
    var pts = h.map(function(x, i){ var c = s.flip ? 1 - x[1] : x[1]; return [(i / n * w).toFixed(1), ((1 - c) * top).toFixed(1)]; });
    return '<div class="lv-curve"><p>Siegchance im Verlauf</p><span class="lv-c">' + esc(s.a.name) + '</span><svg viewBox="0 0 ' + w + ' ' + top + '" preserveAspectRatio="none" role="img" aria-label="Siegchance von ' + esc(s.a.name) + ' im Verlauf, jetzt ' + s.pa + ' Prozent">' +
      '<line x1="0" x2="' + w + '" y1="50" y2="50"/><polyline points="' + pts.map(function(p){ return p.join(','); }).join(' ') + '"/></svg>' +
      '<span class="lv-c">' + esc(s.b.name) + '</span></div>';
  }
  function feedHtml(stand, team){
    if(!stand.feed.length) return '';
    return '<h2 class="section-head">Zuletzt gepunktet</h2><ul class="lv-feed">' + stand.feed.slice(0, 6).map(function(f){
      return '<li class="' + (f.team === team ? 'is-mine' : '') + '"><time>' + clock(f.at) + '</time><span>' + esc(f.name) + '<small>' + esc(f.team) + '</small></span><b>+' + num(f.plus) + '</b></li>';
    }).join('') + '</ul>';
  }
  /* Live-Seite. open = { Heim-ID: true } für aufgeklappte Aufstellungen */
  function pageHtml(stand, team, open){
    var list = order(stand, team), mine = list[0] && isMine(list[0], team) ? list.shift() : null;
    function card(d, big){
      var id = d.home.id, on = !!open[id];
      return '<section class="lv-card' + (big ? ' is-big' : '') + '">' + (big ? '<div class="lv-mine">' + mineHtml(d, team, stand) + '</div>'
          : '<div class="lv-row"><span class="lv-top"><span>' + esc(d.label) + '</span></span>' + rowHtml(d, team) + '</div>') +
        '<button type="button" class="lv-btn" data-duel="' + id + '" aria-expanded="' + on + '">' + (on ? 'Aufstellungen schliessen' : 'Aufstellungen') + '</button>' +
        (on ? lineupHtml(d, team) + curveHtml(d, team) : '') + '</section>';
    }
    return '<p class="lv-stand">Woche ' + stand.week + ' · Stand ' + clock(stand.at) + '</p>' + (mine ? card(mine, true) : '') + feedHtml(stand, team) +
      '<h2 class="section-head">' + (mine ? 'Die anderen Duelle' : 'Alle Duelle') + '</h2><div class="lv-list">' + list.map(function(d){ return card(d, false); }).join('') + '</div>';
  }
  /* Neu zeichnen und die schon geladenen Logos weiterverwenden, sonst flackern sie bei jeder Aktualisierung */
  function paint(el, html){
    var old = {};
    el.querySelectorAll('img').forEach(function(img){ (old[img.src] = old[img.src] || []).push(img); });
    el.innerHTML = html;
    el.querySelectorAll('img').forEach(function(img){ var keep = (old[img.src] || []).pop(); if(keep) img.replaceWith(keep); });
  }
  global.PlaybookLive = { homeHtml: homeHtml, pageHtml: pageHtml, paint: paint };
})(window);
