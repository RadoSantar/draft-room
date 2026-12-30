/* Fantasy Playbook – Teilen als Zeitungsartikel. Ein Tipp auf "Teilen" (shared.shareButtonHtml) setzt den Text
   aus dem umgebenden Aufklapp-Inhalt als Bild im Zeitungslook, zeigt es als Vorschau und gibt es mit Titel und
   Link ans Teilen-Menü des Handys. Kann das Gerät keine Bilder teilen, lässt es sich speichern.
   Eingebunden in start.html, schedule.html und power-rankings.html. */
(function(global){
  var W = 1080, PAD = 64, GAP = 44, MAX_H = 1900, COL = (W - 2 * PAD - GAP) / 2;
  var PAPER = '#f7f1e1', INK = '#1d1b16', SOFT = '#6b6455', AMBER = '#e9a73b';
  var BODY = '400 28px "Source Serif 4", Georgia, serif', LINE = 38, PARA = 14;
  var MONO = '600 22px "IBM Plex Mono", monospace';
  var FONTS = ['80px Anton', '700 84px "Source Serif 4"', BODY, MONO];

  function articleText(btn){
    var box = btn.closest('.details-content');
    if(!box) return '';
    var copy = box.cloneNode(true);
    copy.querySelectorAll('.share-btn, .start-news-link, .tx-an-label, details').forEach(function(n){ n.remove(); });
    copy.querySelectorAll('br').forEach(function(n){ n.replaceWith('\n'); });
    copy.querySelectorAll('p, h3, div').forEach(function(n){ n.append('\n\n'); });
    return copy.textContent.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  }
  function wrap(ctx, text, width, firstLines, indent){
    var lines = [], line = [];
    function fits(word){ return ctx.measureText(line.concat(word).join(' ')).width <= width - (lines.length < firstLines ? indent : 0); }
    text.split(/\s+/).forEach(function(word){
      while(!fits(word)){
        /* Zusammengesetzte Wörter am letzten Bindestrich trennen, der noch in die Zeile passt */
        var cutAt = word.lastIndexOf('-', word.length - 3);
        while(cutAt > 1 && !fits(word.slice(0, cutAt + 1))) cutAt = word.lastIndexOf('-', cutAt - 1);
        if(cutAt > 1){ line.push(word.slice(0, cutAt + 1)); word = word.slice(cutAt + 1); }
        else if(!line.length) break;
        lines.push(line); line = [];
      }
      line.push(word);
    });
    if(line.length) lines.push(line);
    return lines;
  }

  /* Alle Textzeilen; der erste Buchstabe steht als Initiale über drei Zeilen */
  function layout(ctx, paras){
    ctx.font = '104px Anton, sans-serif';
    var cap = paras.length && /^[A-ZÄÖÜ]/.test(paras[0]) ? paras[0].charAt(0) : '';
    var indent = cap ? Math.ceil(ctx.measureText(cap).width) + 12 : 0, out = [];
    ctx.font = BODY;
    paras.forEach(function(p, i){
      var first = i === 0 && cap, lines = wrap(ctx, first ? p.slice(1) : p, COL, first ? 3 : 0, indent);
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
    var width = COL - l.x, text = l.words.join(' '), extra = 0;
    if(!l.last && l.words.length > 1){
      extra = (width - ctx.measureText(text).width) / (l.words.length - 1);
      if(extra > 90) extra = 0;
    }
    if(!extra){ ctx.fillText(text, x + l.x, y); return; }
    var cx = x + l.x, space = ctx.measureText(' ').width;
    l.words.forEach(function(w){ ctx.fillText(w, cx, y); cx += ctx.measureText(w).width + space + extra; });
  }

  function draw(title, kicker, text, site){
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var turf = getComputedStyle(document.documentElement).getPropertyValue('--turf').trim() || '#1f4637';

    var size = 104, head, headline = title.toUpperCase();
    do { size -= 6; ctx.font = size + 'px Anton, sans-serif'; head = wrap(ctx, headline, W - 2 * PAD, 0, 0); }
    while(size > 56 && (head.length > 3 || head.some(function(l){ return ctx.measureText(l.join(' ')).width > W - 2 * PAD; })));
    var headLine = Math.round(size * 1.2), top = 262 + head.length * headLine + 36;

    /* Zu lange Texte enden nach einem ganzen Satz, der Rest steht auf der Seite */
    var paras = text.split(/\n+/).filter(Boolean), room = MAX_H - top - 130, cut = false, set, cols;
    for(;;){
      set = layout(ctx, paras); cols = split(set.lines);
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
    /* Ohne Netz nicht auf die Schriften warten */
    return Promise.race([fonts, new Promise(function(r){ setTimeout(r, 2500); })]).then(function(){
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
    render(title, kicker, articleText(btn), location.host + location.pathname.replace(/\/[^/]*$/, '')).then(function(blob){ openPreview(blob, title, url); })
      .catch(function(){ label.textContent = 'Teilen geht hier nicht'; setTimeout(function(){ label.textContent = 'Teilen'; }, 2500); })
      .then(function(){ btn.disabled = false; });
  });
})(window);
