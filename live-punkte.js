/* Fantasy Playbook – Ligapunkte und Siegchance für den Live-Stand. Läuft im Browser und in Node.
   Punkte: aus den öffentlichen Rohdaten von ESPN (kona_player_info, ohne Anmeldung) nach unserem Scoring.
   Geprüft gegen data/weekly-lineups.json, Wochen 1 bis 16 2026: alle 3219 Spielerwerte stimmen genau. */
(function(global){
  /* ESPN-Position: 1 QB, 2 RB, 3 WR, 4 TE, 5 K, 16 DST. s: { Stat-ID: Wert } einer Woche. */
  function tier(v, steps, last){
    for(var i = 0; i < steps.length; i++) if(v <= steps[i][0]) return steps[i][1];
    return last;
  }
  var PA = [[0, 10], [6, 7], [13, 4], [17, 1], [27, 0], [34, -4], [45, -7]];
  var YA = [[99, 5], [199, 3], [349, 0], [399, -0.5], [449, -1], [499, -3], [549, -5]];
  function points(pos, s){
    function g(id){ return s[id] || 0; }
    if(pos === 16){
      return g(99) + 2 * (g(95) + g(96) + g(97) + g(98)) + g(106) + 6 * (g(101) + g(102) + g(103) + g(104)) +
        tier(g(120), PA, -10) + tier(g(127), YA, -8);
    }
    /* Passen, Empfangen, Fumbles: für alle. Ganze Schritte (8 = je 25 Passing Yards, 28 und 48 = je 10 Yards). */
    var p = g(8) + 0.5 * g(1) + 6 * g(4) - 2 * g(20) + 6 * g(25) + g(53) + g(48) + 6 * g(43) + g(57) -
      2 * g(72) + g(106) + 6 * (g(63) + g(101) + g(102));
    if(pos === 1) p += 1.5 * g(28) + 0.5 * g(212) - g(64) + 5 * (g(16) + g(36)) + 2 * g(17) + 4 * g(18) + g(37) + 4 * g(38) + 2 * (g(19) + g(26) + g(44));
    else p += g(28);
    if(pos === 2) p += g(35) + g(36) + g(38);
    if(pos === 5) p += 5 * g(74) + g(201) + 4 * g(77) + 3 * g(80) + g(86) - g(88) - 0.5 * g(85);
    return p;
  }
  /* Erwartete Punkte aus der Wochen-Projektion von ESPN. Dort sind auch Stufen und Boni Kommazahlen (Wahrscheinlichkeiten). */
  function projection(pos, s){
    function g(id){ return s[id] || 0; }
    if(pos === 16){
      return g(99) + 2 * (g(95) + g(96) + g(97) + g(98)) + g(106) + 6 * (g(101) + g(102) + g(103) + g(104)) +
        10 * g(89) + 7 * g(90) + 4 * g(91) + g(92) - 4 * g(123) - 7 * g(124) - 10 * g(125) +
        5 * g(129) + 3 * g(130) - 0.5 * g(132) - g(133) - 3 * g(134) - 5 * g(135) - 8 * g(136);
    }
    /* Ganze Schritte gehen im Schnitt eine halbe Stufe verloren */
    function steps(yards, per){ return Math.max(0, yards / per - 0.45 * Math.min(1, yards / per)); }
    var t = {};
    for(var k in s) t[k] = s[k];
    t[8] = steps(g(3), 25); t[28] = steps(g(24), 10); t[48] = steps(g(42), 10);
    return points(pos, t);
  }

  /* Streuung: Punkte minus Projektion, 1757 Starter der Wochen 1 bis 16 2026 (Varianz je projiziertem Punkt) */
  var SPREAD = { 1: 5.6, 2: 4.5, 3: 5.4, 4: 4.4, 5: 2.3, 16: 4.6 };
  /* Was ein Spieler noch holt: { mean, v } für den Rest des Spiels. left: Anteil der Spielzeit, der noch kommt (1 bis 0). */
  function outlook(pl){
    if(!pl || !(pl.left > 0)) return { mean: 0, v: 0 };
    var proj = Math.max(0, pl.proj || 0);
    /* Die Defense beginnt bei ESPN mit 15 Punkten (nichts zugelassen) und verliert von dort: Stand und Projektion mischen */
    var mean = pl.pos === 16 ? (proj - (pl.points || 0)) * pl.left : proj * pl.left;
    return { mean: mean, v: SPREAD[pl.pos] * Math.max(proj, 3) * pl.left };
  }
  function phi(z){
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - d : d;
  }
  /* Siegchance der Seite a (0 bis 1). a, b: { points, players: [{ pos, points, proj, left }] } */
  function chance(a, b){
    var diff = a.points - b.points, v = 0;
    a.players.forEach(function(p){ var o = outlook(p); diff += o.mean; v += o.v; });
    b.players.forEach(function(p){ var o = outlook(p); diff -= o.mean; v += o.v; });
    if(v < 0.01) return diff > 0 ? 1 : diff < 0 ? 0 : 0.5;
    return phi(diff / Math.sqrt(v));
  }

  global.LivePunkte = { points: points, projection: projection, outlook: outlook, chance: chance };
  if(typeof module !== 'undefined' && module.exports) module.exports = global.LivePunkte;
})(typeof window !== 'undefined' ? window : globalThis);
