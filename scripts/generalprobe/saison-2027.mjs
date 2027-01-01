// Testblock 2027 für die Generalprobe. Draft-Termin von Andi NUR für die Probe (30.8.2027), Wochen nur ungefähr.
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2] + '/season-config.js';
const fmt = (d, year) => String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + (year ? d.getUTCFullYear() : '');
const weeks = {};
for (let w = 1; w <= 17; w++) {
  const from = new Date(Date.UTC(2027, 8, 9 + (w - 1) * 7)), to = new Date(from.getTime() + 4 * 864e5);
  weeks[w] = fmt(from, from.getUTCFullYear() !== to.getUTCFullYear()) + '–' + fmt(to, true);
}
const src = readFileSync(file, 'utf8');
const conferences = /conferences: (\{[\s\S]*?\}),/.exec(src)[1];
const block = `    2027: {
      weeks: ${JSON.stringify(weeks)},
      events: { finalKickoff: '2027-12-30T20:15:00-05:00', offseasonFrom: '2028-01-11T00:00:00+01:00', drafted: '2027-08-30T18:00:00+02:00', draft: null },
      conferences: ${conferences}
    },\n`;
if (!src.includes('    2026: {')) throw new Error('Block 2026 nicht gefunden');
writeFileSync(file, src.replace('    2026: {', () => block + '    2026: {'));
