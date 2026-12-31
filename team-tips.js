/* Fantasy Playbook – persönlicher Teil der Team-Seite (team.html), nur beim eigenen Team: beste Aufstellung,
   Stärken und Schwächen, Free Agents, Waiver Wire, Trade-Ideen und frühere Tipps. Stand früher alles auf my-team.html.
   Ablauf: init(daten), dann kaderHtml() und tipsHtml() ins Dokument setzen und mount() aufrufen. */
(function(global){
  var shared = global.DraftRoomShared;
  var POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DST'];
  var POS_LABEL = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', K: 'K', DST: 'DEF' };
  /* Gleiche Plätze wie STARTER_SLOTS in scripts/scoring.mjs */
  var STARTER_SLOTS = [['QB', ['QB'], 1], ['RB', ['RB'], 2], ['WR', ['WR'], 2], ['FLEX', ['RB', 'WR'], 2], ['TE', ['TE'], 2], ['K', ['K'], 1], ['DEF', ['DST'], 1]];
  /* 'ACTIVE' und unbekannte Werte zeigen absichtlich nichts */
  var INJURY = { QUESTIONABLE: ['Q', 'fraglich'], DOUBTFUL: ['D', 'eher nicht dabei'], OUT: ['O', 'fällt aus'], INJURY_RESERVE: ['IR', 'Verletztenliste'], SUSPENSION: ['SUSP', 'gesperrt'], DAY_TO_DAY: ['DTD', 'von Tag zu Tag'] };
  var TOTAL_SEASON_WEEKS = 15, BENCH_SIZE = 9;
  /* [Spieler von dir, Spieler vom anderen Team] */
  var TRADE_SHAPES = [[1, 1], [2, 1], [3, 1], [1, 2], [1, 3], [3, 2], [2, 3]];

  var D, mode, lastWeek, faToken = 0;

  function esc(str){ return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n){ return (Math.round(n * 10) / 10).toFixed(1); }
  function pct(n){ return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n * 100)) + ' %'; }
  function byId(id){ return document.getElementById(id); }
  function sum(list, fn){ return list.reduce(function(s, x){ return s + fn(x); }, 0); }
  function record(p){ return D.stats.players && D.stats.players[p.playerId != null ? p.playerId : p.id]; }

  /* Wert eines Spielers. 'live': Punkte bisher plus Punkteschnitt mal restliche Wochen der Liga-Phase, 'proj':
     Saison-Projektion. Beides ist eine Saisonsumme und darum vergleichbar; ohne echte Spiele gilt immer die Projektion. */
  function value(p){
    var rec = mode === 'live' && record(p);
    if(rec && rec.gamesPlayed >= 1 && lastWeek > 0){
      var ppg = rec.totalPoints / rec.gamesPlayed;
      return { v: rec.totalPoints + ppg * Math.max(0, TOTAL_SEASON_WEEKS - lastWeek), ppg: ppg };
    }
    return { v: p.proj || 0, ppg: null };
  }
  function worth(p){ return value(p).v; }
  function total(players){ return sum(players, worth); }
  function valueText(p){ var x = value(p); return x.ppg == null ? 'Projektion ' + fmt(x.v) : 'Schnitt ' + fmt(x.ppg); }
  function best(a, b){ return worth(b) - worth(a); }
  function injury(p){
    var i = INJURY[p.injuryStatus];
    return i ? ' <span class="tt-inj' + (/^(OUT|INJURY_RESERVE|SUSPENSION)$/.test(p.injuryStatus) ? ' is-out' : '') + '">' + i[0] + '</span>' : '';
  }

  function lineup(team){
    var pools = {}, starters = [];
    POS_ORDER.forEach(function(pos){ pools[pos] = team.starters.concat(team.bench).filter(function(p){ return p.pos === pos; }).sort(best); });
    STARTER_SLOTS.forEach(function(s){
      for(var i = 0; i < s[2]; i++){
        var pos = s[1].filter(function(x){ return pools[x].length; }).sort(function(a, b){ return best(pools[a][0], pools[b][0]); })[0];
        if(pos) starters.push({ slot: s[0], p: pools[pos].shift() });
      }
    });
    return { id: team.id, name: team.name, starters: starters, bench: POS_ORDER.reduce(function(all, pos){ return all.concat(pools[pos]); }, []) };
  }

  /* --- Kader mit bester Aufstellung --- */
  function kaderHtml(){
    return '<div class="tt-modes" role="group" aria-label="Aufstellung berechnen nach">' +
      [['live', 'Punkteschnitt'], ['proj', 'Projektion']].map(function(m){ return '<button type="button" data-mode="' + m[0] + '">' + m[1] + '</button>'; }).join('') +
      '</div><div id="ttKader"></div>';
  }
  function renderKader(mine){
    var seen = {};
    function row(slot, p){
      var rec = record(p), x = value(p);
      if(INJURY[p.injuryStatus]) seen[p.injuryStatus] = true;
      return '<tr><td>' + slot + '</td><td>' + esc(p.name) + injury(p) + ' <small>' + esc(p.proTeam || 'ohne NFL-Team') + '</small></td><td class="num">' +
        (mode === 'proj' ? fmt(p.proj || 0) : x.ppg == null ? '–' : fmt(x.ppg)) + '</td><td class="num">' + fmt(rec ? rec.totalPoints : 0) + '</td></tr>';
    }
    function group(label){ return '<tr class="tt-group"><th colspan="4" scope="rowgroup">' + label + '</th></tr>'; }
    byId('ttKader').innerHTML = '<table class="fx-table tt-kader"><thead><tr><th>Pos.</th><th>Spieler</th><th class="num">' + (mode === 'proj' ? 'Proj.' : 'Schnitt') + '</th><th class="num">Punkte</th></tr></thead><tbody>' +
      group('Beste Aufstellung') + mine.starters.map(function(s){ return row(s.slot, s.p); }).join('') +
      group('Bank') + mine.bench.slice().sort(best).map(function(p){ return row(POS_LABEL[p.pos], p); }).join('') + '</tbody></table>' +
      '<p class="fx-note">Punkte sind alle Punkte der Saison, auch aus Wochen bei einem anderen Team unserer Liga.' +
      (Object.keys(seen).length ? ' ' + Object.keys(seen).map(function(k){ return INJURY[k][0] + ' heisst ' + INJURY[k][1]; }).join(', ') + '.' : '') + '</p>';
  }

  /* --- Tipps: Aufklapp-Knöpfe, die Kurzfassung steht schon auf dem Knopf --- */
  function fold(id, title){
    return '<details class="fold-btn js-animatable" id="' + id + '"><summary><div class="sched-week-head"><span class="tt-fold"><span class="sched-week-num">' + title + '</span><span class="sched-week-date" id="' + id + '-sub"></span></span>' +
      '<span class="sched-week-arrow" aria-hidden="true"></span></div></summary><div class="details-content" id="' + id + '-body"></div></details>';
  }
  function fill(id, sub, html){ byId(id + '-sub').textContent = sub; if(html != null) byId(id + '-body').innerHTML = html; }
  function tipsHtml(){
    if(D.over) return D.history ? fold('tipp-bilanz', 'Frühere Tipps') : '';
    if(!D.power) return '<p class="copy">Die Tipps konnten nicht geladen werden. Bitte später erneut versuchen.</p>';
    return fold('tipp-analyse', 'Stärken und Schwächen') + fold('tipp-free-agents', 'Free Agents') + fold('tipp-trades', 'Trade-Ideen') +
      fold('tipp-waiver', 'Waiver Wire') + fold('tipp-bilanz', 'Frühere Tipps') +
      '<p class="fx-note">Stand ' + new Date(D.power.lastUpdated).toLocaleDateString('de-CH') + ', berechnet nach unserem <a href="index.html#rechner">Liga-Scoring</a>. Free Agents kommen bei jedem Aufruf frisch von ESPN.</p>';
  }
  function digestHtml(){ return D.power ? '<a class="tm-item tt-digest" id="ttDigest" href="#tipp-free-agents"></a>' : ''; }

  /* Rangliste nach prozentualer Abweichung: In absoluten Punkten wäre fast immer QB die schwächste Position,
     weil Quarterbacks bei uns viel mehr Punkte machen als zum Beispiel Kicker. */
  function analyse(){
    var teams = mode === 'live'
      ? D.roster.map(function(t){ var o = {}; t.starters.concat(t.bench).forEach(function(p){ o[p.pos] = (o[p.pos] || 0) + worth(p); }); return { id: t.id, tot: o }; })
      : D.power.data.map(function(t){ return { id: t.id, tot: t.posTotals || {} }; });
    var mine = teams.filter(function(t){ return t.id === D.id; })[0] || { tot: {} };
    return POS_ORDER.map(function(pos){
      var my = mine.tot[pos] || 0, avg = sum(teams, function(t){ return t.tot[pos] || 0; }) / teams.length;
      return { pos: pos, my: my, avg: avg, pct: avg > 0 ? (my - avg) / avg : 0 };
    });
  }
  function renderAnalyse(rows, sorted){
    var weak = sorted.filter(function(d){ return d.pct < 0; }), strong = sorted.filter(function(d){ return d.pct > 0; }).pop();
    fill('tipp-analyse', [strong ? POS_LABEL[strong.pos] + ' stark' : '', weak.length ? POS_LABEL[weak[0].pos] + ' schwach' : ''].filter(Boolean).join(', '),
      '<p class="copy">Dein ganzer Kader im Vergleich zum Liga-Schnitt. Die schwächsten Positionen bestimmen, welche Free Agents und Trades hier vorgeschlagen werden.</p>' +
      '<table class="fx-table"><thead><tr><th>Pos.</th><th class="num">Dein Team</th><th class="num">Liga</th><th class="num">Diff.</th></tr></thead><tbody>' + rows.map(function(d){
        return '<tr><td>' + POS_LABEL[d.pos] + '</td><td class="num">' + fmt(d.my) + '</td><td class="num">' + fmt(d.avg) + '</td><td class="num ' + (d.pct > 0 ? 'fx-pos' : d.pct < 0 ? 'fx-neg' : '') + '">' + pct(d.pct) + '</td></tr>';
      }).join('') + '</tbody></table>');
  }

  function fetchFreeAgents(pos){
    var filter = JSON.stringify({ players: {
      filterSlotIds: { value: [shared.SLOT_IDS[pos]] }, filterStatsForSourceIds: { value: [1] }, filterStatsForSplitTypeIds: { value: [0] },
      sortDraftRanks: { sortPriority: 1, sortAsc: true, value: 'PPR' }, limit: 60, offset: 0
    } });
    return fetch(shared.ADP_URL, { headers: { 'x-fantasy-filter': filter }, cache: 'no-store' })
      .then(function(r){ if(!r.ok) throw new Error('fa-fetch-failed'); return r.json(); })
      .then(function(data){
        return (data.players || []).map(function(x){
          var pl = x.player;
          return { id: String(pl.id), name: pl.fullName, pos: pos, proTeam: shared.TEAM_ABBR[pl.proTeamId] || '', proj: shared.projectedPoints(pos, shared.findSeasonProjection(pl.stats)), injuryStatus: pl.injuryStatus || null };
        }).filter(function(p){ return !D.rostered.has(p.id); }).sort(best).slice(0, 5);
      });
  }
  /* Wer müsste gehen? Immer jemand auf derselben Position, zuerst von der Bank, sonst wird ein Starter ersetzt. */
  function dropText(mine, pos){
    if(mine.bench.length < BENCH_SIZE) return 'Deine Bank hat noch Platz (' + mine.bench.length + ' von ' + BENCH_SIZE + ').';
    var bench = mine.bench.filter(function(p){ return p.pos === pos; }).sort(best).pop();
    if(bench) return 'Dafür könnte gehen: <strong>' + esc(bench.name) + '</strong>' + injury(bench) + ' (' + valueText(bench) + '), dein schwächster Bankspieler auf dieser Position.';
    var starter = mine.starters.map(function(s){ return s.p; }).filter(function(p){ return p.pos === pos; }).sort(best).pop();
    return starter ? 'Auf der Bank hast du hier niemanden. Er würde direkt <strong>' + esc(starter.name) + '</strong>' + injury(starter) + ' ersetzen (' + valueText(starter) + ').' : '';
  }
  function renderFreeAgents(mine, sorted, targets){
    var token = ++faToken, weak = sorted[0], digest = byId('ttDigest');
    function tell(text){
      digest.innerHTML = '<span class="tm-meta">Tipp für deinen Kader</span><br>' + (weak.pct < 0 ? 'Schwächste Position: <strong>' + POS_LABEL[weak.pos] + '</strong> (' + pct(weak.pct) + ' zum Liga-Schnitt).' : 'Keine Position liegt unter dem Liga-Schnitt.') + ' ' + text;
    }
    tell('Bester freier Spieler wird geladen…');
    fill('tipp-free-agents', 'wird geladen…', '<p class="copy">Wird geladen…</p>');
    Promise.all(targets.map(fetchFreeAgents)).then(function(lists){
      if(token !== faToken) return;
      var top = lists[0][0];
      tell(top ? 'Bester freier Spieler dort: <strong>' + esc(top.name) + '</strong>.' : 'Dort ist gerade niemand Passendes frei.');
      fill('tipp-free-agents', 'für ' + targets.map(function(p){ return POS_LABEL[p]; }).join(', '), targets.map(function(pos, i){
        if(!lists[i].length) return '';
        return '<h3 class="fx-sub">' + POS_LABEL[pos] + '</h3><table class="fx-table"><thead><tr><th>Frei</th><th class="num">' + (mode === 'proj' ? 'Proj.' : 'Schnitt') + '</th></tr></thead><tbody>' + lists[i].map(function(p){
          var x = value(p);
          return '<tr><td>' + esc(p.name) + injury(p) + ' <small>' + esc(p.proTeam || 'ohne NFL-Team') + '</small></td><td class="num">' + (x.ppg == null ? (mode === 'proj' ? '' : 'Proj. ') + fmt(x.v) : fmt(x.ppg)) + '</td></tr>';
        }).join('') + '</tbody></table><p class="fx-note">' + dropText(mine, pos) + '</p>';
      }).join('') || '<p class="copy">Keine passenden Free Agents gefunden.</p>');
    }).catch(function(){
      if(token !== faToken) return;
      tell('Freie Spieler liessen sich gerade nicht laden.');
      fill('tipp-free-agents', 'nicht geladen', '<p class="copy">Die Free Agents konnten nicht geladen werden.</p><button type="button" class="tm-more" id="ttRetry">Erneut versuchen</button>');
      byId('ttRetry').addEventListener('click', function(){ renderFreeAgents(mine, sorted, targets); });
    });
  }

  function combinations(arr, k, from){
    if(!k) return [[]];
    var out = [];
    for(var i = from || 0; i < arr.length; i++) combinations(arr, k - 1, i + 1).forEach(function(c){ out.push([arr[i]].concat(c)); });
    return out;
  }
  function gap(i){ var a = total(i.give), b = total(i.get), m = Math.max(a, b); return m > 0 ? Math.abs(a - b) / m : 0; }
  /* Bankspieler gegen Bankspieler, möglichst gleich viel wert, höchstens eine Idee pro Team und Position */
  function tradeIdeas(mine, targets){
    var ideas = [], seen = {}, combos = {};
    [1, 2, 3].forEach(function(k){ combos[k] = combinations(mine.bench, k).map(function(c){ return { c: c, v: total(c) }; }); });
    D.roster.forEach(function(raw){
      if(raw.id === D.id) return;
      var other = lineup(raw);
      targets.forEach(function(pos){
        var cand = other.bench.filter(function(p){ return p.pos === pos; }).sort(best);
        TRADE_SHAPES.forEach(function(s){
          if(cand.length < s[1] || !combos[s[0]].length) return;
          var get = cand.slice(0, s[1]), goal = total(get);
          var give = combos[s[0]].reduce(function(a, b){ return Math.abs(b.v - goal) < Math.abs(a.v - goal) ? b : a; }).c;
          ideas.push({ team: other.name, pos: pos, give: give, get: get });
        });
      });
    });
    return ideas.sort(function(a, b){ return gap(a) - gap(b); }).filter(function(i){
      var key = i.team + i.pos;
      return seen[key] ? false : (seen[key] = true);
    }).slice(0, 4);
  }
  function renderTrades(mine, targets){
    var ideas = tradeIdeas(mine, targets);
    function side(label, players){
      return '<div><span class="tm-meta">' + label + '</span>' + players.map(function(p){ return '<div class="tt-player"><strong>' + esc(p.name) + injury(p) + '</strong><small>' + POS_LABEL[p.pos] + ' · ' + valueText(p) + '</small></div>'; }).join('') + '</div>';
    }
    fill('tipp-trades', 'noch in Arbeit', '<p class="copy">Noch in Arbeit, nimm die Ideen mit Vorsicht. Getauscht werden Bankspieler von etwa gleichem Wert, du bekommst jemanden für eine schwache Position. Eigene Ideen prüfst du mit dem <a href="index.html#trades">Trade-Rechner</a>.</p>' +
      (ideas.map(function(i){
        var g = gap(i), who = total(i.give) < total(i.get) ? 'dich' : esc(i.team);
        return '<div class="tm-item"><div class="tt-trade-head">Mit ' + esc(i.team) + '</div><div class="tt-trade">' + side('Du gibst', i.give) + side('Du bekommst', i.get) + '</div><div class="tm-meta">' +
          (g < .08 ? 'Sehr ausgeglichen' : (g < .2 ? 'Leichter' : 'Deutlicher') + ' Vorteil für ' + who) + '</div></div>';
      }).join('') || '<p class="copy">Gerade gibt es keine passende Idee.</p>'));
  }

  function renderWaiver(){
    var w = D.waiver;
    if(!w || !w.lastUpdated) return fill('tipp-waiver', 'noch keine Daten', '<p class="copy">Noch keine Vergleichsdaten.</p>');
    function table(label, list){
      return '<h3 class="fx-sub">' + label + '</h3>' + (list && list.length ? '<table class="fx-table"><tbody>' + list.slice(0, 8).map(function(p){
        return '<tr><td>' + esc(p.name) + '</td><td class="num">' + POS_LABEL[p.pos] + ' · ' + esc(p.proTeam || '–') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="copy">Niemand.</p>');
    }
    var since = w.since ? 'seit ' + new Date(w.since).toLocaleDateString('de-CH') : 'seit dem Saisonstart';
    fill('tipp-waiver', 'ganze Liga, ' + since, table('Neu geholt', w.added) + table('Neu entlassen', w.dropped));
  }

  /* Bewertet werden die Tipps im Sync (GRADE_AFTER_WEEKS in sync-espn.mjs) */
  function renderHistory(){
    var mine = ((D.history && D.history.entries) || []).filter(function(e){ return e.teamId === D.id; }).sort(function(a, b){ return b.week - a.week; });
    var graded = mine.filter(function(e){ return e.graded && e.result; }), good = graded.filter(function(e){ return e.result.verdict === 'besser'; }).length;
    fill('tipp-bilanz', graded.length ? good + ' von ' + graded.length + ' hätten sich gelohnt' : 'noch nichts bewertet', mine.length
      ? '<p class="copy">Jede Woche ein Free Agent für dein Team. Verglichen wird sein Schnitt seit dem Tipp mit dem Schnitt deines Teams auf dieser Position.</p><table class="fx-table"><thead><tr><th>Wo.</th><th>Tipp</th><th class="num">Schnitt</th><th class="num">Team</th></tr></thead><tbody>' + mine.map(function(e){
          var r = e.graded && e.result;
          return '<tr><td>' + e.week + '</td><td>' + esc(e.player.name) + ' <small>' + POS_LABEL[e.pos] + (r ? '' : ', wird noch bewertet') + '</small></td><td class="num ' + (r ? (r.verdict === 'besser' ? 'fx-pos' : r.verdict === 'schlechter' ? 'fx-neg' : '') : '') + '">' + (r ? fmt(r.playerPpgSince) : '–') + '</td><td class="num">' + (r ? fmt(r.teamPosPpgSince) : '–') + '</td></tr>';
        }).join('') + '</tbody></table>'
      : '<p class="copy">Für dieses Team gibt es noch keine Tipps.</p>');
  }

  function render(){
    var mine = lineup(D.roster.filter(function(t){ return t.id === D.id; })[0]);
    document.querySelectorAll('.tt-modes button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    renderKader(mine);
    if(D.over || !D.power) return;
    var rows = analyse(), sorted = rows.slice().sort(function(a, b){ return a.pct - b.pct; });
    var targets = sorted.filter(function(d){ return d.pct < 0; }).slice(0, 3).map(function(d){ return d.pos; });
    if(!targets.length) targets = [sorted[0].pos];
    renderAnalyse(rows, sorted);
    renderFreeAgents(mine, sorted, targets);
    renderTrades(mine, targets);
  }

  /* data: id, over (Saison vorbei, dann keine Tipps mehr), roster, stats, power, rostered, waiver, history */
  function init(data){
    D = data;
    D.rostered = new Set(((data.rostered && data.rostered.ids) || []).map(String));
    if(!data.rostered) D.power = null; // sonst stünden vergebene Spieler unter den freien
    mode = shared.getValueMode();
    var weeks = D.stats.weeksArchived || [];
    lastWeek = weeks.length ? Math.max.apply(null, weeks) : 0;
  }
  function mount(){
    render();
    if(!D.over && D.power) renderWaiver();
    if(byId('tipp-bilanz')) renderHistory();
    document.querySelectorAll('.tt-modes button').forEach(function(b){
      b.addEventListener('click', function(){
        if(b.dataset.mode === mode) return;
        mode = b.dataset.mode;
        shared.setValueMode(mode);
        render();
      });
    });
    var digest = byId('ttDigest');
    if(digest) digest.addEventListener('click', function(){ byId('tipp-free-agents').open = true; });
  }

  global.PlaybookTips = { init: init, kaderHtml: kaderHtml, digestHtml: digestHtml, tipsHtml: tipsHtml, mount: mount };
})(window);
