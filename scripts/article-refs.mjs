// Verweise auf ältere Artikel (31.12.2026). Claude bekommt zu jedem neuen Text eine kurze Liste passender
// früherer Artikel samt nachgerechneten Fakten und setzt Verweise als [[REF1|Linktext]]. Erst applyRefs()
// macht daraus die feste Adresse der News-Seite: [[2026-w09-spiel-7-8|Linktext]].
// Die Adressen müssen zu news-artikel.js passen (add() dort). Angezeigt werden die Links von shared.js und news.js.
import { SEASON, readJsonSafe } from './espn-client.mjs';
import { TEAM_NAMES, TEAM_NICKNAMES, plainRefs, splitSentences } from './text-tools.mjs';

const f1 = (x) => Number(x).toFixed(1);
const REF_RE = /\[\[([^\]|]*)\|([^\]]*)\]\]/g;
const BROKEN_RE = /\s*[[(]+REF\s?\d+[\])]+/g; // "[[REF1]]", "(REF2)"
// Artikel der letzten Saison tragen old: Jahr. Für die Reihenfolge liegen sie vor allen Wochen der laufenden Saison.
const at = (a) => (a.old ? a.week - 100 : a.week);
const when = (a) => `Woche ${a.week}${a.old ? ` der letzten Saison (${a.old})` : ''}`;
const saysLastSeason = (s, a) => new RegExp(`(?:letzte|vergangene|vorige)[nr]? (?:Saison|Jahr)|letztes Jahr|Vorjahr|Vorsaison|vor einem Jahr|\\b${a.old}\\b`, 'i').test(s);

// Alle Artikel, auf die verwiesen werden darf. Nur solche, zu denen wir einen belegten Fakt haben:
// Spielberichte (Resultat), Wochenüberblicke (höchste und tiefste Punktzahl), Kolumnen (neue Trades).
export function buildArticles({ scoreboard = [], gameRecaps = {}, weekRecaps = {}, columns = {}, transactions = [] }, season = SEASON) {
  const out = [], idOf = (week, slug) => `${season}-w${String(week).padStart(2, '0')}-${slug}`;
  scoreboard.forEach(({ week, games }) => {
    const played = games.filter((g) => g.winner && g.winner !== 'UNDECIDED');
    played.forEach((g) => {
      const ids = [g.homeId, g.awayId].sort().join('-');
      const recap = gameRecaps[`${week}-${ids}`];
      if (!recap) return;
      const [win, lose] = g.homeScore >= g.awayScore ? [[g.homeName, g.homeScore], [g.awayName, g.awayScore]] : [[g.awayName, g.awayScore], [g.homeName, g.homeScore]];
      out.push({
        id: idOf(week, 'spiel-' + ids), kind: 'spiel', week, title: recap.headline || '', teams: [g.homeName, g.awayName],
        margin: win[1] - lose[1], top: win[1], playoff: g.playoffTier === 'WINNERS_BRACKET',
        fact: g.winner === 'TIE' ? `${win[0]} und ${lose[0]} trennten sich ${f1(win[1])}:${f1(lose[1])} unentschieden` : `${win[0]} gewann ${f1(win[1])}:${f1(lose[1])} gegen ${lose[0]}`
      });
    });
    if (!weekRecaps[week] || !played.length || played.length < games.length) return;
    const sides = played.flatMap((g) => [[g.homeName, g.homeScore], [g.awayName, g.awayScore]]).sort((a, b) => b[1] - a[1]);
    out.push({
      id: idOf(week, 'spieltag'), kind: 'spieltag', week, title: weekRecaps[week].headline || '', teams: [],
      fact: `Meiste Punkte an diesem Spieltag: ${sides[0][0]} (${f1(sides[0][1])}), wenigste: ${sides.at(-1)[0]} (${f1(sides.at(-1)[1])})`
    });
  });
  Object.values(columns).forEach((c) => {
    if (c.focus !== 'trades') return;
    const pairs = transactions.filter((t) => t.week === c.week && t.type === 'TRADE' && t.title.includes('↔')).map((t) => TEAM_NAMES.filter((n) => t.title.includes(n))).filter((p) => p.length === 2);
    if (!pairs.length) return;
    out.push({
      id: idOf(c.week, 'transfers'), kind: 'transfers', week: c.week, title: c.headline || '', teams: [...new Set(pairs.flat())], pairs,
      fact: `Neue Trades in dieser Woche: ${pairs.map((p) => p.join(' mit ')).join('; ')}`
    });
  });
  return out;
}
async function loadSeason(dir, season) {
  const [sb, games, weeks, tx, moves] = await Promise.all([
    readJsonSafe(dir + 'scoreboard.json', { data: [] }), readJsonSafe(dir + 'game-recaps.json', { data: {} }), readJsonSafe(dir + 'week-recaps.json', { data: {} }),
    readJsonSafe(dir + 'transaction-analyses.json', { weeks: {} }), readJsonSafe(dir + 'transactions.json', { data: [] })
  ]);
  return buildArticles({ scoreboard: sb.data, gameRecaps: games.data, weekRecaps: weeks.data, columns: tx.weeks, transactions: moves.data }, season);
}
// Laufende Saison, dazu die Spielberichte der letzten (data/archiv/<Jahr>/, gibt es erst nach einem Saisonwechsel)
export async function loadArticles() {
  const last = Number(SEASON) - 1;
  const [now, before] = await Promise.all([loadSeason('', SEASON), loadSeason(`archiv/${last}/`, last)]);
  return [...before.filter((a) => a.kind === 'spiel').map((a) => ({ ...a, old: last })), ...now];
}

