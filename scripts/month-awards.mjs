// Laudatio für den Manager des Monats (Nummer 45). Wer gewinnt, rechnet monthAwards() in season.js, hier entsteht nur der
// Text dazu: data/month-awards.json, { season, texts: { "month-1": { team, headline, text } } }. Läuft am Schluss des
// Dienstags-Syncs, schreibt einmal pro Abschnitt (nach Woche 4, 8, 12 und 17) und holt Fehlendes beim nächsten Sync nach.
// Ohne Text zeigt die Seite die Auszeichnung trotzdem, nur ohne Laudatio.
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import { SEASON, readJsonSafe, writeJson, nowIso } from './espn-client.mjs';
import { callClaude } from './generate-recaps.mjs';
import { managerLabel, splitHeadline } from './text-tools.mjs';

const SYSTEM_PROMPT = `Du hältst die Laudatio auf den Manager oder die Managerin des Monats der "Swiss League", einer privaten Fantasy-Football-Liga, auf Deutsch. Ton: festliche Preisrede, die sich selbst nicht ganz ernst nimmt. Ehrliches Lob, dazwischen freche Spitzen, am Schluss eine Pointe. Der Spott zielt nur auf Aufstellungen, Transfers und Resultate, nie auf die Menschen dahinter.
Nutze nur die mitgelieferten Fakten. Wähle zwei oder drei starke Szenen und lass den Rest weg. Erwähne einen kleinen Makel, falls die Fakten einen hergeben.
FORM: Zeile 1 ist eine Schlagzeile (höchstens 8 Wörter, ohne Anführungszeichen, ohne Punkt). Dann eine Leerzeile. Danach 110 bis 150 Wörter in 4 bis 5 kurzen Absätzen, getrennt durch Leerzeilen. Der erste Absatz nennt Team, Monat und die erreichten Punkte. Schreib "Manager des Monats" bei einem Mann und "Managerin des Monats" bei einer Frau.`;

const num = (n) => (Math.round(n * 10) / 10).toFixed(1);

function loadSeason() {
  globalThis.window ||= globalThis;
  for (const file of ['season.js', 'lineups.js']) runInThisContext(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), { filename: file });
  return { S: globalThis.PlaybookSeason, L: globalThis.PlaybookLineups };
}

export function monthPrompt(m, d, S, L) {
  const team = m.teams[0], [r, second] = m.rows, id = d.standings.find((s) => s.name === team).id;
  const names = ['Siege', 'Punkteschnitt', 'Aufstellung', 'Steigerung'];
  const games = S.teamGames(d.scoreboard);
  const lines = games.filter((g) => g.team === team && m.weeks.includes(g.week)).map((g) => {
    const roster = L.weekRoster(d.lineups, g.week, id), rank = games.filter((x) => x.week === g.week && x.my > g.my).length + 1;
    const list = (started, n) => roster.filter((p) => p.started === started).slice(0, n).map((p) => `${p.name} (${p.pos}) ${num(p.points)}`).join(', ');
    return `- Woche ${g.week}: ${g.my > g.them ? 'Sieg' : g.my < g.them ? 'Niederlage' : 'Unentschieden'} ${num(g.my)} zu ${num(g.them)} gegen ${g.opp}, Platz ${rank} der Liga nach Punkten. Beste mögliche Aufstellung: ${num(L.best(d.lineups, g.week, id).total)} Punkte. Beste Starter: ${list(true, 4)}. Auf der Bank: ${list(false, 2)}.`;
  });
  const moves = d.transactions.filter((t) => t.week >= m.from && t.week <= m.to && ['WAIVER', 'FREEAGENT', 'TRADE'].includes(t.type) && (t.teamId === id || (t.legs || []).some((l) => l.teamId === id)));
  const trades = moves.filter((t) => t.type === 'TRADE').map((t) => `- Woche ${t.week}: ${t.detail}`);
  return `Ausgezeichnet wird: ${managerLabel(team)}, Monat ${m.month} (Woche ${m.from} bis ${m.to}).
So wird gewertet: In ${r.parts.length} Wertungen bekommt das beste Team ${m.rows.length} Punkte, das letzte 1.
Ergebnis: ${r.total} von ${m.max} Punkten (${r.parts.map((p, i) => `${names[i]} ${p}`).join(', ')}).
Zahlen des Monats: ${S.monthText(m, r)}
${second ? `Zweiter Platz: ${managerLabel(second.team)} mit ${second.total} Punkten. ${S.monthText(m, second)}` : ''}

Die Spiele:
${lines.join('\n')}

Transfers in diesen Wochen: ${moves.length}.${trades.length ? `\nTrades:\n${trades.join('\n')}` : ''}

Schreibe jetzt die Laudatio.`;
}

export async function runMonthAwards() {
  if (!process.env.ANTHROPIC_API_KEY) return;
  const [standings, scoreboard, lineups, power, roster, transactions, store] = await Promise.all(
    ['standings', 'scoreboard', 'weekly-lineups', 'power-rankings', 'roster', 'transactions', 'month-awards'].map((n) => readJsonSafe(`${n}.json`, {})));
  if (!lineups.weeks || !standings.data || !scoreboard.data) return;
  const { S, L } = loadSeason();
  const d = { standings: standings.data, scoreboard: scoreboard.data, transactions: transactions.data || [], lineups: { weeks: lineups.weeks, players: L.buildPlayers(power.data, roster.data, transactions.data) } };
  const texts = String(store.season) === String(SEASON) ? { ...store.texts } : {};
  for (const m of S.monthAwards(d)) {
    // Korrigiert ESPN nachträglich Punkte und gewinnt dadurch ein anderes Team, passt der alte Text nicht mehr
    if (!m.done || texts[m.id]?.team === m.teams[0]) continue;
    try {
      const raw = await callClaude(monthPrompt(m, d, S, L), SYSTEM_PROMPT, 4000, { headline: true, angle: null, recent: Object.values(texts).map((t) => `${t.headline}\n\n${t.text}`), checks: { words: [110, 150] } });
      const { headline, body } = splitHeadline(raw);
      texts[m.id] = { team: m.teams[0], headline, text: body, generatedAt: nowIso() };
      await writeJson('month-awards.json', { season: Number(SEASON), lastUpdated: nowIso(), texts });
      console.log(`Laudatio geschrieben: ${m.month}, ${m.teams[0]}.`);
    } catch (e) {
      console.error(`Laudatio ${m.month} fehlgeschlagen, der nächste Sync versucht es erneut:`, e.message);
    }
  }
}
