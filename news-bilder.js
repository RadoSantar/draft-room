/* Fantasy Playbook – gezeichnete Bilder für die News-Seite. Alles selbst gezeichnet (SVG), keine Fotos,
   keine Logos. PlaybookBilder.svg(motiv, { a, b, week }) liefert ein Bild im Format 16:9.
   a und b sind Teamnamen; sie bestimmen die Farben. Die Team-Logos auf Helmen, Trikots
   und Fahnen kommen aus news-motive.js. */
(function(global){
  /* Teamfarben: [Hauptfarbe, dunkel, Akzent], Farben der Schilder in icons/teams/. */
  var TEAMS = {
    'Saints of Anarchy': ['#3d4148', '#17191c', '#ffc93c'],
    'Zurich City Ravens': ['#2f86d6', '#15589a', '#f4f6f8'],
    'Run CMC': ['#de2b3a', '#8e1220', '#ffc93c'],
    'Tackleberry Finn': ['#7db648', '#3f7a2b', '#f2d06b'],
    'Sherlock Mahomes': ['#a9713f', '#5e3a1c', '#cde9f2'],
    'Hopp Schwiiz': ['#f7f1e1', '#c9b88f', '#d8232a'],
    'TM06': ['#119494', '#075153', '#fbf8ef'],
    'Buhaaner': ['#f2b71f', '#b87607', '#2b2f36'],
    'Apukalypse Now': ['#e8602c', '#8e2417', '#ffd25a'],
    'Queen of Chaos': ['#7d3aa6', '#431760', '#f6c443']
  };
  var NEUTRAL = ['#f3efe4', '#a39c86', '#1e4638'];
  var SKIES = [['#0d1f3c', '#2f5a8a'], ['#2a1a4a', '#b4576b'], ['#4aa3d8', '#cfeaf5'], ['#3a1c34', '#e08a4c'], ['#101a2e', '#4a4f8f'], ['#7d93a6', '#d5dde2']];
  var uid = 0;
  function col(name){ return TEAMS[name] || NEUTRAL; }
  function sky(week){ return SKIES[(week || 0) % SKIES.length]; }
  function grad(id, from, to, dir){
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (dir ? 1 : 0) + '" y2="' + (dir ? 0 : 1) + '"><stop offset="0" stop-color="' + from + '"/><stop offset="1" stop-color="' + to + '"/></linearGradient>';
  }
  /* Fester Pseudo-Zufall, damit dasselbe Bild immer gleich aussieht. */
  function rnd(seed){ var s = seed * 9301 + 49297; return function(){ s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* look: 0 bis 5, wählt Tageszeit und Wetter (2 = Sonne, 5 = Schnee). */
  function stadium(id, week, plain){
    var look = (week || 0) % SKIES.length, day = look === 2 || look === 5, snow = look === 5;
    var s = sky(week), r = rnd((week || 0) + 3), dots = '';
    for(var i = 0; i < 130; i++) dots += '<circle cx="' + Math.round(r() * 800) + '" cy="' + Math.round(212 + r() * 74) + '" r="' + (1.6 + r() * 1.8).toFixed(1) + '" fill="' + ['#f3efe4', '#e9a73b', '#d98b7e', '#8fb8cc'][Math.floor(r() * 4)] + '" opacity="' + (0.25 + r() * 0.5).toFixed(2) + '"/>';
    function mast(x, flip){
      var lamps = '';
      for(var j = 0; j < 8; j++) lamps += '<circle cx="' + (x - 27 + (j % 4) * 18) + '" cy="' + (60 + Math.floor(j / 4) * 18) + '" r="6.5" fill="#fff8dc"/>';
      return '<path d="M' + (x - 30) + ' 60L' + (x + (flip ? -330 : 170)) + ' 330H' + (x + (flip ? -170 : 330)) + 'L' + (x + 30) + ' 60Z" fill="#fff3c4" opacity=".09"/>' +
        '<path d="M' + (x - 4) + ' 84h8l5 140h-18z" fill="#0a1220"/><rect x="' + (x - 40) + '" y="46" width="80" height="46" rx="6" fill="#0a1220"/>' +
        '<circle cx="' + x + '" cy="69" r="74" fill="#fff3c4" opacity=".13"/>' + lamps;
    }
    return '<defs>' + grad(id + 's', s[0], s[1]) + grad(id + 't', snow ? '#eef3f5' : day ? '#4fa05f' : '#2f7a4d', snow ? '#b9c8d0' : day ? '#2b6e40' : '#17462e') + '</defs><rect width="800" height="450" fill="url(#' + id + 's)"/>' +
      '<path d="M0 210Q400 158 800 210V310H0Z" fill="#0c1626" opacity=".82"/><path d="M0 210Q400 158 800 210" fill="none" stroke="#f3efe4" stroke-opacity=".3" stroke-width="3"/>' + dots +
      (plain ? '' : day ? (snow ? '' : '<circle cx="650" cy="84" r="40" fill="#fff3b8"/><circle cx="650" cy="84" r="62" fill="#fff3b8" opacity=".3"/>') + '<g fill="#fff" opacity=".75"><ellipse cx="170" cy="92" rx="70" ry="17"/><ellipse cx="205" cy="76" rx="42" ry="19"/><ellipse cx="450" cy="58" rx="54" ry="13"/></g>' : mast(110) + mast(690, true)) + '<path d="M0 292H800V450H0Z" fill="url(#' + id + 't)"/><path d="M0 292H800" stroke="#f3efe4" stroke-width="5" opacity=".8"/>' +
      '<g stroke="' + (snow ? '#7f98a5' : '#f3efe4') + '" stroke-opacity=".5" stroke-width="4"><path d="M400 292V450M280 292L190 450M520 292L610 450M160 292L-30 450M640 292L830 450"/></g>' + (snow ? flakes(week) : '');
  }
  function flakes(seed){
    var r = rnd((seed || 0) + 20), out = '';
    for(var i = 0; i < 70; i++) out += '<circle cx="' + Math.round(r() * 800) + '" cy="' + Math.round(r() * 440) + '" r="' + (2 + r() * 4).toFixed(1) + '"/>';
    return '<g fill="#fff" opacity=".9">' + out + '</g>';
  }
  function ball(x, y, w, rot){
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + w / 200 + ')"><path d="M-100 0C-62 -62 62 -62 100 0C62 62 -62 62 -100 0Z" fill="#a4552b"/>' +
      '<path d="M-100 0C-62 62 62 62 100 0C60 30 -60 30 -100 0Z" fill="#6f3417"/><path d="M-70 -30Q-58 0 -70 30M70 -30Q58 0 70 30" fill="none" stroke="#fff6e6" stroke-width="9"/>' +
      '<path d="M-34 -14H34M-24 -24V-4M-8 -24V-4M8 -24V-4M24 -24V-4" stroke="#fff6e6" stroke-width="6" stroke-linecap="round"/></g>';
  }
  /* Motiv des Team-Logos, Mitte bei x/y. flip: im gespiegelten Bild zurückdrehen, damit «06» lesbar bleibt. */
  function emblem(name, x, y, scale, flip){
    var m = (global.PlaybookMotive || {})[name];
    return m ? '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip && name === 'TM06' ? -scale : scale) + ' ' + scale + ') translate(-100 -106)">' + m + '</g>' : '';
  }
  function helmet(x, y, scale, name, flip, mirrored){
    var c = col(name), id = 'h' + (++uid);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -scale : scale) + ' ' + scale + ') translate(-110 -90)"><defs><clipPath id="' + id + '"><path d="M18 118C6 52 58 8 114 10C166 12 198 48 198 92V104L146 108C136 110 134 120 138 132L144 150C122 168 72 170 48 154C30 144 20 134 18 118Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect width="220" height="180" fill="' + c[0] + '"/><path d="M0 120C60 140 150 128 210 84V180H0Z" fill="' + c[1] + '" opacity=".75"/>' + emblem(name, 108, 72, .54, flip || mirrored) + '<path d="M30 74C38 50 54 34 74 26" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/></g>' +
      '<circle cx="104" cy="137" r="9" fill="#14181f"/><circle cx="104" cy="137" r="4" fill="' + c[2] + '"/>' +
      '<g fill="none" stroke="#e9ecef" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M142 114L216 108C228 122 226 152 212 172L148 160"/><path d="M144 138L223 138"/><path d="M190 111L188 167"/></g></g>';
  }
  function shirt(x, y, scale, name, num){
    var c = col(name);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ') translate(-100 -100)"><path d="M62 14L22 34L-4 86L36 104L46 88V196H154V88L164 104L204 86L178 34L138 14C126 34 74 34 62 14Z" fill="' + c[0] + '"/>' +
      '<path d="M100 30C116 30 130 26 138 14L178 34L204 86L164 104L154 88V196H112Z" fill="' + c[1] + '" opacity=".45"/><path d="M62 14C74 40 126 40 138 14" fill="none" stroke="' + c[2] + '" stroke-width="9"/>' +
      '<path d="M4 72L42 90M196 72L158 90" stroke="' + c[2] + '" stroke-width="9"/>' + (num === '?' && TEAMS[name] ? emblem(name, 100, 122, .54) : '<text x="100" y="150" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="82" fill="' + c[2] + '">' + num + '</text>') + '</g>';
  }

  /* Spielfigur aus Gelenkpunkten: Kopf, Schultern, Hüfte, dann je Arm Ellbogen/Hand und je Bein Knie/Fuss.
     Zuerst steht die hintere Seite, damit sie hinter dem Körper liegt. */
  var POSES = {
    lauf: { head: [128, 46], sh: [104, 98], hip: [82, 186], arms: [[[72, 128], [38, 104]], [[138, 142], [166, 118]]], legs: [[[48, 236], [-10, 246]], [[138, 224], [128, 296]]], ball: [152, 130, 66, -40] },
    wurf: { head: [106, 40], sh: [94, 94], hip: [92, 188], arms: [[[144, 92], [186, 72]], [[52, 74], [40, 22]]], legs: [[[62, 240], [30, 302]], [[126, 238], [146, 302]]], ball: [34, 8, 66, -35] },
    sprung: { head: [112, 56], sh: [100, 106], hip: [76, 190], arms: [[[134, 62], [166, 6]], [[142, 78], [182, 20]]], legs: [[[30, 214], [-22, 252]], [[108, 240], [66, 288]]], ball: [190, -6, 68, -28] },
    jubel: { head: [100, 42], sh: [100, 96], hip: [100, 188], arms: [[[56, 58], [50, 0]], [[144, 58], [150, 0]]], legs: [[[78, 242], [66, 304]], [[122, 242], [134, 304]]], ball: [156, -14, 64, 20] },
    hocke: { head: [150, 118], sh: [116, 142], hip: [54, 176], arms: [[[128, 200], [140, 250]], [[104, 206], [126, 262]]], legs: [[[96, 226], [58, 284]], [[70, 236], [18, 282]]] }
  };
  function player(x, y, scale, name, pose, num, flip, noBall){
    var c = col(name), p = POSES[pose], light = name === 'Hopp Schwiiz' || name === 'Zurich City Ravens' ? '#e9e6dc' : c[2];
    function limb(pts, w, color){ return '<path d="M' + pts.map(function(q){ return q[0] + ' ' + q[1]; }).join('L') + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    function arm(a, back){ return limb([p.sh, a[0]], 32, back ? c[1] : c[0]) + limb([a[0], a[1]], 22, back ? '#23272e' : '#343a43') + '<circle cx="' + a[1][0] + '" cy="' + a[1][1] + '" r="14" fill="' + light + '"/>'; }
    function leg(l, back){
      var k = l[0], f = l[1], m = [k[0] + (f[0] - k[0]) * .3, k[1] + (f[1] - k[1]) * .3];
      return limb([p.hip, k, m], 36, back ? '#b9b4a4' : '#ece7d8') + limb([m, f], 23, back ? c[1] : c[0]) + limb([f, [f[0] + 20, f[1] + (Math.abs(f[1] - k[1]) < 45 ? 14 : 2)]], 19, '#14181f');
    }
    var theBall = p.ball && !noBall ? ball(p.ball[0], p.ball[1], p.ball[2], p.ball[3]) : '';
    var s = p.sh, h = p.hip, dx = s[0] - h[0];
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -scale : scale) + ' ' + scale + ') translate(-90 -160)">' + arm(p.arms[0], true) + leg(p.legs[0], true) + leg(p.legs[1]) +
      '<path d="M' + (s[0] - 40) + ' ' + (s[1] - 6) + 'Q' + s[0] + ' ' + (s[1] - 34) + ' ' + (s[0] + 40) + ' ' + (s[1] - 6) + 'L' + (h[0] + 29) + ' ' + h[1] + 'Q' + h[0] + ' ' + (h[1] + 16) + ' ' + (h[0] - 29) + ' ' + h[1] + 'Z" fill="' + c[0] + '"/>' +
      '<path d="M' + (s[0] - 40) + ' ' + (s[1] - 6) + 'L' + (s[0] - 14) + ' ' + (s[1] + 14) + 'L' + (h[0] - 8) + ' ' + (h[1] + 10) + 'Q' + (h[0] - 22) + ' ' + (h[1] + 8) + ' ' + (h[0] - 29) + ' ' + h[1] + 'Z" fill="' + c[1] + '" opacity=".6"/>' +
      limb([[h[0] - 26, h[1] + 3], [h[0] + 26, h[1] + 3]], 9, '#14181f') +
      (pose === 'hocke' ? '' : '<text transform="translate(' + (s[0] - dx * .42 + 3) + ' ' + (s[1] + 62) + ')' + (flip ? ' scale(-1 1)' : '') + '" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="46" fill="' + c[2] + '">' + num + '</text>') +
      (pose === 'lauf' ? '' : theBall) + arm(p.arms[1]) + (pose === 'lauf' ? theBall : '') + helmet(p.head[0] + 3, p.head[1], .46, name, false, flip) + '</g>';
  }
  function shade(x, y, rx){ return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + Math.max(8, rx / 9) + '" opacity=".28"/>'; }
  /* Farbfläche mit Strahlen in der Teamfarbe: Plakat statt Stadion */
  function burst(id, name, cx, cy){
    var c = col(name), out = '';
    for(var i = 0; i < 16; i++){ var a = i * Math.PI / 8, b = a + Math.PI / 16; out += 'M' + cx + ' ' + cy + 'L' + Math.round(cx + Math.cos(a) * 1000) + ' ' + Math.round(cy + Math.sin(a) * 1000) + 'L' + Math.round(cx + Math.cos(b) * 1000) + ' ' + Math.round(cy + Math.sin(b) * 1000) + 'Z'; }
    return '<rect width="800" height="450" fill="' + c[1] + '"/><path d="' + out + '" fill="' + c[0] + '" opacity=".38"/>';
  }
  function num(o, base){ return ((o.seed * 7 + base * 13) % 88) + 10; }
  function txt(x, y, size, fill, t, extra){ return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="' + size + '" fill="' + fill + '"' + (extra || '') + '>' + t + '</text>'; }

  var SCENES = {
    /* Zwei Helme gegeneinander: jedes Spiel */
    duell: function(o, id){
      var a = col(o.a), b = col(o.b);
      return '<defs>' + grad(id + 'a', a[1], a[0], 1) + grad(id + 'b', b[0], b[1], 1) + '</defs><rect width="800" height="450" fill="url(#' + id + 'a)"/><path d="M450 0H800V450H350Z" fill="url(#' + id + 'b)"/>' +
        '<path d="M438 0H462L362 450H338Z" fill="#fff" opacity=".92"/><g stroke="#fff" stroke-opacity=".13" stroke-width="22"><path d="M-40 160L120 -40M-40 360L280 -40M560 490L840 140M720 490L840 340"/></g>' +
        '<ellipse cx="225" cy="352" rx="130" ry="14" opacity=".28"/><ellipse cx="575" cy="352" rx="130" ry="14" opacity=".28"/>' + helmet(222, 224, 1.42, o.a) + helmet(578, 224, 1.42, o.b, true);
    },
    /* Läufer mit Verfolger */
    lauf: function(o, id){
      return stadium(id, o.look) + shade(300, 416, 95) + shade(560, 416, 105) + '<g stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"><path d="M388 190H440M372 240H432M392 290H446"/></g>' +
        player(270, 262, .96, o.lose, 'lauf', num(o, 1), false, true) + player(560, 252, 1.12, o.win, 'lauf', num(o, 2));
    },
    /* Plakat: Werfer vor Strahlen in Teamfarbe */
    wurf: function(o, id){ return burst(id, o.win, 400, 230) + shade(400, 430, 130) + '<path d="M480 96C560 20 660 10 790 60" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="4 20" stroke-linecap="round" opacity=".8"/>' + player(400, 240, 1.3, o.win, 'wurf', num(o, 3)); },
    /* Hechtfang über dem Gegner */
    fang: function(o, id){ return stadium(id, o.look) + shade(300, 418, 90) + shade(480, 422, 100) + player(296, 288, .92, o.lose, 'jubel', num(o, 4), false, true) + player(470, 236, 1.08, o.win, 'sprung', num(o, 5)); },
    /* Siegerpose im Konfetti */
    jubel: function(o, id){
      var r = rnd(o.seed + 5), c = col(o.win), conf = '';
      for(var i = 0; i < 60; i++) conf += '<rect x="' + Math.round(r() * 800) + '" y="' + Math.round(r() * 330) + '" width="10" height="16" rx="2" fill="' + [c[2], '#ffe08a', '#fff'][i % 3] + '" opacity=".9"/>';
      return burst(id, o.win, 400, 430) + conf + shade(400, 432, 120) + player(400, 256, 1.26, o.win, 'jubel', num(o, 6));
    },
    /* Linie gegen Linie vor dem Snap */
    linie: function(o, id){ return stadium(id, o.look) + shade(240, 412, 120) + shade(560, 412, 120) + player(238, 282, 1.12, o.a, 'hocke', num(o, 7)) + player(562, 282, 1.12, o.b, 'hocke', num(o, 8), true) + ball(400, 396, 74, 0); },
    /* Zusammenprall */
    crash: function(o, id){
      var pts = '';
      for(var i = 0; i < 24; i++){ var a = i * Math.PI / 12, d = i % 2 ? 105 : 205; pts += Math.round(400 + Math.cos(a) * d) + ',' + Math.round(214 + Math.sin(a) * d) + ' '; }
      return '<rect width="800" height="450" fill="#1b2433"/><path d="M0 0H400V450H0Z" fill="' + col(o.a)[1] + '"/><path d="M400 0H800V450H400Z" fill="' + col(o.b)[1] + '"/><polygon points="' + pts + '" fill="#ffe08a"/><polygon points="' + pts + '" fill="#fff" transform="translate(400 214) scale(.62) translate(-400 -214)"/>' +
        '<g transform="rotate(12 210 230)">' + helmet(232, 236, 1.55, o.a) + '</g><g transform="rotate(-12 590 230)">' + helmet(568, 236, 1.55, o.b, true) + '</g><g stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"><path d="M20 160H76M8 230H62M24 300H80M780 160H724M792 230H738M776 300H720"/></g>';
    },
    /* Resultattafel mit beiden Teams */
    resultat: function(o, id){
      function side(x, name, pts, won){ var c = col(name); return '<rect x="' + x + '" y="84" width="238" height="186" rx="8" fill="' + c[0] + '"/><path d="M' + x + ' 196h238v66a8 8 0 0 1-8 8h-222a8 8 0 0 1-8-8z" fill="' + c[1] + '" opacity=".6"/>' + txt(x + 119, 184, 88, '#fff', pts, ' stroke="#14181f" stroke-opacity=".35" stroke-width="3" paint-order="stroke"') + emblem(name, x + 119, 234, .36) + (won ? '<rect x="' + (x - 4) + '" y="80" width="246" height="194" rx="11" fill="none" stroke="#ffe08a" stroke-width="8"/>' : ''); }
      return stadium(id, o.look) + '<path d="M210 290V420M590 290V420" stroke="#0a1220" stroke-width="22"/><rect x="118" y="58" width="564" height="238" rx="16" fill="#0a1220"/>' + side(146, o.a, o.as, o.a === o.win) + side(416, o.b, o.bs, o.b === o.win);
    },
    /* Fankurve mit Fahnen und Schaumstoffhand */
    fans: function(o, id){
      var r = rnd(o.seed + 2), c = col(o.win), d = col(o.lose), out = '';
      for(var row = 0; row < 4; row++) for(var i = -1; i < 11; i++){
        var x = i * 80 + (row % 2) * 40 + r() * 14, y = 205 + row * 66 + r() * 12, k = r() < .16 ? d : c, f = ['#f0c9a4', '#b97a4f', '#8a5536', '#e3ad80'][Math.floor(r() * 4)], up = r() < .45;
        out += (up ? '<path d="M' + (x - 30) + ' ' + (y + 60) + 'L' + (x - 40) + ' ' + (y - 22) + 'M' + (x + 30) + ' ' + (y + 60) + 'L' + (x + 40) + ' ' + (y - 22) + '" stroke="' + f + '" stroke-width="13" stroke-linecap="round"/>' : '') +
          '<path d="M' + (x - 38) + ' ' + (y + 130) + 'V' + (y + 58) + 'Q' + x + ' ' + (y + 14) + ' ' + (x + 38) + ' ' + (y + 58) + 'V' + (y + 130) + 'Z" fill="' + (row % 2 ? k[0] : k[1]) + '"/><circle cx="' + x + '" cy="' + y + '" r="24" fill="' + f + '"/><path d="M' + (x - 25) + ' ' + (y - 4) + 'a25 25 0 0 1 50 0z" fill="' + k[0] + '"/><path d="M' + (x - 9) + ' ' + (y + 9) + 'q9 11 18 0z" fill="#fff"/>';
      }
      return '<defs>' + grad(id + 's', sky(o.look)[0], sky(o.look)[1]) + '</defs><rect width="800" height="450" fill="url(#' + id + 's)"/>' +
        '<g stroke="#3a2c20" stroke-width="9" stroke-linecap="round"><path d="M150 330L112 34M640 330L668 26"/></g><path d="M112 34C170 4 210 74 282 40L296 132C226 166 186 96 126 128Z" fill="' + c[0] + '"/>' + emblem(o.win, 202, 86, .4) + '<path d="M668 26C610 -4 570 66 502 32L492 122C560 156 600 86 660 118Z" fill="' + c[0] + '"/>' + emblem(o.win, 582, 78, .4) + out +
        '<path d="M372 300V196C372 186 380 184 384 192V120C384 98 414 98 414 120V190H452C470 190 470 204 466 216L450 300Z" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="6" stroke-linejoin="round"/>' + txt(416, 272, 44, c[1], '1');
    },
    /* Messkette: es geht um Zentimeter */
    kette: function(o, id){
      return '<defs>' + grad(id + 'g', '#3f8f56', '#1c5535') + '</defs><rect width="800" height="450" fill="url(#' + id + 'g)"/><g stroke="#fff" stroke-width="10" opacity=".85"><path d="M560 0V450"/></g><g stroke="#fff" stroke-width="6" opacity=".45"><path d="M60 60V96M160 60V96M260 60V96M360 60V96M460 60V96M660 60V96M740 60V96M60 372V408M160 372V408M260 372V408M360 372V408M460 372V408M660 372V408"/></g>' +
        shade(432, 306, 118) + ball(430, 236, 236, 0) + '<path d="M60 318H590" stroke="#d8dde2" stroke-width="9" stroke-dasharray="20 9" stroke-linecap="round"/><g><rect x="578" y="40" width="22" height="316" rx="8" fill="#f27a22"/><rect x="578" y="120" width="22" height="34" fill="#fff"/><rect x="578" y="210" width="22" height="34" fill="#fff"/><circle cx="589" cy="40" r="42" fill="#f27a22" stroke="#fff" stroke-width="7"/></g>' + txt(589, 58, 46, '#fff', '1');
    },
    /* Dampfwalze: klare Siege */
    walze: function(o, id){
      var c = col(o.win);
      return stadium(id, 2) + shade(330, 416, 240) + '<path d="M480 402H760" stroke="' + col(o.lose)[1] + '" stroke-width="5" opacity=".5"/><g transform="translate(655 392) scale(1 .3) translate(-655 -392)">' + helmet(655, 380, 1.15, o.lose) + '</g>' +
        '<rect x="150" y="112" width="22" height="112" fill="#2a2f37"/><path d="M160 92q-22 -26 -50 -14q-34 -26 -58 6q32 20 56 10q24 18 52 -2z" fill="#eef1f4" opacity=".9"/><path d="M120 214H392V318H120Z" fill="' + c[0] + '"/><path d="M120 274H392V318H120Z" fill="' + c[1] + '"/><path d="M262 78H410L396 98H276V214H262Z" fill="' + c[1] + '"/><rect x="276" y="98" width="106" height="116" fill="#bfe3f2"/>' + helmet(326, 160, .42, o.win) +
        '<path d="M392 250L486 326" stroke="#2a2f37" stroke-width="20" stroke-linecap="round"/><circle cx="184" cy="342" r="74" fill="#20252c"/><circle cx="184" cy="342" r="42" fill="' + c[2] + '"/><circle cx="184" cy="342" r="14" fill="#20252c"/><circle cx="484" cy="326" r="92" fill="#8f979f"/><path d="M484 234a92 92 0 0 1 0 184a118 118 0 0 0 0 -184z" fill="#5f676f"/><circle cx="484" cy="326" r="26" fill="#2a2f37"/><rect x="176" y="232" width="70" height="26" rx="4" fill="' + c[2] + '" opacity=".9"/>';
    },
    /* Garderobe nach dem Spiel */
    kabine: function(o, id){
      function locker(x){ return '<rect x="' + x + '" y="24" width="188" height="330" rx="4" fill="#6b4a2f"/><rect x="' + (x + 10) + '" y="34" width="168" height="310" fill="#3a2616"/><rect x="' + (x + 10) + '" y="74" width="168" height="8" fill="#6b4a2f"/>'; }
      return '<rect width="800" height="450" fill="' + col(o.win)[1] + '"/><path d="M0 366H800V450H0Z" fill="#2b2f36"/>' + locker(12) + locker(208) + locker(404) + locker(600) + '<path d="M282 92H322M478 92H518" stroke="#c9ced4" stroke-width="7"/>' + shirt(302, 196, .84, o.win, num(o, 9)) + shirt(498, 196, .84, o.win, num(o, 2)) + shirt(106, 196, .84, o.win, num(o, 5)) +
        '<rect x="70" y="366" width="660" height="24" rx="5" fill="#c98f52"/><path d="M130 390V440M670 390V440" stroke="#7e5227" stroke-width="18"/>' + helmet(620, 308, .72, o.win) + ball(420, 350, 78, 0);
    },
    /* Sofa, Fernseher, Popcorn: so schaut die Liga zu */
    sofa: function(o, id){
      var c = col(o.win), d = col(o.lose);
      return '<rect width="800" height="450" fill="' + ['#25405a', '#4d3a63', '#2f5b52', '#6a4334'][o.seed % 4] + '"/><path d="M0 330H800V450H0Z" fill="#1b2028" opacity=".6"/><path d="M190 290L60 450H740L610 290Z" fill="#fff6c9" opacity=".12"/><rect x="180" y="26" width="440" height="266" rx="14" fill="#10141a"/><svg x="194" y="40" width="412" height="238" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">' + stadium(id, 0, true) + player(250, 262, 1, o.win, 'lauf', num(o, 1)) + player(560, 270, 1, o.lose, 'hocke', num(o, 4), true) + '</svg>' +
        '<path d="M110 450V376C110 344 160 344 160 376V350C160 330 172 326 190 326H610C628 326 640 330 640 350V376C640 344 690 344 690 376V450Z" fill="' + c[0] + '"/><path d="M400 330V450M160 400H640" stroke="' + c[1] + '" stroke-width="7"/><circle cx="300" cy="318" r="38" fill="#5a3a22"/><path d="M262 318a38 38 0 0 1 76 0z" fill="' + c[1] + '"/><circle cx="506" cy="322" r="36" fill="#d9a441"/><path d="M470 322a36 36 0 0 1 72 0z" fill="' + d[0] + '"/>' +
        '<path d="M376 372H452L442 446H386Z" fill="#fff"/><path d="M390 372l4 74M414 372v74M438 372l-4 74" stroke="#d2452f" stroke-width="10"/><g fill="#fff0bd"><circle cx="386" cy="364" r="14"/><circle cx="408" cy="354" r="16"/><circle cx="430" cy="358" r="15"/><circle cx="446" cy="368" r="11"/></g>';
    },
    /* Waage: wer hat beim Trade gewonnen? Bewusst im Gleichgewicht, das Bild soll nichts Falsches behaupten. */
    waage: function(o, id){
      return burst(id, '', 400, 60) + shade(400, 424, 130) + '<path d="M388 90H412V404H388Z" fill="#d9a83c"/><path d="M310 424Q400 372 490 424Z" fill="#b27e1e"/><g stroke="#f3cf72" stroke-width="16" stroke-linecap="round"><path d="M190 116L610 116"/></g><circle cx="400" cy="116" r="22" fill="#f3cf72"/>' +
        '<g stroke="#f7e6b5" stroke-width="5"><path d="M190 116L110 290M190 116L270 290M610 116L530 290M610 116L690 290"/></g>' + shirt(190, 220, .74, o.a, '?') + shirt(610, 220, .74, o.b, '?') + '<path d="M92 286H288Q270 334 190 334T92 286ZM512 286H708Q690 334 610 334T512 286Z" fill="#f3cf72"/>';
    },
    /* Umzugskartons: Spieler ziehen weiter */
    karton: function(o, id){
      var a = col(o.a), b = o.b ? col(o.b) : NEUTRAL;
      function box(x, y, w, h, c){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#d3a066"/><path d="M' + (x + w * .72) + ' ' + y + 'H' + (x + w) + 'V' + (y + h) + 'H' + (x + w * .72) + 'Z" fill="#a87640"/><rect x="' + (x + w * .3) + '" y="' + y + '" width="' + w * .14 + '" height="' + h + '" fill="' + c[0] + '"/>'; }
      return '<rect width="800" height="450" fill="' + a[1] + '"/><path d="M0 340H800V450H0Z" fill="#000" opacity=".28"/><path d="M560 60H740V372H560Z" fill="' + b[0] + '"/><path d="M576 76H724V372H576Z" fill="#fff3c9"/><path d="M576 372L470 450H790L724 372Z" fill="#fff3c9" opacity=".35"/>' + shade(270, 416, 230) + shirt(196, 134, .82, o.a, num(o, 3)) + helmet(394, 178, .72, o.a) +
        box(90, 196, 210, 214, a) + box(312, 238, 176, 172, b) + '<path d="M90 196L52 160H262L300 196Z" fill="#e6ba84"/><path d="M312 238L288 210H464L488 238Z" fill="#e6ba84"/>' + ball(612, 372, 92, -14);
    },
    /* Einkaufswagen auf dem Waiver-Markt */
    wagen: function(o, id){
      var a = col(o.a);
      return '<rect width="800" height="450" fill="#1d5148"/><g fill="#163d36"><rect x="0" y="30" width="800" height="104"/><rect x="0" y="160" width="800" height="104"/></g><g fill="#e9c98f"><rect x="0" y="128" width="800" height="12"/><rect x="0" y="258" width="800" height="12"/></g>' +
        [60, 210, 600, 740].map(function(x, i){ return helmet(x, 90, .46, Object.keys(TEAMS)[(o.seed + i * 3) % 10]); }).join('') + [70, 710].map(function(x, i){ return shirt(x, 206, .44, Object.keys(TEAMS)[(o.seed + i * 4 + 1) % 10], '?'); }).join('') + '<path d="M0 340H800V450H0Z" fill="#0e2a25"/>' + shade(410, 428, 200) +
        ball(420, 122, 116, -40) + helmet(330, 156, .86, o.a) + shirt(510, 172, .78, o.b, '?') + '<path d="M196 104H240L292 332H560" fill="none" stroke="#e8ecef" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M258 178H606L566 304H286Z" fill="' + a[0] + '" opacity=".9"/><path d="M258 178H606L566 304H286ZM264 210H596M273 242H586M280 274H576M330 178L340 304M400 178V304M470 178L464 304M540 178L520 304" fill="none" stroke="#e8ecef" stroke-width="6"/><circle cx="320" cy="388" r="24" fill="#14181f"/><circle cx="540" cy="388" r="24" fill="#14181f"/><circle cx="320" cy="388" r="9" fill="#e8ecef"/><circle cx="540" cy="388" r="9" fill="#e8ecef"/><path d="M320 364V332M540 364V332" stroke="#e8ecef" stroke-width="10"/>';
    },
    /* Vertrag mit Stift */
    vertrag: function(o, id){
      var a = col(o.a), b = o.b ? col(o.b) : NEUTRAL;
      return '<rect width="800" height="450" fill="#6d4526"/><g stroke="#5a371c" stroke-width="5"><path d="M0 90H800M0 205H800M0 320H800"/></g><g transform="rotate(-5 380 230)"><rect x="206" y="42" width="380" height="430" fill="#000" opacity=".25"/><rect x="194" y="30" width="380" height="430" fill="#fbf7ea"/>' + txt(384, 98, 48, '#1d1b16', 'TRADE') + '<rect x="230" y="118" width="308" height="6" fill="#1d1b16"/>' +
        shirt(292, 196, .56, o.a, '?') + shirt(476, 196, .56, o.b, '?') + '<path d="M362 184H404M394 172l14 12l-14 12M406 214H364M374 202l-14 12l14 12" fill="none" stroke="#b8402f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g fill="#c9c2ae"><rect x="230" y="272" width="308" height="9"/><rect x="230" y="296" width="270" height="9"/><rect x="230" y="320" width="294" height="9"/></g><path d="M238 392c20 -40 34 -34 26 -6s22 14 34 -10s18 22 34 6s26 -8 40 4" fill="none" stroke="' + a[1] + '" stroke-width="7" stroke-linecap="round"/><path d="M230 410H380" stroke="#1d1b16" stroke-width="3"/></g>' +
        '<g transform="translate(408 366) rotate(-38)"><path d="M0 0L34 -13H262Q276 -13 276 0T262 13H34Z" fill="' + b[1] + '"/><path d="M0 0L34 -13V13Z" fill="#e9c15a"/><rect x="190" y="-13" width="16" height="26" fill="#e9c15a"/></g>' + ball(686, 108, 128, 28);
    },
    /* Kristallkugel: Vorschau */
    kugel: function(o, id){
      var r = rnd(o.seed + 9), st = '';
      for(var i = 0; i < 40; i++) st += '<circle cx="' + Math.round(r() * 800) + '" cy="' + Math.round(r() * 330) + '" r="' + (1 + r() * 3).toFixed(1) + '"/>';
      return '<defs>' + grad(id + 's', '#1c1140', '#6b3b86') + '<radialGradient id="' + id + 'k" cx=".38" cy=".3"><stop offset="0" stop-color="#f3e9ff"/><stop offset=".55" stop-color="#9fc4ee"/><stop offset="1" stop-color="#4a5db5"/></radialGradient></defs><rect width="800" height="450" fill="url(#' + id + 's)"/><g fill="#ffe9b0" opacity=".85">' + st + '</g><path d="M0 390Q400 330 800 390V450H0Z" fill="#8e2f4f"/><circle cx="400" cy="206" r="190" fill="#cfe0ff" opacity=".12"/>' +
        '<path d="M290 398L322 338H478L510 398Z" fill="#c98a1c"/><path d="M322 338H478L486 354H314Z" fill="#f3cf72"/><circle cx="400" cy="206" r="150" fill="url(#' + id + 'k)"/>' + helmet(338, 214, .62, o.a) + helmet(462, 214, .62, o.b, true) + '<path d="M290 150Q318 92 372 82" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".85"/>' + txt(400, 312, 48, '#1c1140', '?');
    },
    /* Kalenderblatt: Vorschau */
    kalender: function(o, id){
      return '<rect width="800" height="450" fill="' + col(o.b)[1] + '"/><path d="M0 0H470L330 450H0Z" fill="' + col(o.a)[1] + '"/><g transform="rotate(-4 400 230)"><rect x="262" y="62" width="300" height="342" rx="14" fill="#000" opacity=".25"/><rect x="250" y="48" width="300" height="342" rx="14" fill="#fffdf5"/><path d="M250 128V62a14 14 0 0 1 14 -14H536a14 14 0 0 1 14 14V128Z" fill="#b8402f"/>' + txt(400, 110, 44, '#fff', 'WOCHE') + txt(400, 334, 196, '#1d1b16', o.week) + '<path d="M310 26V74M490 26V74" stroke="#2a2f37" stroke-width="15" stroke-linecap="round"/><path d="M550 330V376a14 14 0 0 1 -14 14H480Z" fill="#dcd5c0"/></g>' + helmet(136, 300, .94, o.a) + helmet(664, 300, .94, o.b, true);
    },
    /* Münzwurf: Vorschau */
    muenze: function(o, id){
      return stadium(id, o.look) + '<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".65"><path d="M334 380Q316 330 330 290M466 380Q484 330 470 290"/></g><ellipse cx="412" cy="166" rx="128" ry="134" fill="#9a6a12"/><ellipse cx="398" cy="162" rx="128" ry="134" fill="#f5c342"/><ellipse cx="398" cy="162" rx="104" ry="110" fill="none" stroke="#b9831c" stroke-width="7"/>' + helmet(398, 166, .82, o.a) + shade(400, 424, 80) + player(130, 300, .86, o.a, 'jubel', num(o, 1), false, true) + player(670, 300, .86, o.b, 'jubel', num(o, 2), true, true);
    },
    /* Frisch gedruckte Zeitung: Spieltag */
    zeitung: function(o, id){
      return '<rect width="800" height="450" fill="' + col(o.a)[1] + '"/><g transform="rotate(5 420 240)"><rect x="190" y="52" width="440" height="460" fill="#d8ccad"/></g><g transform="rotate(-4 400 240)"><rect x="180" y="34" width="440" height="470" fill="#f7f1e1"/>' + txt(400, 96, 56, '#1d1b16', 'PLAYBOOK') + '<path d="M204 112H596M204 120H596" stroke="#1d1b16" stroke-width="3"/><svg x="204" y="134" width="250" height="150" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">' + burst(id, o.a, 400, 230) + player(400, 236, 1.3, o.a, 'jubel', num(o, 1)) + '</svg>' +
        '<g fill="#1d1b16"><rect x="470" y="136" width="126" height="20"/><rect x="470" y="164" width="100" height="20"/></g><g fill="#b3a88c"><rect x="470" y="200" width="126" height="7"/><rect x="470" y="216" width="126" height="7"/><rect x="470" y="232" width="126" height="7"/><rect x="470" y="248" width="110" height="7"/><rect x="470" y="264" width="126" height="7"/></g>' + txt(400, 346, 46, '#b8402f', 'WOCHE ' + o.week) + '<g fill="#b3a88c"><rect x="204" y="368" width="186" height="7"/><rect x="204" y="386" width="186" height="7"/><rect x="204" y="404" width="170" height="7"/><rect x="410" y="368" width="186" height="7"/><rect x="410" y="386" width="186" height="7"/><rect x="410" y="404" width="150" height="7"/></g></g>' +
        '<ellipse cx="700" cy="354" rx="74" ry="70" fill="#fff"/><ellipse cx="700" cy="346" rx="56" ry="52" fill="#4a2a16"/><path d="M768 330q42 4 30 44q-10 24 -40 18" fill="none" stroke="#fff" stroke-width="15"/>';
    },
    /* Pokal im Scheinwerferlicht: Finale */
    pokal: function(o, id){
      var r = rnd(17), conf = '', cols = [col(o.a)[0], col(o.b)[0], '#f3efe4', '#e9a73b'];
      for(var i = 0; i < 70; i++) conf += '<rect x="' + Math.round(r() * 790) + '" y="' + Math.round(r() * 280) + '" width="9" height="15" rx="2" fill="' + cols[i % 4] + '" transform="rotate(' + Math.round(r() * 180) + ' ' + Math.round(r() * 800) + ' 140)" opacity=".85"/>';
      return stadium(id, 4) + '<defs>' + grad(id + 'g', '#ffe49a', '#c98a1c', 1) + '</defs><path d="M330 0H470L590 450H210Z" fill="#fff3c4" opacity=".17"/>' + conf +
        helmet(168, 322, .92, o.a) + helmet(632, 322, .92, o.b, true) +
        '<ellipse cx="400" cy="416" rx="130" ry="15" opacity=".35"/><path d="M322 388H478L492 418H308Z" fill="#1b1410"/><rect x="336" y="356" width="128" height="34" rx="4" fill="#33251a"/><rect x="366" y="364" width="68" height="18" rx="3" fill="#e9c15a"/>' +
        '<path d="M318 126C248 116 252 222 344 232M482 126C552 116 548 222 456 232" fill="none" stroke="#dca536" stroke-width="15"/><path d="M306 92H494C494 196 462 262 420 274V322C420 340 446 340 446 356H354C354 340 380 340 380 322V274C338 262 306 196 306 92Z" fill="url(#' + id + 'g)"/>' +
        '<path d="M430 92H494C494 196 462 262 420 274V322C420 340 446 340 446 356H412C402 300 432 220 430 92Z" fill="#95600f" opacity=".4"/><path d="M334 112C336 170 350 214 370 236" fill="none" stroke="#fffbe6" stroke-width="10" stroke-linecap="round" opacity=".8"/><ellipse cx="400" cy="92" rx="94" ry="13" fill="#7f5410"/>' + ball(400, 176, 84, -18);
    },
    /* Stadion mit Ball: allgemeiner Spieltag */
    stadion: function(o, id){ return stadium(id, o.look) + '<ellipse cx="400" cy="408" rx="120" ry="14" opacity=".35"/><path d="M372 404L388 366H412L428 404Z" fill="#e9a73b"/>' + ball(400, 300, 170, -68); },
    /* Ball fliegt durch die Torstangen: enge Spiele */
    krimi: function(o, id){
      return stadium(id, o.look) + '<g fill="none" stroke="#7a5208" stroke-width="20" stroke-linecap="round" opacity=".5" transform="translate(5 4)"><path d="M400 400V262M258 262H542M258 262V34M542 262V34"/></g>' +
        '<g fill="none" stroke="#f5c342" stroke-width="16" stroke-linecap="round"><path d="M400 400V262M258 262H542M258 262V34M542 262V34"/></g><rect x="382" y="330" width="36" height="84" rx="8" fill="#b8402f"/>' +
        '<path d="M108 408C190 250 290 160 440 134" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="4 20" stroke-linecap="round" opacity=".8"/>' + ball(486, 126, 118, -20);
    },
    /* Einsamer Helm auf der Bank im Regen */
    bank: function(o, id){
      var r = rnd(8), rain = '';
      for(var i = 0; i < 80; i++){ var x = Math.round(r() * 840), y = Math.round(r() * 400); rain += 'M' + x + ' ' + y + 'l-8 30'; }
      return stadium(id, o.look) + '<rect width="800" height="450" fill="#0b1626" opacity=".35"/><ellipse cx="400" cy="420" rx="330" ry="15" opacity=".35"/>' +
        '<path d="M150 330V420M650 330V420M400 330V420" stroke="#39414c" stroke-width="16"/><rect x="100" y="308" width="600" height="28" rx="5" fill="#c98f52"/><rect x="100" y="326" width="600" height="12" rx="4" fill="#7e5227"/>' +
        helmet(330, 226, 1.02, o.a) + '<g transform="translate(560 256)"><path d="M-30 -56H30L24 52H-24Z" fill="#f3efe4"/><path d="M8 -56H30L24 52H4Z" fill="#c9c2ae"/><rect x="-34" y="-68" width="68" height="16" rx="5" fill="#e9a73b"/></g><path d="' + rain + '" stroke="#cfe2f2" stroke-width="3" stroke-linecap="round" opacity=".45"/>';
    },
    /* Leerer Stuhl im Schnee, zwei Helme daneben: Winterserie */
    stuhl: function(o, id){
      var marks = '';
      for(var i = 0; i < 26; i++){ var g = Math.floor(i / 5), n = i % 5, x = 356 + (g % 3) * 32, y = 128 + Math.floor(g / 3) * 34; marks += n < 4 ? 'M' + (x + n * 5) + ' ' + y + 'v20' : 'M' + (x - 4) + ' ' + (y + 17) + 'l23 -14'; }
      return stadium(id, 5, true) + '<ellipse cx="400" cy="412" rx="128" ry="15" fill="#7f98a5" opacity=".5"/>' +
        '<path d="M338 104V404M462 104V404" stroke="#7e5227" stroke-width="16" stroke-linecap="round"/><path d="M318 290V412M482 290V412" stroke="#c98f52" stroke-width="18" stroke-linecap="round"/>' +
        '<rect x="330" y="112" width="140" height="86" rx="8" fill="#c98f52"/><path d="M330 122q0 -14 14 -14h112q14 0 14 14q-20 9 -42 2q-28 10 -56 0q-22 8 -42 -2z" fill="#fff"/><path d="' + marks + '" stroke="#5e3a1c" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
        '<path d="M322 262H478L500 298H300Z" fill="#dda565"/><rect x="300" y="296" width="200" height="14" rx="4" fill="#7e5227"/><path d="M336 262H464L470 273q-34 10 -68 1q-36 9 -72 -1z" fill="#fff"/>' +
        helmet(160, 330, .8, o.a) + '<g transform="translate(800 0) scale(-1 1)">' + helmet(150, 330, .8, o.b, true) + '</g>';
    },
    /* Zwei Trikots tauschen die Seite: Transfers */
    tausch: function(o, id){
      var a = col(o.a), b = o.b ? col(o.b) : NEUTRAL;
      return '<defs>' + grad(id + 'g', '#17362a', '#2c6a4f') + '</defs><rect width="800" height="450" fill="url(#' + id + 'g)"/><g stroke="#f3efe4" stroke-opacity=".12" stroke-width="5"><path d="M80 0V450M240 0V450M400 0V450M560 0V450M720 0V450"/></g>' +
        '<g fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"><path d="M236 84C330 26 470 26 556 74" stroke="' + a[0] + '"/><path d="M518 98L562 78L546 32" stroke="' + a[0] + '"/><path d="M564 366C470 424 330 424 244 376" stroke="' + b[0] + '"/><path d="M282 352L238 372L254 418" stroke="' + b[0] + '"/></g>' +
        '<ellipse cx="210" cy="352" rx="92" ry="11" opacity=".22"/><ellipse cx="590" cy="352" rx="92" ry="11" opacity=".22"/>' + shirt(210, 224, 1.2, o.a, '?') + shirt(590, 224, 1.2, o.b, '?');
    },
    /* Elf Trikots auf dem Feld: Team der Woche. o.list = Team je Spieler */
    elf: function(o, id){
      var lines = '';
      for(var i = 0; i < 9; i++) lines += '<path d="M0 ' + (i * 56 + 2) + 'H800"/>';
      return '<defs>' + grad(id + 'g', '#3f8f56', '#174a2f') + '</defs><rect width="800" height="450" fill="url(#' + id + 'g)"/><g stroke="#f3efe4" stroke-width="3" opacity=".28">' + lines + '</g>' +
        (o.list || []).slice(0, 11).map(function(t, n){
          var r = n < 4 ? 0 : n < 7 ? 1 : 2, x = r === 1 ? 210 + (n - 4) * 190 : 115 + (r ? n - 7 : n) * 190, y = 86 + r * 140;
          return '<ellipse cx="' + x + '" cy="' + (y + 60) + '" rx="46" ry="7" opacity=".3"/>' + shirt(x, y, .58, t, '?');
        }).join('');
    },
    /* Taktiktafel mit Laufweg: Vorschau */
    taktik: function(o, id){
      function cross(x, y){ return 'M' + (x - 17) + ' ' + (y - 17) + 'l34 34M' + (x + 17) + ' ' + (y - 17) + 'l-34 34'; }
      return '<rect width="800" height="450" fill="#7b532f"/><rect x="22" y="22" width="756" height="406" rx="8" fill="#573719"/><rect x="34" y="34" width="732" height="382" rx="5" fill="#214f3d"/><path d="M34 34H766V120C520 200 260 90 34 260Z" fill="#fff" opacity=".045"/>' +
        '<g fill="none" stroke="#f3efe4" stroke-linecap="round" stroke-linejoin="round"><path d="M70 236H730" stroke-width="4" stroke-dasharray="14 14" opacity=".45"/><g stroke-width="8" opacity=".92"><circle cx="250" cy="290" r="19"/><circle cx="330" cy="290" r="19"/><circle cx="410" cy="290" r="19"/><circle cx="490" cy="290" r="19"/><circle cx="370" cy="362" r="19"/><circle cx="640" cy="286" r="19"/></g></g>' +
        '<path d="' + cross(250, 184) + cross(330, 184) + cross(410, 184) + cross(490, 184) + cross(300, 100) + cross(560, 96) + '" fill="none" stroke="#e98b7c" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M640 258C642 178 666 128 590 142C520 156 440 130 408 84M404 116L406 80L442 84" fill="none" stroke="#f5c342" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><text x="136" y="152" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="88" fill="#f3efe4" opacity=".92">W' + o.week + '</text><rect x="590" y="398" width="96" height="16" rx="4" fill="#f3efe4"/>';
    },
    /* Anzeigetafel: Rekorde und Punktefestivals */
    tafel: function(o, id){
      var bulbs = '';
      for(var i = 0; i < 21; i++) bulbs += '<circle cx="' + (150 + i * 25) + '" cy="60" r="5" fill="#ffd36a"/><circle cx="' + (150 + i * 25) + '" cy="272" r="5" fill="#ffd36a"/>';
      return stadium(id, o.look) + '<path d="M220 280V400M580 280V400" stroke="#0a1220" stroke-width="20"/><rect x="126" y="42" width="548" height="248" rx="14" fill="#0a1220"/><rect x="150" y="78" width="500" height="176" rx="6" fill="#15233a"/>' + bulbs +
        '<text x="400" y="122" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="28" letter-spacing="6" fill="#f3efe4">WOCHE ' + o.week + '</text><text x="400" y="234" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="104" fill="#f5c342">' + String(o.score || '') + '</text>';
    }
  };

  function svg(scene, o, alt){
    var id = 'nb' + (++uid);
    o.win = o.win || o.a; o.lose = o.lose || (o.win === o.a ? o.b : o.a);
    o.seed = o.seed || 0; if(o.look == null) o.look = o.week || 0;
    return '<svg class="nb" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" ' + (alt ? 'role="img" aria-label="' + alt + '"' : 'aria-hidden="true"') + '>' + (SCENES[scene] || SCENES.stadion)(o, id) + '</svg>';
  }
  global.PlaybookBilder = { svg: svg, color: col, scenes: Object.keys(SCENES) };
})(window);