// ==== Auswahl je Textart ====
const both = (a, x, y) => a.teams.includes(x) && a.teams.includes(y);
const newest = (a, b) => at(b) - at(a);
function pack(list, max, week) {
  const items = [...new Map(list.filter((a) => a && at(a) < week).map((a) => [a.id, a])).values()];
  return items.length ? { items, max, week } : null;
}
// Spielbericht: frühere Duelle, auch der letzten Saison, Trades zwischen den beiden, dazu das letzte Spiel jedes Teams.
export function refsForGame(articles, home, away, week) {
  const past = articles.filter((a) => at(a) < week).sort(newest);
  return pack([
    ...past.filter((a) => a.kind === 'spiel' && both(a, home, away)),
    ...past.filter((a) => a.kind === 'transfers' && a.pairs.some((p) => p.includes(home) && p.includes(away))).slice(0, 2),
    ...[home, away].map((t) => past.find((a) => a.kind === 'spiel' && !a.old && a.teams.includes(t)))
  ], 1, week);
}
// Wochenüberblick und Vorschau: das jüngste frühere Duell jeder Paarung und der letzte Spieltag.
export function refsForWeek(articles, games, week) {
  const past = articles.filter((a) => at(a) < week).sort(newest);
  return pack([
    ...games.map((g) => past.find((a) => a.kind === 'spiel' && both(a, g.homeName, g.awayName))),
    past.find((a) => a.kind === 'spieltag')
  ], 2, week);
}
// Transfer-Kolumne: frühere Kolumnen über Trades der Teams, um die es geht.
export function refsForColumn(articles, teams, week) {
  return pack(articles.filter((a) => a.kind === 'transfers' && a.week < week && a.pairs.some((p) => p.every((t) => teams.includes(t)))).sort(newest).slice(0, 6), 2, week);
}
// Saison-Rückblicke: ein Team mit allen seinen Spielen, die Liga mit Spieltagen, Rekorden und Titelspielen.
export function refsForSeason(all, team = null) {
  const articles = all.filter((a) => !a.old);
  const games = articles.filter((a) => a.kind === 'spiel');
  const chrono = (list) => list.slice().sort((a, b) => a.week - b.week);
  if (team) return pack(chrono(articles.filter((a) => a.kind !== 'spieltag' && a.teams.includes(team))), 3, 99);
  const by = (fn, n) => games.slice().sort((a, b) => fn(a) - fn(b)).slice(0, n);
  return pack(chrono([...articles.filter((a) => a.kind === 'spieltag'), ...games.filter((a) => a.playoff), ...by((a) => a.margin, 3), ...by((a) => -a.margin, 3), ...by((a) => -a.top, 3)]), 5, 99);
}

