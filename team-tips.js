/* Fantasy Playbook – persönlicher Teil der Team-Seite (team.html), nur beim eigenen Team: beste Aufstellung,
   Lücken, Stärken und Schwächen, Free Agents, Waiver Wire, Trade-Ideen und frühere Tipps. Stand früher alles auf my-team.html.
   Gerechnet wird in tips-calc.js. Ablauf: init(daten), dann kaderHtml() und tipsHtml() ins Dokument setzen und mount() aufrufen. */
(function(global){
  var shared = global.DraftRoomShared, calc = global.PlaybookTipsCalc;
  var POS_ORDER = ['QB', 'RB', 'WR', 'TE', 'K', 'DST'];
  var POS_LABEL = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', K: 'K', DST: 'DEF' };
  /* 'ACTIVE' und unbekannte Werte zeigen absichtlich nichts */
  var INJURY = { QUESTIONABLE: ['Q', 'fraglich'], DOUBTFUL: ['D', 'eher nicht dabei'], OUT: ['O', 'fällt aus'], INJURY_RESERVE: ['IR', 'Verletztenliste'], SUSPENSION: ['SUSP', 'gesperrt'], DAY_TO_DAY: ['DTD', 'von Tag zu Tag'] };
  /* Wer so markiert ist, fällt aus: nie in der besten Aufstellung, in Trade-Ideen oder unter den Free Agents (wie isOut in scripts/injuries.mjs) */
  var OUT = /^(OUT|INJURY_RESERVE|SUSPENSION)$/;
  var BENCH_SIZE = 9, IR_SLOTS = 3, LIGA_WEEKS = 15, SKILL = ['QB', 'RB', 'WR', 'TE'];
  /* Ab so vielen erwarteten Punkten pro Woche ist etwas ein Tipp. Free Agents brauchen mehr: 2026 war unter 3 Punkten
     Vorsprung jede geprüfte Regel schlechter als nichts zu tun. */
  var MIN_TRADE = 1, MIN_FREE = 3;
  /* Bis zum ersten Sync mit der korrigierten Projektion (roster.json: catches) fehlen dort die Receptions. So viele Punkte
     pro Spiel waren es 2026 im Schnitt. */
  var MISSING_CATCHES = { RB: 1.5, WR: 3.5, TE: 3 };

  var D, teams, level, lastWeek, faToken = 0;

  function esc(str){ return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n){ return (Math.round(n * 10) / 10).toFixed(1); }
  function signed(n){ var r = Math.round(n * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1); }
  function byId(id){ return document.getElementById(id); }
  function sum(list, fn){ return list.reduce(function(s, x){ return s + fn(x); }, 0); }
  function record(p){ return D.stats.players && D.stats.players[p.playerId != null ? p.playerId : p.id]; }

  function isOut(p){ return OUT.test(p.injuryStatus || ''); }
  function fit(p){ return !isOut(p); }
  function injury(p){
    var i = INJURY[p.injuryStatus];
    return i ? ' <span class="tt-inj' + (isOut(p) ? ' is-out' : '') + '">' + i[0] + '</span>' : '';
  }

  function bye(p){ return ((D.injuries && D.injuries.byes) || {})[p.proTeam] || 0; }
  function playsNext(p){ return bye(p) !== lastWeek + 1; }
  function rate(p, proj, total, games){ p.e = calc.expected(p.pos, proj, total, games, lastWeek, bye(p)); return p; }
  function best(a, b){ return b.e - a.e; }
  function count(n, one, many){ return n + ' ' + (n === 1 ? one : many); }

  /* Alle Teams mit erwarteten Punkten pro Spiel. players sind nur die Verfügbaren. */
  function readTeams(){
    return D.roster.map(function(t){
      var all = t.starters.concat(t.bench).map(function(p){
        var rec = record(p), q = { id: p.playerId, name: p.name, pos: p.pos, proTeam: p.proTeam, injuryStatus: p.injuryStatus, total: rec ? rec.totalPoints : 0, games: rec ? rec.gamesPlayed : 0 };
        var left = Math.max(1, 18 - lastWeek - (bye(p) > lastWeek ? 1 : 0));
        return rate(q, p.proj == null ? null : p.proj + (D.catches ? 0 : (MISSING_CATCHES[p.pos] || 0) * left), q.total, q.games);
      });
      return { id: t.id, name: t.name, all: all, players: all.filter(fit) };
    });
  }

  /* --- Kader mit bester Aufstellung für die nächste Woche --- */
  function kaderHtml(){ return '<div id="ttKader"></div>'; }
  function renderKader(mine){
    var seen = {}, line = calc.lineup(mine.players.filter(playsNext)), free = mine.players.filter(function(p){ return !playsNext(p); }), out = mine.all.filter(isOut);
    function row(slot, p){
      if(INJURY[p.injuryStatus]) seen[p.injuryStatus] = true;
      return '<tr><td>' + slot + '</td><td>' + esc(p.name) + injury(p) + ' <small>' + esc(p.proTeam || 'ohne NFL-Team') + '</small></td><td class="num">' + (p.pos === 'DST' ? '–' : fmt(p.e)) + '</td><td class="num">' + fmt(p.total) + '</td></tr>';
    }
    function group(label, list){
      return list.length ? '<tr class="tt-group"><th colspan="4" scope="rowgroup">' + label + '</th></tr>' + list.slice().sort(best).map(function(p){ return row(POS_LABEL[p.pos], p); }).join('') : '';
    }
    byId('ttKader').innerHTML = '<table class="fx-table tt-kader"><thead><tr><th>Pos.</th><th>Spieler</th><th class="num">Erwartet</th><th class="num">Punkte</th></tr></thead><tbody>' +
      '<tr class="tt-group"><th colspan="4" scope="rowgroup">Beste Aufstellung' + (D.over ? '' : ' für Woche ' + (lastWeek + 1)) + '</th></tr>' + line.starters.map(function(s){ return row(s.slot, s.p); }).join('') +
      group('Bank', line.bench) + group('Spielfrei (Bye-Woche)', free) + group('Fällt aus', out) + '</tbody></table>' +
      '<p class="fx-note">«Erwartet» sind Punkte pro Spiel: am Saisonstart vor allem die Projektion von ESPN, mit jedem Spiel mehr der echte Schnitt. Defenses schwanken zu stark für eine Vorhersage. «Punkte» sind alle Punkte der Saison, auch aus Wochen bei einem anderen Team unserer Liga.' +
      (Object.keys(seen).length ? ' ' + Object.keys(seen).map(function(k){ return INJURY[k][0] + ' heisst ' + INJURY[k][1]; }).join(', ') + '.' : '') + '</p>';
  }

  /* --- Tipps: aufklappbare Zeilen, die Kurzfassung steht schon auf dem Knopf --- */
  function fold(id, title){
    return '<details class="tt-row js-animatable" id="' + id + '"><summary><span><strong>' + title + '</strong><span class="tm-meta" id="' + id + '-sub"></span></span></summary><div class="details-content" id="' + id + '-body"></div></details>';
  }
  function fill(id, sub, html){ byId(id + '-sub').textContent = sub; if(html != null) byId(id + '-body').innerHTML = html; }
  function tipsHtml(){
    if(D.over) return D.history ? fold('tipp-bilanz', 'Frühere Tipps') : '';
    if(!D.power) return '<p class="copy">Die Tipps konnten nicht geladen werden. Bitte später erneut versuchen.</p>';
    return fold('tipp-luecken', 'Nächste Woche') + fold('tipp-analyse', 'Stärken und Schwächen') + fold('tipp-free-agents', 'Free Agents') + fold('tipp-trades', 'Trade-Ideen') +
      fold('tipp-waiver', 'Waiver Wire') + fold('tipp-bilanz', 'Frühere Tipps') +
      '<p class="fx-note">Stand ' + new Date(D.power.lastUpdated).toLocaleDateString('de-CH') + ', berechnet nach unserem <a href="index.html#rechner">Liga-Scoring</a>. Free Agents kommen bei jedem Aufruf frisch von ESPN.</p>';
  }

  /* --- Lücken nächste Woche: wer fehlt, welcher Platz bleibt leer --- */
  function gaps(mine){
    var starters = calc.lineup(mine.players.filter(playsNext)).starters;
    return calc.SLOTS.map(function(s){ return { slot: s[0], pos: s[1], n: s[2] - starters.filter(function(x){ return x.slot === s[0]; }).length }; }).filter(function(g){ return g.n > 0; });
  }
  function renderGaps(mine, free){
    var usual = calc.lineup(mine.players).starters.map(function(s){ return s.p; }), next = calc.lineup(mine.players.filter(playsNext)).starters.map(function(s){ return s.p; });
    var away = usual.filter(function(p){ return !playsNext(p); }), subs = next.filter(function(p){ return usual.indexOf(p) < 0; }), open = gaps(mine);
    var doubt = next.filter(function(p){ return INJURY[p.injuryStatus]; });
    var sub = open.length ? open.map(function(g){ return g.slot; }).join(', ') + ' nicht besetzt' : away.length ? count(away.length, 'Starter spielfrei', 'Starter spielfrei') + ', alles gedeckt' : 'alles besetzt';
    function names(list){ return list.map(function(p){ return '<strong>' + esc(p.name) + '</strong>' + injury(p) + ' (' + POS_LABEL[p.pos] + ')'; }).join(', '); }
    fill('tipp-luecken', sub, (away.length ? '<p class="copy">Spielfrei in Woche ' + (lastWeek + 1) + ': ' + names(away) + '.' + (subs.length ? ' Dafür rückt nach: ' + names(subs) + '.' : '') + '</p>' : '<p class="copy">In Woche ' + (lastWeek + 1) + ' hat keiner deiner Starter eine Bye-Woche.</p>') +
      (doubt.length ? '<p class="copy">Vor dem Kickoff prüfen: ' + names(doubt) + '.</p>' : '') +
      open.map(function(g){
        var list = free ? free.filter(function(p){ return g.pos.indexOf(p.pos) >= 0 && playsNext(p); }).sort(best).slice(0, 3) : [];
        return '<p class="copy">Auf ' + g.slot + ' fehlt dir jemand.' + (list.length ? ' Frei und im Einsatz: ' + names(list) + '.' : '') + '</p>';
      }).join(''));
  }

  /* --- Stärken und Schwächen: nur die Aufstellung zählt, in Punkten pro Woche. So sticht eine schwache Position mit
     viel Gewicht (RB) eine mit wenig (K) aus. Defenses fehlen, weil sie sich nicht vorhersagen lassen. --- */
  function analyse(){
    function slots(t){ var o = {}; calc.lineup(t.players).starters.forEach(function(s){ o[s.slot] = (o[s.slot] || 0) + s.p.e; }); return o; }
    var all = teams.map(function(t){ return { id: t.id, s: slots(t) }; }), my = all.filter(function(t){ return t.id === D.id; })[0].s;
    return calc.SLOTS.filter(function(s){ return s[0] !== 'DEF'; }).map(function(s){
      var avg = sum(all, function(t){ return t.s[s[0]] || 0; }) / all.length;
      return { slot: s[0], n: s[2], my: my[s[0]] || 0, avg: avg, diff: (my[s[0]] || 0) - avg };
    });
  }
  function renderAnalyse(rows){
    var sorted = rows.slice().sort(function(a, b){ return a.diff - b.diff; }), weak = sorted[0], strong = sorted[sorted.length - 1];
    fill('tipp-analyse', [strong.diff >= 0.5 ? strong.slot + ' stark' : '', weak.diff <= -0.5 ? weak.slot + ' schwach' : ''].filter(Boolean).join(', ') || 'ausgeglichen',
      '<p class="copy">Die erwarteten Punkte deiner besten Aufstellung pro Woche, verglichen mit dem Liga-Schnitt.</p>' +
      '<table class="fx-table"><thead><tr><th>Platz</th><th class="num">Dein Team</th><th class="num">Liga</th><th class="num">Diff.</th></tr></thead><tbody>' + rows.map(function(d){
        return '<tr><td>' + (d.n > 1 ? d.n + '× ' : '') + d.slot + '</td><td class="num">' + fmt(d.my) + '</td><td class="num">' + fmt(d.avg) + '</td><td class="num ' + (d.diff > 0.05 ? 'fx-pos' : d.diff < -0.05 ? 'fx-neg' : '') + '">' + signed(d.diff) + '</td></tr>';
      }).join('') + '</tbody></table>');
  }

  /* --- Free Agents --- */
  function seasonTotals(pos, stats){
    var s = (stats || []).filter(function(x){ return x.statSourceId === 0 && x.statSplitTypeId === 0 && String(x.seasonId) === String(D.season); })[0];
    var games = s && s.stats && s.stats[shared.STAT.gamesPlayed];
    return games ? { total: shared.projectedPoints(pos, s.stats), games: games } : { total: 0, games: 0 };
  }
  function fetchFreeAgents(pos){
    /* Quelle 0 sind echte Punkte, 1 die Projektion; beides für die ganze Saison */
    var filter = JSON.stringify({ players: {
      filterSlotIds: { value: [shared.SLOT_IDS[pos]] }, filterStatsForSourceIds: { value: [0, 1] }, filterStatsForSplitTypeIds: { value: [0] },
      sortPercOwned: { sortPriority: 1, sortAsc: false }, limit: 100, offset: 0
    } });
    return fetch(shared.ADP_URL, { headers: { 'x-fantasy-filter': filter }, cache: 'no-store' })
      .then(function(r){ if(!r.ok) throw new Error('fa-fetch-failed'); return r.json(); })
      .then(function(data){
        return (data.players || []).map(function(x){
          var pl = x.player, own = record({ playerId: pl.id }), real = seasonTotals(pos, pl.stats);
          if(!real.games && own) real = { total: own.totalPoints, games: own.gamesPlayed };
          var p = { id: pl.id, name: pl.fullName, pos: pos, proTeam: shared.TEAM_ABBR[pl.proTeamId] || '', injuryStatus: pl.injuryStatus || null, games: real.games };
          return rate(p, shared.projectedPoints(pos, shared.findSeasonProjection(pl.stats)), real.total, real.games);
        }).filter(function(p){ return !D.rostered.has(String(p.id)) && p.proTeam && fit(p); }).sort(best);
      });
  }
  /* Wer müsste gehen? Der Bankspieler, der am weitesten unter dem Ersatz-Niveau seiner Position liegt. */
  function dropText(mine, added){
    var out = mine.all.filter(isOut), ir = Math.min(IR_SLOTS, out.filter(function(p){ return p.injuryStatus === 'INJURY_RESERVE'; }).length);
    var used = mine.all.length - calc.lineup(mine.players).starters.length - ir;
    if(used < BENCH_SIZE) return 'Deine Bank hat noch Platz (' + used + ' von ' + BENCH_SIZE + ').';
    var drop = calc.weakest(mine.players.concat([added]), level);
    return drop && drop !== added ? 'Dafür könnte gehen: <strong>' + esc(drop.name) + '</strong>' + injury(drop) + ' (' + POS_LABEL[drop.pos] + ').' : '';
  }
  function renderFreeAgents(mine){
    var token = ++faToken, open = gaps(mine), need = SKILL.concat(open.reduce(function(l, g){ return l.concat(g.pos); }, []).filter(function(p){ return SKILL.indexOf(p) < 0; }));
    fill('tipp-free-agents', 'wird geladen…', '<p class="copy">Wird geladen…</p>');
    Promise.all(need.map(fetchFreeAgents)).then(function(lists){
      if(token !== faToken) return;
      var free = lists.reduce(function(l, x){ return l.concat(x); }, []), starters = calc.lineup(mine.players).starters.map(function(s){ return s.p; });
      var tips = calc.upgrades(mine.players, free.filter(function(p){ return SKILL.indexOf(p.pos) >= 0; }), MIN_FREE).slice(0, 3);
      if(open.length) renderGaps(mine, free);
      fill('tipp-free-agents', tips.length ? tips[0].p.name + ' ' + signed(tips[0].gain) + ' pro Woche' : 'Kader behalten',
        (tips.length ? '<p class="copy">Diese freien Spieler lassen deutlich mehr Punkte pro Woche erwarten als dein schwächster Starter. Sicher ist das nicht.</p>' + tips.map(function(t){
          return '<div class="tm-item"><div class="tt-trade-head">' + esc(t.p.name) + injury(t.p) + ' ' + signed(t.gain) + '</div><div class="tm-meta">' + POS_LABEL[t.p.pos] + ' · ' + esc(t.p.proTeam) + ' · erwartet ' + fmt(t.p.e) + '</div>' +
            (t.swap ? 'Rückt für <strong>' + esc(t.swap.name) + '</strong> (' + fmt(t.swap.e) + ') in die Aufstellung. ' : '') + dropText(mine, t.p) + '</div>';
        }).join('') : '<p class="copy">Gerade lässt kein freier Spieler mindestens ' + MIN_FREE + ' Punkte pro Woche mehr erwarten. Behalte deinen Kader: Kleinere Vorsprünge waren 2026 meist Zufall.</p>') +
        '<h3 class="fx-sub">Die besten Freien pro Position</h3><table class="fx-table"><thead><tr><th>Pos.</th><th>Frei</th><th class="num">Erw.</th><th class="num">Dein Starter</th></tr></thead><tbody>' + SKILL.map(function(pos, i){
          var mineLow = starters.filter(function(p){ return p.pos === pos; }).sort(best).pop();
          return lists[i].slice(0, 2).map(function(p){
            return '<tr><td>' + POS_LABEL[pos] + '</td><td>' + esc(p.name) + injury(p) + ' <small>' + esc(p.proTeam) + '</small></td><td class="num">' + fmt(p.e) + '</td><td class="num">' + (mineLow ? fmt(mineLow.e) : '–') + '</td></tr>';
          }).join('');
        }).join('') + '</tbody></table><p class="fx-note">«Dein Starter» ist dein schwächster auf dieser Position. Kicker und Defenses stehen nur da, wenn dir nächste Woche einer fehlt, weil sich ihre Punkte kaum vorhersagen lassen.</p>');
    }).catch(function(){
      if(token !== faToken) return;
      fill('tipp-free-agents', 'nicht geladen', '<p class="copy">Die Free Agents konnten nicht geladen werden.</p><button type="button" class="btn tm-more" id="ttRetry">Erneut versuchen</button>');
      byId('ttRetry').addEventListener('click', function(){ renderFreeAgents(mine); });
    });
  }

  /* --- Trades: ein Team nach dem anderen, damit die Seite auf dem Handy nicht stockt --- */
  function renderTrades(mine){
    var others = teams.filter(function(t){ return t !== mine; }), ideas = [];
    fill('tipp-trades', 'wird berechnet…', '<p class="copy">Wird berechnet…</p>');
    (function next(){
      var team = others.shift();
      if(!team) return showTrades(mine, ideas.sort(function(a, b){ return b.score - a.score; }).slice(0, 3));
      ideas = ideas.concat(calc.trades(mine.players, [team], level, { min: MIN_TRADE, maxGap: 0.25 }));
      setTimeout(next, 0);
    })();
  }
  function showTrades(mine, ideas){
    function side(label, players){
      return '<div><span class="tm-meta">' + label + '</span>' + players.map(function(p){ return '<div class="tt-player"><strong>' + esc(p.name) + injury(p) + '</strong><small>' + POS_LABEL[p.pos] + ' · erwartet ' + fmt(p.e) + '</small></div>'; }).join('') + '</div>';
    }
    fill('tipp-trades', ideas.length ? count(ideas.length, 'Idee, die', 'Ideen, die') + (ideas.length === 1 ? ' beiden hilft' : ' beiden helfen') : 'gerade keine',
      (lastWeek >= LIGA_WEEKS ? '<p class="copy">In den Playoffs sind keine Trades mehr möglich. So sähen die Ideen jetzt aus.</p>' : '') +
      (ideas.length ? '<p class="copy">Auf dem Papier macht jeder Trade beide Aufstellungen besser. Die Zahlen sind erwartete Punkte pro Woche. Eigene Ideen prüfst du mit dem <a href="index.html#trade-rechner">Trade-Rechner</a>.</p>' + ideas.map(function(i){
        return '<div class="tm-item"><div class="tt-trade-head">Mit ' + esc(i.team.name) + '</div><div class="tt-trade">' + side('Du gibst', i.give) + side('Du bekommst', i.get) + '</div><div class="tm-meta">Du ' + signed(i.mine) + ', ' + esc(i.team.name) + ' ' + signed(i.theirs) + ' pro Woche</div></div>';
      }).join('') : '<p class="copy">Gerade gibt es keinen Trade, der dir und dem anderen Team hilft.</p>'));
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

  /* data: id, over (Saison vorbei, dann keine Tipps mehr), season, roster, catches, stats, power, rostered, waiver, history, injuries */
  function init(data){
    D = data;
    D.rostered = new Set(((data.rostered && data.rostered.ids) || []).map(String));
    if(!data.rostered) D.power = null; // sonst stünden vergebene Spieler unter den freien
    var weeks = D.stats.weeksArchived || [];
    lastWeek = weeks.length ? Math.max.apply(null, weeks) : 0;
    teams = readTeams();
    level = calc.replacement(teams);
  }
  function mount(){
    var mine = teams.filter(function(t){ return t.id === D.id; })[0];
    renderKader(mine);
    if(!D.over && D.power){
      renderGaps(mine, null);
      renderAnalyse(analyse());
      renderFreeAgents(mine);
      renderTrades(mine);
      renderWaiver();
    }
    if(byId('tipp-bilanz')) renderHistory();
  }

  global.PlaybookTips = { init: init, kaderHtml: kaderHtml, tipsHtml: tipsHtml, mount: mount };
})(window);
