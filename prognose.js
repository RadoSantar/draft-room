/* Fantasy Playbook – Prognose gegen Wirklichkeit: Was die Redaktion vor der Saison sagte und was daraus wurde.
   Eingebunden in tabelle.html und draft.html. Thesen und Kommentare stehen in data/forecast-review.json (von Hand geschrieben,
   Zahlen aus der Liga-Phase), die Plätze und die Trefferquote werden hier gerechnet. Ohne Datei oder mit einer Datei aus
   einer anderen Saison bleibt das Kapitel weg. */
(function(global){
  var MARK = { hit: ['✓', 'Stimmt'], half: ['~', 'Halb richtig'], miss: ['✗', 'Daneben'] };
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* [{ id, name, tip, place, off }] nach Endstand der Liga-Phase, null solange etwas fehlt.
     off > 0: besser als getippt. seeds = Reihenfolge nach der Liga-Phase aus playoff-bracket.json. */
  function compare(review, history, seeds){
    var snap = ((history && history.snapshots) || []).filter(function(s){ return s.key === review.snapshot; })[0];
    /* Datum «9.9.2026»: Thesen der einen Saison nie mit den Tipps einer anderen vergleichen */
    if(!snap || String(snap.date).slice(-4) !== String(review.season) || !seeds || !seeds.length) return null;
    var rows = seeds.map(function(s){
      var t = snap.teams.filter(function(x){ return x.id === s.id; })[0];
      return t && review.teams[s.id] ? { id: s.id, name: s.name, tip: t.rank, place: s.seed, off: t.rank - s.seed, wins: s.wins, losses: s.losses, ties: s.ties } : null;
    });
    return rows.every(Boolean) ? rows.sort(function(a, b){ return a.place - b.place; }) : null;
  }
  function offText(n){ return !n ? 'Volltreffer' : Math.abs(n) + (n > 0 ? ' besser' : ' schlechter'); }

  function claimsHtml(team){
    return '<ul class="pw-claims">' + team.claims.map(function(c){
      return '<li class="is-' + c.v + '"><span class="pw-mark" role="img" aria-label="' + MARK[c.v][1] + '">' + MARK[c.v][0] + '</span><div><p class="pw-said">' + esc(c.said) + '</p><p class="pw-was">' + esc(c.was) + '</p></div></li>';
    }).join('') + '</ul><p class="pw-comment">' + esc(team.comment) + '</p>';
  }
  function html(review, rows, logo){
    var count = { hit: 0, half: 0, miss: 0 }, all = 0;
    rows.forEach(function(r){ review.teams[r.id].claims.forEach(function(c){ count[c.v]++; all++; }); });
    var exact = rows.filter(function(r){ return !r.off; }).length, off = rows.reduce(function(s, r){ return s + Math.abs(r.off); }, 0) / rows.length;
    function tile(big, text){ return '<div class="pw-tile"><b>' + big + '</b><span>' + text + '</span></div>'; }
    return '<div class="pw-tiles">' + tile(exact + ' von ' + rows.length, 'Plätze genau getroffen') + tile(off.toFixed(1), 'Plätze im Schnitt daneben') +
        tile(count.hit + ' von ' + all, 'Thesen stimmten') + tile(count.miss + ' von ' + all, 'Thesen lagen daneben') + '</div>' +
      '<div class="pw-row pw-head"><span>Team</span><span>Tipp</span><span>Platz</span><span></span></div>' +
      rows.map(function(r){
        return '<details class="fold-btn pw-team js-animatable" id="prognose-' + r.id + '"><summary><div class="pw-row"><span class="pw-name">' + logo(r.name) + '<span>' + esc(r.name) +
          '<small class="' + (r.off ? '' : 'is-exact') + '">' + offText(r.off) + '</small></span></span><b>' + r.tip + '</b><b>' + r.place + '</b><span class="sched-week-arrow" aria-hidden="true"></span></div></summary>' +
          '<div class="details-content pw-body">' + claimsHtml(review.teams[r.id]) + '</div></details>';
      }).join('');
  }
  /* Füllt das Kapitel und gibt { Team-ID: Zeile } zurück, null ohne Rückblick */
  function mount(section, el, review, history, bracket, logo){
    if(!review) return null;
    var rows = compare(review, history, bracket && bracket.seeds);
    if(!rows) return null;
    el.innerHTML = html(review, rows, logo);
    section.hidden = false;
    global.DraftRoomShared.initAnimatableDetails(el);
    var byId = {};
    rows.forEach(function(r){ byId[r.id] = r; });
    return byId;
  }
  global.PlaybookForecast = { compare: compare, mount: mount, claimsHtml: claimsHtml, offText: offText };
})(window);
