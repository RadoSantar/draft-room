// ERFUNDEN, nur für die Generalprobe. Heim und Auswärts wie bei ESPN.
export const RESULTATE = [
  { homeId: 8, homeScore: 171.5, awayId: 7, awayScore: 158 },    // Finale: Buhaaner – TM06
  { homeId: 10, homeScore: 168, awayId: 9, awayScore: 141.5 },   // Platz 3: Queen of Chaos – Apukalypse Now
  { homeId: 1, homeScore: 163.5, awayId: 2, awayScore: 149 },    // Platz 5: Saints of Anarchy – Zurich City Ravens
  { homeId: 6, homeScore: 137, awayId: 3, awayScore: 145.5 },    // Platz 7: Hopp Schwiiz – Run CMC
  { homeId: 4, homeScore: 128.5, awayId: 5, awayScore: 119 }     // Platz 9: Tackleberry Finn – Sherlock Mahomes
];
const stand = (at, ...p) => ({ at, games: RESULTATE.map((g, i) => ({ homeId: g.homeId, homeScore: p[i][0], awayId: g.awayId, awayScore: p[i][1] })) });
export const ZWISCHENSTAENDE = [
  stand('2027-01-03T20:30:00.000Z', [70.5, 96], [101, 58.5], [88, 71], [52, 49.5], [41, 63]),
  stand('2027-01-04T06:20:00.000Z', [139.5, 151], [155, 128], [141, 138.5], [121.5, 133], [104, 112.5])
];
