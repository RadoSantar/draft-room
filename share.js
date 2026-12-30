/* Fantasy Playbook – Teilen als Zeitungsartikel. Ein Tipp auf "Teilen" (shared.shareButtonHtml) setzt den Text
   aus dem umgebenden Aufklapp-Inhalt als Bild im Zeitungslook, zeigt es als Vorschau und gibt es mit Titel und
   Link ans Teilen-Menü des Handys. Kann das Gerät keine Bilder teilen, lässt es sich speichern.
   Eingebunden in start.html, schedule.html und power-rankings.html. */
(function(global){
  var W = 1080, PAD = 56, GAP = 40, MAX_H = 1900, COL = (W - 2 * PAD - GAP) / 2;
  var PAPER = '#f7f1e1', INK = '#1d1b16', SOFT = '#6b6455', AMBER = '#e9a73b';
  var BODY = '400 27px "Source Serif 4", Georgia, serif', LINE = 37, PARA = 14;
  var FLEX = 0.04; /* so viel darf die Schrift einer Zeile breiter laufen, damit die Wortabstände klein bleiben */
  var MONO = '600 22px "IBM Plex Mono", monospace';
  var FONTS = ['80px Anton', '700 84px "Source Serif 4"', BODY, MONO];

  function articleText(btn){
    var box = btn.closest('.details-content');
    if(!box) return '';
    var copy = box.cloneNode(true);
    copy.querySelectorAll('.share-btn, .react, .start-news-link, .tx-an-label, details').forEach(function(n){ n.remove(); });
    copy.querySelectorAll('br').forEach(function(n){ n.replaceWith('\n'); });
    copy.querySelectorAll('p, h3, div').forEach(function(n){ n.append('\n\n'); });
    return copy.textContent.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  }
  function wrap(ctx, text, width){
    var lines = [], line = [];
    text.split(/\s+/).forEach(function(word){
      if(line.length && ctx.measureText(line.concat(word).join(' ')).width > width){ lines.push(line); line = []; }
      line.push(word);
    });
    if(line.length) lines.push(line);
    return lines;
  }

  /* Silbentrennung (vendor/, Paket "hyphen") lädt erst beim ersten Teilen. Ohne sie wird nur an Bindestrichen getrennt. */
  var BASE = document.currentScript ? document.currentScript.src : location.href, hyphenate = null, hyphenLoading = null;
  var SOFT_BREAK = '\u00AD';
  /* Teamnamen und englische Football-Begriffe trennen die deutschen Regeln falsch, sie bleiben ganz */
  var WHOLE = /^(match-?ups?|high-?scorer?s?|low-?scorer?s?|game-?changers?|break-?outs?|blow-?outs?|line-?ups?|waivers?|play-?offs?|touchdowns?|quarterbacks?|receivers?|tight|runningbacks?|rookies?|drafts?|sleepers?|steals?|boom|bust|league|wire|trades?|claims?|manager(in)?|teams?|score|roster|starters?|bench|streaming)$/i;
  function loadHyphenation(){
    function script(file){
      return new Promise(function(ok, fail){
        var el = document.createElement('script');
        el.src = new URL('vendor/' + file, BASE).href; el.onload = ok; el.onerror = fail;
        document.head.appendChild(el);
      });
    }
    hyphenLoading = hyphenLoading || Promise.all([script('hyphen.js'), script('hyphen-de.js')]).then(function(){
      hyphenate = global.createHyphenator(global.hyphenationPatternsDe1996, { minWordLength: 6 });
    }).catch(function(){ hyphenLoading = null; });
    return hyphenLoading;
  }
  /* Wort in trennbare Stücke; ein Stück mit eigenem Bindestrich am Ende braucht beim Trennen keinen weiteren */
  function pieces(word, names){
    var out = [];
    word.replace(/([A-Za-zÄÖÜäöüß]{2}-)(?=[A-Za-zÄÖÜäöüß0-9]{2})/g, '$1\n').split('\n').forEach(function(part){
      var bare = part.replace(/[^A-Za-zÄÖÜäöüß]/g, '');
      if(!hyphenate || bare.length < 6 || WHOLE.test(bare) || names[bare] || /[A-Z].*[A-Z]/.test(bare)){ out.push(part); return; }
      var syl = hyphenate(part).split(SOFT_BREAK), acc = '';
      syl.forEach(function(s, i){
        acc += s;
        var rest = syl.slice(i + 1).join('');
        /* mindestens zwei Buchstaben vor und drei nach der Trennung */
        if(!rest || (acc.replace(/[^A-Za-zÄÖÜäöüß]/g, '').length >= 2 && rest.replace(/[^A-Za-zÄÖÜäöüß]/g, '').length >= 3)){ out.push(acc); acc = ''; }
      });
    });
    return out;
  }
  /* Absatz im Blocksatz: wählt die Umbrüche für den ganzen Absatz so, dass die Wortabstände möglichst gleichmässig
     sind (statt Zeile für Zeile zu füllen). Liefert Zeilen als Wortlisten. */
  function justify(ctx, text, width, firstLines, indent, names){
    var P = [];
    text.split(/\s+/).forEach(function(w){ pieces(w, names).forEach(function(t, i, all){ P.push({ t: t, start: i === 0, end: i === all.length - 1 }); }); });
    var space = ctx.measureText(' ').width, n = P.length, best = {};
    function lineWords(from, to){
      var words = [];
      for(var i = from; i < to; i++){ if(P[i].start || i === from) words.push(P[i].t); else words[words.length - 1] += P[i].t; }
      if(!P[to - 1].end && !/-$/.test(P[to - 1].t)) words[words.length - 1] += '-';
      return words;
    }
    best['0,0'] = { cost: 0 };
    var queue = [['0,0', 0, 0]], seen = { '0,0': 1 }, goal = null;
    while(queue.length){
      queue.sort(function(a, b){ return a[1] - b[1]; });
      var cur = queue.shift(), from = cur[1], ln = cur[2], base = best[cur[0]];
      if(from === n){ if(!goal || base.cost < goal.cost) goal = base; continue; }
      var max = width - (ln < firstLines ? indent : 0);
      for(var to = from + 1; to <= n; to++){
        var words = lineWords(from, to), gaps = words.length - 1, natural = ctx.measureText(words.join(' ')).width, free = max - natural;
        if(free > 0) free = Math.max(0, free - natural * FLEX);
        if(free < -gaps * space * 0.15 && to > from + 1){ if(words.join(' ').length > 6 && free < -space * 4 - 40) break; continue; }
        var last = to === n, stretch = gaps ? free / gaps / space : free / space, cost = last && free >= 0 ? 0 : Math.pow(Math.abs(stretch), 3) + 0.05;
        if(!gaps && !last) cost += 200;
        if(!P[to - 1].end) cost += /-$/.test(P[to - 1].t) ? 0.1 : (base.hyph ? 1.5 : 0.3);
        if(last && words.length === 1 && words[0].length < 6) cost += 2;
        var key = to + ',' + Math.min(ln + 1, firstLines), total = base.cost + cost;
        if(!best[key] || total < best[key].cost) best[key] = { cost: total, prev: base, words: words, hyph: !P[to - 1].end };
        if(!seen[key]){ seen[key] = 1; queue.push([key, to, Math.min(ln + 1, firstLines)]); }
      }
    }
    var lines = [];
    for(var node = goal; node && node.words; node = node.prev) lines.unshift(node.words);
    return lines;
  }

  /* Alle Textzeilen; der erste Buchstabe steht als Initiale über drei Zeilen */
  function layout(ctx, paras, cache, names){
    ctx.font = '104px Anton, sans-serif';
    var cap = paras.length && /^[A-ZÄÖÜ]/.test(paras[0]) ? paras[0].charAt(0) : '';
    var indent = cap ? Math.ceil(ctx.measureText(cap).width) + 12 : 0, out = [];
    ctx.font = BODY;
    paras.forEach(function(p, i){
      var first = i === 0 && cap, key = (first ? '1' : '0') + p;
      var lines = cache[key] = cache[key] || justify(ctx, first ? p.slice(1) : p, COL, first ? 3 : 0, indent, names);
      lines.forEach(function(words, n){ out.push({ words: words, last: n === lines.length - 1, x: first && n < 3 ? indent : 0 }); });
    });
    return { cap: cap, lines: out };
  }
  function columnHeight(lines){ return lines.reduce(function(h, l, i){ return h + LINE + (l.last && i < lines.length - 1 ? PARA : 0); }, 0); }
  function split(lines){
    var half = Math.max(Math.ceil(lines.length / 2), Math.min(3, lines.length));
    while(half < lines.length && columnHeight(lines.slice(0, half)) < columnHeight(lines.slice(half))) half++;
    return [lines.slice(0, half), lines.slice(half)];
  }
  function drawLine(ctx, l, x, y){
    var width = COL - l.x, natural = ctx.measureText(l.words.join(' ')).width, gaps = l.words.length - 1;
    var free = width - natural, scale = 1;
    if(l.last) free = Math.min(free, 0);
    if(free > 0){ scale = 1 + Math.min(FLEX, free / natural); free = width - natural * scale; }
    /* Reicht das nicht, bleibt die Zeile lieber etwas kürzer, als dass Löcher entstehen */
    var plain = ctx.measureText(' ').width, space = Math.min(plain * 4, plain + (gaps ? free / gaps / scale : 0)), cx = 0;
    ctx.save();
    ctx.translate(x + l.x, y); ctx.scale(scale, 1);
    l.words.forEach(function(w){ ctx.fillText(w, cx, 0); cx += ctx.measureText(w).width + space; });
    ctx.restore();
  }

  function draw(title, kicker, text, site){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var turf = getComputedStyle(document.documentElement).getPropertyValue('--turf').trim() || '#1f4637';

    var size = 104, head, headline = title.toUpperCase();
    do { size -= 6; ctx.font = size + 'px Anton, sans-serif'; head = wrap(ctx, headline, W - 2 * PAD); }
    while(size > 56 && (head.length > 3 || head.some(function(l){ return ctx.measureText(l.join(' ')).width > W - 2 * PAD; })));
    var headLine = Math.round(size * 1.2), top = 262 + head.length * headLine + 36;

    /* Zu lange Texte enden nach einem ganzen Satz, der Rest steht auf der Seite */
    var paras = text.split(/\n+/).filter(Boolean), room = MAX_H - top - 130, cut = false, set, cols, cache = {}, names = {};
    window.DraftRoomShared.TEAM_NAMES.join(' ').split(' ').forEach(function(w){ names[w] = names[w + 's'] = true; });
    for(;;){
      set = layout(ctx, paras, cache, names); cols = split(set.lines);
      if(Math.max(columnHeight(cols[0]), columnHeight(cols[1])) <= room) break;
      cut = true;
      var last = paras.pop(), end = last.slice(0, -1).search(/[.!?…][»"“”)]*\s(?!.*[.!?…][»"“”)]*\s)/);
      if(end > 0) paras.push(last.slice(0, end + 1 + /^[»"“”)]*/.exec(last.slice(end + 1))[0].length));
      if(!paras.length) break;
    }
    var bodyH = Math.max(columnHeight(cols[0]), columnHeight(cols[1]));

    canvas.width = W; canvas.height = top + bodyH + 130;
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, canvas.height);
    function rule(y, h, color){ ctx.fillStyle = color || INK; ctx.fillRect(PAD, y, W - 2 * PAD, h); }

    ctx.textAlign = 'center'; ctx.fillStyle = turf;
    ctx.font = '700 84px "Source Serif 4", Georgia, serif'; ctx.fillText('Fantasy Playbook', W / 2, 118);
    rule(150, 6); rule(161, 2);
    ctx.font = MONO; ctx.fillStyle = INK;
    ctx.textAlign = 'left'; ctx.fillText('SWISS LEAGUE', PAD, 196);
    ctx.textAlign = 'right'; ctx.fillText(kicker.toUpperCase(), W - PAD, 196);
    rule(214, 2);

    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = size + 'px Anton, sans-serif';
    head.forEach(function(l, i){ ctx.fillText(l.join(' '), PAD, 240 + size + i * headLine); });
    ctx.fillStyle = AMBER; ctx.fillRect(PAD, top - 34, 150, 8);

    ctx.fillStyle = turf;
    if(set.cap){ ctx.font = '104px Anton, sans-serif'; ctx.fillText(set.cap, PAD, top + 3 * LINE - 10); }
    ctx.font = BODY; ctx.fillStyle = INK;
    cols.forEach(function(lines, c){
      var y = top + 28;
      lines.forEach(function(l){ drawLine(ctx, l, PAD + c * (COL + GAP), y); y += LINE + (l.last ? PARA : 0); });
    });
    if(cols[1].length){ ctx.fillStyle = 'rgba(29,27,22,.25)'; ctx.fillRect(W / 2 - 1, top + 4, 2, bodyH - 6); }

    var foot = canvas.height - 88;
    rule(foot, 2);
    ctx.font = MONO; ctx.fillStyle = SOFT; ctx.fillText((cut ? 'WEITERLESEN: ' : 'MEHR DAVON: ') + site, PAD, foot + 44);
    return canvas;
  }

  function render(title, kicker, text, site){
    var fonts = document.fonts ? Promise.all(FONTS.map(function(f){ return document.fonts.load(f, 'Aäß'); })).catch(function(){}) : Promise.resolve();
    /* Ohne Netz nicht auf Schriften und Silbentrennung warten */
    return Promise.race([Promise.all([fonts, loadHyphenation()]), new Promise(function(r){ setTimeout(r, 4000); })]).then(function(){
      return new Promise(function(resolve, reject){
        draw(title, kicker, text, site).toBlob(function(b){ if(b) resolve(b); else reject(new Error('Bild konnte nicht erstellt werden')); }, 'image/png');
      });
    });
  }

  function openPreview(blob, title, url){
    var file = new File([blob], 'fantasy-playbook.png', { type: 'image/png' }), src = URL.createObjectURL(blob);
    var canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
    var dlg = document.createElement('dialog');
    dlg.className = 'share-dialog';
    dlg.setAttribute('aria-label', 'Artikel teilen');
    dlg.innerHTML = '<div class="share-preview"><img alt=""></div><div class="share-actions">' +
      (canShare ? '<button type="button" class="share-btn" data-do="share">Teilen</button>' : '<button type="button" class="share-btn" data-do="link">Link kopieren</button>') +
      '<a class="share-second" download="fantasy-playbook.png">Bild speichern</a><button type="button" class="share-second" data-do="close">Schliessen</button></div>';
    dlg.querySelector('img').src = src;
    dlg.querySelector('img').alt = 'Zeitungsartikel: ' + title;
    dlg.querySelector('a').href = src;
    dlg.addEventListener('click', function(e){
      var act = e.target === dlg ? 'close' : e.target.dataset.do;
      if(act === 'close') dlg.close();
      if(act === 'share'){
        navigator.share({ files: [file], title: title, text: title + '\n' + url }).then(function(){ dlg.close(); }, function(err){
          if(!err || err.name !== 'AbortError') e.target.textContent = 'Hat nicht geklappt';
        });
      }
      if(act === 'link'){
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function(){ e.target.textContent = 'Kopiert ✓'; }, function(){ e.target.textContent = 'Kopieren geht hier nicht'; });
      }
    });
    dlg.addEventListener('close', function(){ URL.revokeObjectURL(src); dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('.share-btn[data-share-url]');
    if(!btn || btn.disabled) return;
    e.preventDefault();
    var title = btn.dataset.shareTitle, url = new URL(btn.dataset.shareUrl, location.href).href;
    var kicker = (btn.dataset.shareKicker || '').replace(/[^\wÀ-ÿ·&\- ]/g, '').trim();
    var label = btn.querySelector('span');
    btn.disabled = true;
    label.textContent = 'Moment…';
    render(title, kicker, articleText(btn), location.host + location.pathname.replace(/\/[^/]*$/, '')).then(function(blob){ label.textContent = 'Teilen'; openPreview(blob, title, url); })
      .catch(function(){ label.textContent = 'Teilen geht hier nicht'; setTimeout(function(){ label.textContent = 'Teilen'; }, 2500); })
      .then(function(){ btn.disabled = false; });
  });
})(window);
