/* Fantasy Playbook – gezeichnete Bilder für die News-Seite. Alles selbst gezeichnet (SVG), keine Fotos,
   keine Logos. PlaybookBilder.svg(motiv, { a, b, week }) liefert ein Bild im Format 16:9.
   a und b sind Teamnamen; sie bestimmen die Farben. Kommen die Team-Wappen (Vorschlag 24), gehören sie
   auf Helme und Trikots, siehe emblem(). */
(function(global){
  /* Vorläufige Teamfarben: [Hauptfarbe, dunkel, Akzent]. Mit den Wappen abgleichen. */
  var TEAMS = {
    'Saints of Anarchy': ['#d9b665', '#7d6128', '#1b1b1f'],
    'Zurich City Ravens': ['#3f6fc4', '#1f3b78', '#f4f6fb'],
    'Run CMC': ['#d2452f', '#7f2116', '#f3c96b'],
    'Tackleberry Finn': ['#e8bd4a', '#96701c', '#b3202c'],
    'Sherlock Mahomes': ['#9a6b45', '#57371f', '#f1dfc0'],
    'Hopp Schwiiz': ['#e23b3b', '#8f1c20', '#ffffff'],
    'TM06': ['#1fa39a', '#0d5a57', '#ffffff'],
    'Buhaaner': ['#f07f2d', '#99440f', '#fff1d8'],
    'Apukalypse Now': ['#76913b', '#40521c', '#f4e3a1'],
    'Queen of Chaos': ['#a44bb8', '#5b2169', '#ffd9f3']
  };
  var NEUTRAL = ['#f3efe4', '#a39c86', '#1e4638'];
  var SKIES = [['#0d1f3c', '#2f5a8a'], ['#2a1a4a', '#b4576b'], ['#0b2b33', '#2b8078'], ['#3a1c34', '#e08a4c'], ['#101a2e', '#4a4f8f']];
  var uid = 0;
  function col(name){ return TEAMS[name] || NEUTRAL; }
  function sky(week){ return SKIES[(week || 0) % SKIES.length]; }
  function grad(id, from, to, dir){
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (dir ? 1 : 0) + '" y2="' + (dir ? 0 : 1) + '"><stop offset="0" stop-color="' + from + '"/><stop offset="1" stop-color="' + to + '"/></linearGradient>';
  }
  /* Fester Pseudo-Zufall, damit dasselbe Bild immer gleich aussieht. */
  function rnd(seed){ var s = seed * 9301 + 49297; return function(){ s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function stadium(id, week){
    var s = sky(week), r = rnd((week || 0) + 3), dots = '';
    for(var i = 0; i < 130; i++) dots += '<circle cx="' + Math.round(r() * 800) + '" cy="' + Math.round(212 + r() * 74) + '" r="' + (1.6 + r() * 1.8).toFixed(1) + '" fill="' + ['#f3efe4', '#e9a73b', '#d98b7e', '#8fb8cc'][Math.floor(r() * 4)] + '" opacity="' + (0.25 + r() * 0.5).toFixed(2) + '"/>';
    function mast(x, flip){
      var lamps = '';
      for(var j = 0; j < 8; j++) lamps += '<circle cx="' + (x - 27 + (j % 4) * 18) + '" cy="' + (60 + Math.floor(j / 4) * 18) + '" r="6.5" fill="#fff8dc"/>';
      return '<path d="M' + (x - 30) + ' 60L' + (x + (flip ? -330 : 170)) + ' 330H' + (x + (flip ? -170 : 330)) + 'L' + (x + 30) + ' 60Z" fill="#fff3c4" opacity=".09"/>' +
        '<path d="M' + (x - 4) + ' 84h8l5 140h-18z" fill="#0a1220"/><rect x="' + (x - 40) + '" y="46" width="80" height="46" rx="6" fill="#0a1220"/>' +
        '<circle cx="' + x + '" cy="69" r="74" fill="#fff3c4" opacity=".13"/>' + lamps;
    }
    return '<defs>' + grad(id + 's', s[0], s[1]) + grad(id + 't', '#2f7a4d', '#17462e') + '</defs><rect width="800" height="450" fill="url(#' + id + 's)"/>' +
      '<path d="M0 210Q400 158 800 210V310H0Z" fill="#0c1626" opacity=".82"/><path d="M0 210Q400 158 800 210" fill="none" stroke="#f3efe4" stroke-opacity=".3" stroke-width="3"/>' + dots +
      mast(110) + mast(690, true) + '<path d="M0 292H800V450H0Z" fill="url(#' + id + 't)"/><path d="M0 292H800" stroke="#f3efe4" stroke-width="5" opacity=".8"/>' +
      '<g stroke="#f3efe4" stroke-opacity=".5" stroke-width="4"><path d="M400 292V450M280 292L190 450M520 292L610 450M160 292L-30 450M640 292L830 450"/></g>';
  }
  function ball(x, y, w, rot){
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + w / 200 + ')"><path d="M-100 0C-62 -62 62 -62 100 0C62 62 -62 62 -100 0Z" fill="#a4552b"/>' +
      '<path d="M-100 0C-62 62 62 62 100 0C60 30 -60 30 -100 0Z" fill="#6f3417"/><path d="M-70 -30Q-58 0 -70 30M70 -30Q58 0 70 30" fill="none" stroke="#fff6e6" stroke-width="9"/>' +
      '<path d="M-34 -14H34M-24 -24V-4M-8 -24V-4M8 -24V-4M24 -24V-4" stroke="#fff6e6" stroke-width="6" stroke-linecap="round"/></g>';
  }
  /* Platz für das Wappen des Teams, bis dahin ein Streifen in der Akzentfarbe. */
  function emblem(c){ return '<path d="M26 88C36 44 74 24 116 26C152 28 178 48 186 78" fill="none" stroke="' + c[2] + '" stroke-width="13" stroke-linecap="round"/>'; }
  function helmet(x, y, scale, name, flip){
    var c = col(name), id = 'h' + (++uid);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -scale : scale) + ' ' + scale + ') translate(-110 -90)"><defs><clipPath id="' + id + '"><path d="M18 118C6 52 58 8 114 10C166 12 198 48 198 92V104L146 108C136 110 134 120 138 132L144 150C122 168 72 170 48 154C30 144 20 134 18 118Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect width="220" height="180" fill="' + c[0] + '"/><path d="M0 120C60 140 150 128 210 84V180H0Z" fill="' + c[1] + '" opacity=".75"/>' + emblem(c) + '<path d="M44 58C58 34 82 24 104 22" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/></g>' +
      '<circle cx="98" cy="112" r="12" fill="#14181f"/><circle cx="98" cy="112" r="5" fill="' + c[2] + '"/>' +
      '<g fill="none" stroke="#e9ecef" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M142 114L216 108C228 122 226 152 212 172L148 160"/><path d="M144 138L223 138"/><path d="M190 111L188 167"/></g></g>';
  }
  function shirt(x, y, scale, name, num){
    var c = col(name);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ') translate(-100 -100)"><path d="M62 14L22 34L-4 86L36 104L46 88V196H154V88L164 104L204 86L178 34L138 14C126 34 74 34 62 14Z" fill="' + c[0] + '"/>' +
      '<path d="M100 30C116 30 130 26 138 14L178 34L204 86L164 104L154 88V196H112Z" fill="' + c[1] + '" opacity=".45"/><path d="M62 14C74 40 126 40 138 14" fill="none" stroke="' + c[2] + '" stroke-width="9"/>' +
      '<path d="M4 72L42 90M196 72L158 90" stroke="' + c[2] + '" stroke-width="9"/><text x="100" y="150" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="82" fill="' + c[2] + '">' + num + '</text></g>';
  }

  var SCENES = {
    /* Zwei Helme gegeneinander: jedes Spiel */
    duell: function(o, id){
      var a = col(o.a), b = col(o.b);
      return '<defs>' + grad(id + 'a', a[1], a[0], 1) + grad(id + 'b', b[0], b[1], 1) + '</defs><rect width="800" height="450" fill="url(#' + id + 'a)"/><path d="M450 0H800V450H350Z" fill="url(#' + id + 'b)"/>' +
        '<path d="M438 0H462L362 450H338Z" fill="#fff" opacity=".92"/><g stroke="#fff" stroke-opacity=".13" stroke-width="22"><path d="M-40 160L120 -40M-40 360L280 -40M560 490L840 140M720 490L840 340"/></g>' +
        '<ellipse cx="225" cy="352" rx="130" ry="14" opacity=".28"/><ellipse cx="575" cy="352" rx="130" ry="14" opacity=".28"/>' + helmet(222, 224, 1.42, o.a) + helmet(578, 224, 1.42, o.b, true);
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
    stadion: function(o, id){ return stadium(id, o.week) + '<ellipse cx="400" cy="408" rx="120" ry="14" opacity=".35"/><path d="M372 404L388 366H412L428 404Z" fill="#e9a73b"/>' + ball(400, 300, 170, -68); },
    /* Ball fliegt durch die Torstangen: enge Spiele */
    krimi: function(o, id){
      return stadium(id, o.week) + '<g fill="none" stroke="#7a5208" stroke-width="20" stroke-linecap="round" opacity=".5" transform="translate(5 4)"><path d="M400 400V262M258 262H542M258 262V34M542 262V34"/></g>' +
        '<g fill="none" stroke="#f5c342" stroke-width="16" stroke-linecap="round"><path d="M400 400V262M258 262H542M258 262V34M542 262V34"/></g><rect x="382" y="330" width="36" height="84" rx="8" fill="#b8402f"/>' +
        '<path d="M108 408C190 250 290 160 440 134" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="4 20" stroke-linecap="round" opacity=".8"/>' + ball(486, 126, 118, -20);
    },
    /* Einsamer Helm auf der Bank im Regen */
    bank: function(o, id){
      var r = rnd(8), rain = '';
      for(var i = 0; i < 80; i++){ var x = Math.round(r() * 840), y = Math.round(r() * 400); rain += 'M' + x + ' ' + y + 'l-8 30'; }
      return stadium(id, o.week) + '<rect width="800" height="450" fill="#0b1626" opacity=".35"/><ellipse cx="400" cy="420" rx="330" ry="15" opacity=".35"/>' +
        '<path d="M150 330V420M650 330V420M400 330V420" stroke="#39414c" stroke-width="16"/><rect x="100" y="308" width="600" height="28" rx="5" fill="#c98f52"/><rect x="100" y="326" width="600" height="12" rx="4" fill="#7e5227"/>' +
        helmet(330, 226, 1.02, o.a) + '<g transform="translate(560 256)"><path d="M-30 -56H30L24 52H-24Z" fill="#f3efe4"/><path d="M8 -56H30L24 52H4Z" fill="#c9c2ae"/><rect x="-34" y="-68" width="68" height="16" rx="5" fill="#e9a73b"/></g><path d="' + rain + '" stroke="#cfe2f2" stroke-width="3" stroke-linecap="round" opacity=".45"/>';
    },
    /* Zwei Trikots tauschen die Seite: Transfers */
    tausch: function(o, id){
      var a = col(o.a), b = o.b ? col(o.b) : NEUTRAL;
      return '<defs>' + grad(id + 'g', '#17362a', '#2c6a4f') + '</defs><rect width="800" height="450" fill="url(#' + id + 'g)"/><g stroke="#f3efe4" stroke-opacity=".12" stroke-width="5"><path d="M80 0V450M240 0V450M400 0V450M560 0V450M720 0V450"/></g>' +
        '<g fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"><path d="M236 84C330 26 470 26 556 74" stroke="' + a[0] + '"/><path d="M518 98L562 78L546 32" stroke="' + a[0] + '"/><path d="M564 366C470 424 330 424 244 376" stroke="' + b[0] + '"/><path d="M282 352L238 372L254 418" stroke="' + b[0] + '"/></g>' +
        '<ellipse cx="210" cy="352" rx="92" ry="11" opacity=".22"/><ellipse cx="590" cy="352" rx="92" ry="11" opacity=".22"/>' + shirt(210, 224, 1.2, o.a, '?') + shirt(590, 224, 1.2, o.b, '?');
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
      return stadium(id, o.week) + '<path d="M220 280V400M580 280V400" stroke="#0a1220" stroke-width="20"/><rect x="126" y="42" width="548" height="248" rx="14" fill="#0a1220"/><rect x="150" y="78" width="500" height="176" rx="6" fill="#15233a"/>' + bulbs +
        '<text x="400" y="122" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="28" letter-spacing="6" fill="#f3efe4">WOCHE ' + o.week + '</text><text x="400" y="234" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="104" fill="#f5c342">' + String(o.score || '') + '</text>';
    }
  };

  function svg(scene, o, alt){
    var id = 'nb' + (++uid);
    return '<svg class="nb" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" ' + (alt ? 'role="img" aria-label="' + alt + '"' : 'aria-hidden="true"') + '>' + (SCENES[scene] || SCENES.stadion)(o, id) + '</svg>';
  }
  global.PlaybookBilder = { svg: svg, color: col, scenes: Object.keys(SCENES) };
})(window);