// ==== Prompt ====
const KIND = { spiel: 'Spielbericht', spieltag: 'Wochenüberblick', transfers: 'Transfer-Kolumne' };
// Nur diese Zeilen gelten bei der Prüfung als Fakten, die alten Schlagzeilen ausdrücklich nicht.
export function refFacts(refs) { return refs ? refs.items.map((a) => `${KIND[a.kind]} ${when(a)}: ${a.fact}.`).join('\n') : ''; }
export function refsNote(refs) {
  if (!refs) return '';
  const list = refs.items.map((a, i) => `REF${i + 1} = ${KIND[a.kind]} ${when(a)}: ${a.fact}.${a.title ? ` Schlagzeile damals: "${a.title}"` : ''}`).join('\n');
  return `\n\nFRÜHERE ARTIKEL ZUM VERLINKEN: Diese Texte sind schon erschienen. Verweise auf ${refs.max === 1 ? 'höchstens EINEN' : `ein bis höchstens ${refs.max}`} davon, wenn die alte Geschichte die neue besser macht. Ein früheres Duell derselben Teams ist fast immer einen Verweis wert.
${list}
So setzt du einen Verweis: doppelte eckige Klammern, Nummer, senkrechter Strich, dann zwei bis sechs Wörter, die ganz normal zum Satz gehören. Muster: "Für [[REF1|die Pleite in Woche 3]] gab es jetzt die Quittung."
Regeln dafür:
- Über die alte Geschichte darfst du nur behaupten, was hier als Fakt steht. Die alten Schlagzeilen sind zugespitzt und KEINE Fakten.
- Mach klar, dass es damals war, am besten mit der Woche. Nenne keine Monate. Alte Punktzahlen nie mit den heutigen vermischen.${refs.items.some((a) => a.old) ? '\n- Bei einem Artikel der letzten Saison muss im selben Satz "letzte Saison" stehen, die Woche allein ist missverständlich.' : ''}
- Nie in der Schlagzeile, nie als Zusatz wie "siehe" oder "hier nachlesen", und die Nummer REF nie ausserhalb der Klammern.
- Passt nichts, dann ohne Verweis.`;
}

// ==== Prüfen und einsetzen ====
const teamsIn = (s) => TEAM_NAMES.filter((n) => s.includes(n) || new RegExp(`\\b${TEAM_NICKNAMES[n].text.replace(/^(?:die|der|das) /, '')}\\b`).test(s));
const weeksIn = (s) => [...s.matchAll(/Woche (\d{1,2})/g)].map((m) => +m[1]);
const targetOf = (refs, code) => refs?.items[Number((String(code).trim().match(/^REF(\d{1,2})$/) || [])[1]) - 1] || null;

// Fehler, die Claude selbst verbessern soll. Gemeldet wird der Satz mit Klammern, wie er im Entwurf steht.
export function refIssues(text, refs) {
  const issues = [];
  text.split('\n').flatMap(splitSentences).forEach((sentence) => {
    // Falsch geklammerte Nummern räumt applyRefs() weg, eine nackte Nummer steckt mitten im Satz.
    if (/\bREF\s?\d/.test(sentence.replace(REF_RE, ' ').replace(BROKEN_RE, ' '))) issues.push({ level: 'hard', sentence, msg: 'Die Nummer REF darf nur in doppelten eckigen Klammern stehen: [[REF1|Linktext]].' });
    const weeks = weeksIn(plainRefs(sentence));
    for (const m of sentence.matchAll(REF_RE)) {
      const a = targetOf(refs, m[1]);
      if (a && weeks.length && !weeks.some((w) => w === a.week || w === refs.week)) issues.push({ level: 'hard', sentence, msg: `Der verlinkte Artikel ist aus Woche ${a.week}, nicht aus Woche ${weeks[0]}.` });
      if (a?.old && !saysLastSeason(plainRefs(sentence), a)) issues.push({ level: 'hard', sentence, msg: 'Der verlinkte Artikel ist aus der letzten Saison. Das muss in diesem Satz stehen.' });
    }
  });
  return issues;
}
// Setzt die festen Adressen ein. Alles, was nicht eindeutig stimmt, wird zu normalem Text.
export function applyRefs(text, refs) {
  const used = new Set();
  const lines = text.split('\n').map((line) => {
    if (!line.includes('[')) return line;
    return splitSentences(line).map((sentence) => {
      const plain = plainRefs(sentence), named = teamsIn(plain), weeks = weeksIn(plain);
      return sentence.replace(REF_RE, (all, code, raw) => {
        const a = targetOf(refs, code), label = raw.trim(), words = label.split(/\s+/).length;
        const ok = a && !used.has(a.id) && used.size < refs.max && label.length >= 3 && words <= 10 && !/[.!?]\s|[<>[]/.test(label)
          && (!weeks.length || weeks.some((w) => w === a.week || w === refs.week))
          && (!a.old || saysLastSeason(plain, a))
          && (!a.teams.length || !named.length || named.some((t) => a.teams.includes(t)));
        if (!ok) return label;
        used.add(a.id);
        return `[[${a.id}|${label}]]`;
      });
    }).join(' ');
  });
  // Reste kaputter Klammern
  const kept = [];
  const out = lines.join('\n').replace(REF_RE, (all) => `\u0001${kept.push(all) - 1}\u0002`)
    .replace(BROKEN_RE, '').replace(/\[\[(?:REF\s?\d+\|)?|\]\]/g, '');
  return out.replace(/\u0001(\d+)\u0002/g, (all, i) => kept[i]);
}
