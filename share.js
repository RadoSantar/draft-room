/* Fantasy Playbook – Teilen als Zeitungsartikel. Ein Tipp auf "Teilen" (shared.shareButtonHtml) setzt den Text
   aus dem umgebenden Aufklapp-Inhalt als Bild im Zeitungslook, zeigt es als Vorschau und gibt es mit Titel und
   Link ans Teilen-Menü des Handys. Kann das Gerät keine Bilder teilen, lässt es sich speichern.
   Tabellen und Listen lassen sich im gleichen Look als Bild teilen (register/buttonHtml). */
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
    copy.querySelectorAll('.share-btn, .no-share, .start-news-link, .tx-an-label, .article-title, .article-number, details').forEach(function(n){ n.remove(); });
    /* Das Resultat steht im Bild am Schluss, weil die Schlagzeile der Titel ist */
    copy.querySelectorAll('.article-score').forEach(function(n){ n.textContent = 'Endstand: ' + n.textContent; n.parentNode.append(n); });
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
  function script(file){
    return new Promise(function(ok, fail){
      var el = document.createElement('script');
      el.src = new URL(file, BASE).href; el.onload = ok; el.onerror = fail;
      document.head.appendChild(el);
    });
  }
  function loadHyphenation(){
    hyphenLoading = hyphenLoading || Promise.all([script('vendor/hyphen.js'), script('vendor/hyphen-de.js')]).then(function(){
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
  function drawLine(ctx, l, x, y, colWidth){
    var width = (colWidth || COL) - l.x, natural = ctx.measureText(l.words.join(' ')).width, gaps = l.words.length - 1;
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

  /* Gezeichnetes Bild des Artikels für das geteilte Zeitungsbild; ohne Bild oder bei einem Fehler null. Auf der News-Seite
     steht es schon über dem Text. Startseite, Spielplan und Transfermarkt laden beim ersten Teilen die Artikel und
     zeichnen dasselbe Bild wie die News-Seite. Dauert das zu lange, geht es ohne Bild weiter. */
  var PIC_W = W - 2 * PAD, PIC_H = Math.round(PIC_W * 9 / 16), PIC_GAP = 34;
  var PIC_URL = /#(game-recap|week-recap|week-preview|week-team|season-recap|tx-col)-|news\.html#\d{4}-/, PIC_WAIT = 8000, artLoading = null;
  function loadArticles(){
    var v = new URL(BASE).search; /* gleiche Version wie share.js */
    artLoading = artLoading || script('news-motive.js' + v).then(function(){ return script('news-bilder.js' + v); }).then(function(){ return script('news-artikel.js' + v); })
      .then(function(){ return global.PlaybookArtikel.load(); }).catch(function(e){ artLoading = null; throw e; });
    return artLoading;
  }
  function articlePicture(btn){
    var art = btn.closest('.n-article'), svg = art && art.querySelector('.n-pic svg'), url = btn.dataset.shareUrl;
    if(svg) return svgImage(svg);
    if(!PIC_URL.test(url)) return Promise.resolve(null);
    var drawn = loadArticles().then(function(){
      var a = global.PlaybookArtikel.byUrl(url), box = document.createElement('div');
      if(!a) return null;
      box.innerHTML = global.PlaybookBilder.svg(a.pic[0], a.pic[1], '');
      return svgImage(box.querySelector('svg'));
    }).catch(function(){ return null; });
    return Promise.race([drawn, new Promise(function(ok){ setTimeout(ok, PIC_WAIT, null); })]);
  }
  function svgImage(svg){
    var copy = svg.cloneNode(true);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', PIC_W); copy.setAttribute('height', PIC_H);
    return new Promise(function(ok){
      var img = new Image();
      img.onload = function(){ ok(img); }; img.onerror = function(){ ok(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    });
  }
  /* Zeichnet das Bild unter die Schlagzeile */
  function drawPicture(ctx, pic, top){ if(pic) ctx.drawImage(pic, PAD, top - PIC_H - PIC_GAP, PIC_W, PIC_H); }

  function site(){ return location.host + location.pathname.replace(/\/[^/]*$/, ''); }
  function turfColor(){ return getComputedStyle(document.documentElement).getPropertyValue('--turf').trim() || '#1f4637'; }
  /* Schlagzeile so gross wie möglich, höchstens drei Zeilen. top = wo der Inhalt darunter beginnt */
  function headline(ctx, title, pic){
    var size = 104, lines, text = title.toUpperCase();
    do { size -= 6; ctx.font = size + 'px Anton, sans-serif'; lines = wrap(ctx, text, W - 2 * PAD); }
    while(size > 56 && (lines.length > 3 || lines.some(function(l){ return ctx.measureText(l.join(' ')).width > W - 2 * PAD; })));
    var step = Math.round(size * 1.2);
    return { size: size, lines: lines, step: step, under: 262 + lines.length * step + 36, top: 262 + lines.length * step + 36 + (pic ? PIC_H + PIC_GAP : 0) };
  }
  function rule(ctx, y, h, color){ ctx.fillStyle = color || INK; ctx.fillRect(PAD, y, W - 2 * PAD, h); }
  /* Papier, Zeitungskopf, Schlagzeile und Fusszeile; setzt die Grösse der Leinwand */
  function paper(ctx, head, kicker, bodyHeight, footText){
    var canvas = ctx.canvas;
    canvas.width = W; canvas.height = head.top + bodyHeight + 130;
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, canvas.height);
    ctx.textAlign = 'center'; ctx.fillStyle = turfColor();
    ctx.font = '700 84px "Source Serif 4", Georgia, serif'; ctx.fillText('Fantasy Playbook', W / 2, 118);
    rule(ctx, 150, 6); rule(ctx, 161, 2);
    ctx.font = MONO; ctx.fillStyle = INK;
    ctx.textAlign = 'left'; ctx.fillText('SWISS LEAGUE', PAD, 196);
    ctx.textAlign = 'right'; ctx.fillText(kicker.toUpperCase(), W - PAD, 196);
    rule(ctx, 214, 2);
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = head.size + 'px Anton, sans-serif';
    head.lines.forEach(function(l, i){ ctx.fillText(l.join(' '), PAD, 240 + head.size + i * head.step); });
    ctx.fillStyle = AMBER; ctx.fillRect(PAD, head.under - 34, 150, 8);
    var foot = canvas.height - 88;
    rule(ctx, foot, 2);
    ctx.font = MONO; ctx.fillStyle = SOFT; ctx.fillText(footText + site(), PAD, foot + 44);
  }

  function draw(title, kicker, text, pic){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), head = headline(ctx, title, pic), top = head.top;

    /* Zu lange Texte enden nach einem ganzen Satz, der Rest steht auf der Seite */
    var paras = text.split(/\n+/).filter(Boolean), room = MAX_H + (pic ? 300 : 0) - top - 130, cut = false, set, cols, cache = {}, names = {};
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

    paper(ctx, head, kicker, bodyH, cut ? 'WEITERLESEN: ' : 'MEHR DAVON: ');
    drawPicture(ctx, pic, top);
    ctx.fillStyle = turfColor();
    if(set.cap){ ctx.font = '104px Anton, sans-serif'; ctx.fillText(set.cap, PAD, top + 3 * LINE - 10); }
    ctx.font = BODY; ctx.fillStyle = INK;
    cols.forEach(function(lines, c){
      var y = top + 28;
      lines.forEach(function(l){ drawLine(ctx, l, PAD + c * (COL + GAP), y); y += LINE + (l.last ? PARA : 0); });
    });
    if(cols[1].length){ ctx.fillStyle = 'rgba(29,27,22,.25)'; ctx.fillRect(W / 2 - 1, top + 4, 2, bodyH - 6); }

    return canvas;
  }

  /* Text auf eine Breite bringen: erst kleiner, dann abgeschnitten */
  function fitText(ctx, text, x, y, width, size, font, min){
    do { ctx.font = font.replace('$', size); size -= 1; } while(ctx.measureText(text).width > width && size >= (min || 20));
    while(ctx.measureText(text).width > width && text.length > 2) text = text.slice(0, -2).trim() + '…';
    ctx.fillText(text, x, y);
  }
  var SERIF = '700 $px "Source Serif 4", Georgia, serif', SERIF_PLAIN = '400 $px "Source Serif 4", Georgia, serif', MONOS = '600 $px "IBM Plex Mono", monospace';

  /* Tabelle im Zeitungslook. spec = { title, kicker, note, groups: [{ label, rows }], cols: [{ label, width, align, serif }] },
     eine Zeile ist { cells: [...], mine }. Spalten ohne width teilen sich den Rest. */
  function drawTable(spec, pic){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), head = headline(ctx, spec.title, pic);
    var ROW = 66, HEAD = 46, LABEL = 58, inner = W - 2 * PAD, fixed = 0, open = 0;
    spec.cols.forEach(function(c){ if(c.width) fixed += c.width; else open++; });
    var cols = [], x = PAD;
    spec.cols.forEach(function(c){ var w = c.width || (inner - fixed) / open; cols.push({ x: x, w: w, c: c }); x += w; });
    ctx.font = BODY;
    var note = spec.note ? wrap(ctx, spec.note, inner) : [];
    var height = spec.groups.reduce(function(h, g){ return h + (g.label ? LABEL : 0) + HEAD + g.rows.length * ROW + 14; }, 0) + (note.length ? note.length * LINE + 12 : 0);
    paper(ctx, head, spec.kicker || '', height, 'MEHR DAVON: ');
    drawPicture(ctx, pic, head.top);
    var y = head.top, turf = turfColor();
    function cell(col, text, base, style, size, mono){
      var pad = 10, at = col.c.align === 'right' ? col.x + col.w - pad : (col.c.align === 'center' ? col.x + col.w / 2 : col.x + pad);
      ctx.textAlign = col.c.align || 'left'; ctx.fillStyle = style;
      fitText(ctx, String(text), at, base, col.w - pad * 1.5, size, mono, 18);
    }
    spec.groups.forEach(function(g){
      if(g.label){ ctx.textAlign = 'left'; ctx.fillStyle = turf; ctx.font = '38px Anton, sans-serif'; ctx.fillText(g.label.toUpperCase(), PAD + 10, y + 40); y += LABEL; }
      cols.forEach(function(col){ cell(col, (col.c.label || '').toUpperCase(), y + 30, SOFT, 21, MONOS); });
      y += HEAD; rule(ctx, y - 4, 3);
      g.rows.forEach(function(r){
        if(r.mine){ ctx.fillStyle = 'rgba(233,167,59,.28)'; ctx.fillRect(PAD, y, inner, ROW); }
        cols.forEach(function(col, i){ cell(col, r.cells[i], y + 43, col.c.serif ? INK : (r.win === i ? turf : (r.win == null || r.win === -1 || col.c.label === '' ? INK : SOFT)), col.c.serif ? 31 : 27, col.c.serif ? SERIF : MONOS); });
        y += ROW; rule(ctx, y - 1, 1, 'rgba(29,27,22,.25)');
      });
      y += 14;
    });
    ctx.textAlign = 'left'; ctx.fillStyle = SOFT; ctx.font = BODY;
    note.forEach(function(l, i){ ctx.fillText(l.join(' '), PAD, y + 30 + i * LINE); });
    return canvas;
  }

  /* Liste aus Symbol, Rubrik, Name und Text, zwei Spalten. spec.items = [{ icon, title, name, text }] */
  function drawList(spec){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), head = headline(ctx, spec.title);
    var IN = 74, w = COL - IN, small = '400 24px "Source Serif 4", Georgia, serif';
    var items = spec.items.map(function(it){
      ctx.font = '700 33px "Source Serif 4", Georgia, serif'; var name = wrap(ctx, it.name, w);
      ctx.font = small; var text = wrap(ctx, it.text, w);
      return { it: it, name: name, text: text, h: 30 + name.length * 38 + text.length * 31 + 34 };
    });
    var rows = [], total = 0;
    for(var i = 0; i < items.length; i += 2){ var h = Math.max(items[i].h, items[i + 1] ? items[i + 1].h : 0); rows.push(h); total += h; }
    paper(ctx, head, spec.kicker || '', total, 'MEHR DAVON: ');
    var y = head.top, turf = turfColor();
    items.forEach(function(o, n){
      var x = PAD + (n % 2) * (COL + GAP), at = y;
      ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '46px sans-serif'; ctx.fillText(o.it.icon, x, at + 52);
      ctx.fillStyle = SOFT; fitText(ctx, o.it.title.toUpperCase(), x + IN, at + 22, w, 20, MONOS, 14);
      ctx.fillStyle = turf; ctx.font = '700 33px "Source Serif 4", Georgia, serif';
      o.name.forEach(function(l, k){ ctx.fillText(l.join(' '), x + IN, at + 58 + k * 38); });
      ctx.fillStyle = INK; ctx.font = small;
      o.text.forEach(function(l, k){ ctx.fillText(l.join(' '), x + IN, at + 54 + o.name.length * 38 + k * 31); });
      if(n % 2 || n === items.length - 1){ y += rows[Math.floor(n / 2)]; if(n < items.length - 1) rule(ctx, y - 14, 1, 'rgba(29,27,22,.25)'); }
    });
    return canvas;
  }

  /* Schriften (und für Fliesstext die Silbentrennung) laden, ohne Netz aber nicht ewig warten */
  function ready(withText){
    var fonts = document.fonts ? Promise.all(FONTS.map(function(f){ return document.fonts.load(f, 'Aäß'); })).catch(function(){}) : Promise.resolve();
    return Promise.race([Promise.all([fonts, withText ? loadHyphenation() : null]), new Promise(function(r){ setTimeout(r, 4000); })]);
  }
  function toBlob(canvas){
    return new Promise(function(resolve, reject){
      canvas.toBlob(function(b){ if(b) resolve(b); else reject(new Error('Bild konnte nicht erstellt werden')); }, 'image/png');
    });
  }

  function openPreview(blob, title, url){
    var file = new File([blob], 'fantasy-playbook.png', { type: 'image/png' }), src = URL.createObjectURL(blob);
    var canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
    var dlg = document.createElement('dialog');
    dlg.className = 'share-dialog';
    dlg.setAttribute('aria-label', 'Bild teilen');
    dlg.innerHTML = '<div class="share-preview"><img alt=""></div><div class="share-actions">' +
      (canShare ? '<button type="button" class="share-btn" data-do="share">Teilen</button>' : '<button type="button" class="share-btn" data-do="link">Link kopieren</button>') +
      '<a class="share-second" download="fantasy-playbook.png">Bild speichern</a><button type="button" class="share-second" data-do="close">Schliessen</button></div>';
    dlg.querySelector('img').src = src;
    dlg.querySelector('img').alt = 'Vorschau: ' + title;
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

  /* Knopf für ein Bild aus Daten: source ist der Name, unter dem die Seite ihren Inhalt anmeldet. */
  var sources = {};
  function buttonHtml(source, title, url, label){
    return window.DraftRoomShared.shareButtonHtml(title, url).replace('<button ', '<button data-share-source="' + source + '" ').replace('<span>Teilen</span>', '<span>' + (label || 'Als Bild teilen') + '</span>');
  }

  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('.share-btn[data-share-url]');
    if(!btn || btn.disabled) return;
    e.preventDefault();
    var title = btn.dataset.shareTitle, url = new URL(PlaybookConfig.withSeason(btn.dataset.shareUrl, PlaybookConfig.view), location.href).href; /* mit Jahr, damit der Link nach dem Saisonwechsel stimmt */
    var kicker = (btn.dataset.shareKicker || '').replace(/[^\wÀ-ÿ·&\- ]/g, '').trim();
    var label = btn.querySelector('span'), idle = label.textContent;
    btn.disabled = true;
    label.textContent = 'Moment…';
    /* Tabellen und Listen liefern ihren Inhalt über register(), alles andere ist Fliesstext */
    var source = sources[btn.dataset.shareSource];
    Promise.all([articlePicture(btn), ready(!source)]).then(function(res){
      if(!source) return draw(title, kicker, articleText(btn), res[0]);
      var spec = source(btn);
      title = spec.title;
      return spec.canvas || (spec.items ? drawList(spec) : drawTable(spec, res[0]));
    }).then(toBlob).then(function(blob){ label.textContent = idle; openPreview(blob, title, url); })
      .catch(function(){ label.textContent = 'Teilen geht hier nicht'; setTimeout(function(){ label.textContent = idle; }, 2500); })
      .then(function(){ btn.disabled = false; });
  });

  global.PlaybookShare = { register: function(name, fn){ sources[name] = fn; }, buttonHtml: buttonHtml, ready: ready, fitText: fitText, wrap: wrap,
    /* für die Titelseite der Woche (titelseite.js) */
    justify: justify, drawLine: drawLine, svgImage: svgImage, toBlob: toBlob, site: site, turfColor: turfColor };
})(window);
