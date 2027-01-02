// Werkzeuge für alle von Claude geschriebenen Texte (Paket B, 31.12.2026): Teamnamen und Grammatik,
// Faktencheck, Sperrliste, Textformen, Running Gags und «Zahl des Spiels».
// Alles hier ist reine Rechnung ohne Claude-Aufrufe. Eingehängt wird es in callClaude()
// (generate-recaps.mjs), dadurch gilt es für jede Textart.
import { readJsonSafe, writeJson, nowIso } from './espn-client.mjs';

// ==== Teams ====
// Managerin (f) / Manager (m) je Team - von Andi bestätigt. Steuert Anrede und Pronomen.
export const MANAGER_GENDER = {
  'Buhaaner': 'f',
  'Queen of Chaos': 'f',
  'Tackleberry Finn': 'f',
  'Sherlock Mahomes': 'f',
  'Run CMC': 'f',
  'TM06': 'm',
  'Apukalypse Now': 'm',
  'Saints of Anarchy': 'm',
  'Zurich City Ravens': 'm',
  'Hopp Schwiiz': 'm'
};
export const TEAM_NAMES = Object.keys(MANAGER_GENDER);

// Von Andi am 31.12.2026 gewählte Spitznamen. Keine anderen verwenden. plural steuert das Verb.
export const TEAM_NICKNAMES = {
  'Buhaaner': { text: 'die Freibeuterin', plural: false },
  'Queen of Chaos': { text: 'die Queen', plural: false },
  'TM06': { text: 'die Nullsechser', plural: true },
  'Apukalypse Now': { text: 'die Apus', plural: true },
  'Hopp Schwiiz': { text: 'die Eidgenossen', plural: true },
  'Saints of Anarchy': { text: 'die Saints', plural: true },
  'Zurich City Ravens': { text: 'die Ravens', plural: true },
  'Tackleberry Finn': { text: 'die Finns', plural: true },
  'Sherlock Mahomes': { text: 'die Detektivin', plural: false },
  'Run CMC': { text: 'die Runners', plural: true }
};
// Diese vollen Namen sind selbst Mehrzahl ("die Saints of Anarchy gewinnen"), alle anderen Einzahl.
const PLURAL_NAMES = new Set(['Saints of Anarchy', 'Zurich City Ravens']);

export function managerLabel(teamName) {
  const g = MANAGER_GENDER[teamName];
  if (g === 'f') return `${teamName} (Managerin, also "sie")`;
  if (g === 'm') return `${teamName} (Manager, also "er")`;
  return teamName;
}

export function teamRulesNote(text) {
  const names = TEAM_NAMES.filter((n) => text.includes(n));
  const lines = names.map((n) => {
    const nick = TEAM_NICKNAMES[n];
    const f = MANAGER_GENDER[n] === 'f';
    return `- ${n}: ${f ? 'Managerin (sie, ihr, Favoritin, Tabellenführerin)' : 'Manager (er, sein, Favorit)'}, der Teamname steht in der ${PLURAL_NAMES.has(n) ? 'Mehrzahl' : 'Einzahl'}`
      + (nick ? `, erlaubter Spitzname: "${nick.text}" (${nick.plural ? 'Mehrzahl' : 'Einzahl'}${/^(der|das) /.test(nick.text) ? ', wird normal gebeugt, Pronomen direkt danach richten sich nach dem Spitznamen' : ''})` : ', kein Spitzname erlaubt, auch keiner aus älteren Texten') + '.'
      + (n === 'Saints of Anarchy' ? ' Bilder für dieses Team mischen Fantasy-Welt und Anarchie: ein Ritterorden ohne König, dazu Burg, Leuchtfeuer und Drache, und niemand hört auf Befehle. Die Anarchie bleibt Burghumor, ohne echte Politik und ohne Krawall. Die Fans (nur sie, nicht das Team) heissen "die Anarchisten", nie "Paladine". Keine Bilder aus echten Religionen (keine Kirche, kein Gebet, kein Fegefeuer, kein Halleluja, keine Heiligenfiguren).' : '');
  });
  return `SPRACHE:
- Schweizer Rechtschreibung: immer "ss", nie das scharfe S.
- Teamnamen in der Einzahl bekommen ein Verb in der Einzahl und weder Artikel noch Endung: "Buhaaner gewinnt", nie "die Buhaaner gewinnen", "den Buhaanern" oder "der Buhaaner". Pronomen richten sich nach der Managerin oder dem Manager.
- Die Spitznamen unten dürfen pro Text ein- bis zweimal vorkommen, damit sich der Teamname nicht dauernd wiederholt. Beim ersten Mal steht immer der volle Teamname. Erfinde keine weiteren Spitznamen für Teams. "CMC" allein ist verboten, so heisst auch ein Spieler.
- Der Preis für den Titel ist der Champions Ring. Einen Pokal, eine Trophäe oder einen Cup gibt es in dieser Liga nicht, auch nicht als Bild oder Redewendung.
- Keine Sternchen, keine Rauten, keine andere Formatierung.
- Verständlich bleiben: keine Begriffe wie Kaderstärke, Projektion, Erwartungswert, Standardabweichung oder Chalk. Sag, was es bedeutet.${lines.length ? '\n' + lines.join('\n') : ''}`;
}

// ==== Verweise ([[Adresse|Linktext]], siehe article-refs.mjs) ====
// Nur der Linktext, für Prüfung, Wortzahl und alle Stellen, an denen ein alter Text wieder in einen Prompt kommt.
export function plainRefs(text) { return String(text || '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1'); }

// ==== Putzen ====
export function cleanText(text) {
  return String(text || '').replace(/ß/g, 'ss').replace(/ẞ/g, 'SS').replace(/\*\*|__/g, '').replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function cleanHeadline(line) {
  return cleanText(line).replace(/^#+\s*/, '').replace(/^(Schlagzeile|Titel):\s*/i, '').replace(/^["„«“]+|["“”»]+$/g, '').replace(/([^.])\.$/, '$1').trim();
}
export function splitHeadline(raw, maxHeadline = 140) {
  const parts = String(raw || '').trim().split(/\n\s*\n/);
  let first = parts.shift() || '';
  // Schlagzeile und Text nur mit einfachem Zeilenumbruch getrennt: trotzdem sauber trennen.
  if (first.includes('\n')) { const i = first.indexOf('\n'); parts.unshift(first.slice(i + 1)); first = first.slice(0, i); }
  const headline = cleanHeadline(first);
  const body = parts.join('\n\n').trim();
  if (!headline || !body || headline.length > maxHeadline) throw new Error('Antwort hatte nicht das erwartete Format Schlagzeile + Text');
  return { headline, body };
}

// ==== Faktencheck ====
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TEAM_RE = TEAM_NAMES.map(esc).join('|');
const SINGULAR = TEAM_NAMES.filter((n) => !PLURAL_NAMES.has(n));
const SINGULAR_RE = SINGULAR.map(esc).join('|');
const FEMALE_RE = TEAM_NAMES.filter((n) => MANAGER_GENDER[n] === 'f').map(esc).join('|');
const NICK = Object.fromEntries(Object.entries(TEAM_NICKNAMES).map(([n, v]) => [n, v.text.replace(/^(?:die|der|das) /, '')]));
const nickRe = (plural) => Object.values(TEAM_NICKNAMES).filter((v) => v.plural === plural).map((v) => v.text.replace(/^(?:die|der|das) /, '')).join('|');
// Ohne «die Queen of Chaos»: dort ist Queen Teil des vollen Namens.
const NICK_VERB_RE = new RegExp(`(?<!(?:und|oder|[Ff]ür|[Gg]egen|von|[Bb]ei|[Mm]it|wie) )\\b(?:[Dd]ie (${nickRe(true)})\\s+(gewinnt|verliert|hat|ist|wird|muss|kann|kassiert|steht|liegt|holt|feiert)|[Dd](?:ie|er|as) (${nickRe(false)})\\s+(gewinnen|verlieren|haben|sind|werden|müssen|können|kassieren|stehen|liegen|holen|feiern))\\b(?!\\s+(?:das|es)\\b)`);
const MALE_RE = TEAM_NAMES.filter((n) => MANAGER_GENDER[n] === 'm').map(esc).join('|');

const normNumbers = (t) => t.replace(/(\d)['’](\d{3})\b/g, '$1$2').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2');
// Bilanzen "7-5", nicht "2-3 Wochen"
const RECORD_RE = /(?<![\d.\-–:])(\d{1,2})[-–](\d{1,2})(?:[-–]\d)?(?![\d.:%])(?!\s*(?:Wochen|Spiele|Spieltage|Punkte|Prozent|Sätze|mal|Mal))/g;
const PAIR_RE = /(\d{2,3}(?:\.\d+)?)\s*(?::|zu|–|-)\s*(\d{2,3}(?:\.\d+)?)/g;
const NUMBER_RE = /(?<![\w.])(\d+(?:\.\d+)?)(?![\w]*[A-Za-zÄÖÜäöü])/g;

export function splitSentences(paragraph) {
  // Nicht nach Ordnungszahlen ("16. Runde") und Kürzeln ("St. Brown", "D.J. Moore") trennen.
  const out = [];
  let start = 0;
  const re = /[.!?…]+["“”»)\]]*\s+(?=(?:\[\[[^\]|]*\|)?["„«(]?[A-ZÄÖÜ0-9])/g;
  let m;
  while ((m = re.exec(paragraph))) {
    const before = paragraph.slice(start, m.index);
    if (m[0].startsWith('.') && /(?:(?:^|[^\d.:-])(?<!(?:Platz|Woche|Runde|Seed|Nummer|zu|auf|mit|bei) )\b\d{1,2}|\b[A-Z]|\bSt|\bJr|\bSr|\bvs|\bNr|\bca|\bz\.B)$/.test(before)) continue;
    out.push(paragraph.slice(start, m.index + m[0].length).trim());
    start = m.index + m[0].length;
  }
  if (start < paragraph.length) out.push(paragraph.slice(start).trim());
  return out.filter(Boolean);
}

/**
 * Vergleicht einen Text mit den Fakten, aus denen er geschrieben wurde.
 * hard = sachlich oder sprachlich falsch, soft = unschön (löst höchstens eine Überarbeitung aus).
 * @param {string} text
 * @param {string} facts - der Prompt mit den Fakten (ohne ältere Texte)
 * @param {Object} o - { winner, loser, high, low, records, banned, words:[min,max], maxSentences, noOutlook }
 * @returns {Array<{level:'hard'|'soft', sentence:string, msg:string}>}
 */
export function findIssues(text, facts, o = {}) {
  const issues = [];
  const F = normNumbers(facts);
  const factNums = [...new Set((F.match(/\d+(?:\.\d+)?/g) || []).map(Number))];
  const numSet = new Set(factNums);
  const factPairs = new Set();
  for (const m of F.matchAll(PAIR_RE)) { factPairs.add(`${+m[1]}|${+m[2]}`); factPairs.add(`${+m[2]}|${+m[1]}`); }
  const factRecords = new Set([...F.matchAll(RECORD_RE)].map((m) => `${m[1]}-${m[2]}`));
  const pairRounded = (a, b) => [...factPairs].some((p) => { const [x, y] = p.split('|').map(Number); return Math.abs(x - a) < 1 && Math.abs(y - b) < 1; });

  const paragraphs = text.split(/\n+/).filter((p) => p.trim());
  for (const p of paragraphs) {
    for (const marked of splitSentences(p)) {
      // Geprüft wird ohne Verweis-Klammern, gemeldet der Satz, wie er im Entwurf steht.
      const s = plainRefs(marked);
      const add = (level, msg) => issues.push({ level, sentence: marked, msg });
      const S = normNumbers(s);

      // Zahlen: jede muss in den Fakten stehen. Kleine ganze Zahlen (bis 20) sind oft Redensarten.
      let rest = S;
      for (const m of S.matchAll(PAIR_RE)) {
        const a = +m[1], b = +m[2];
        if (a < 40 || b < 40 || (a === 50 && b === 50)) continue;
        if (!factPairs.has(`${a}|${b}`) && !pairRounded(a, b) && numSet.has(a) && numSet.has(b)) add('hard', `Das Resultat ${m[0]} kommt so in den Fakten nicht vor.`);
      }
      for (const m of S.matchAll(RECORD_RE)) {
        const x = +m[1], y = +m[2];
        if (x + y > 20) continue;
        if (!factRecords.has(`${x}-${y}`)) add('hard', `Die Bilanz ${m[0]} steht nicht in den Fakten.`);
      }
      rest = rest.replace(RECORD_RE, ' ');
      for (const m of rest.matchAll(NUMBER_RE)) {
        const n = +m[1];
        const before = rest.slice(Math.max(0, m.index - 16), m.index);
        const after = rest.slice(m.index + m[1].length, m.index + m[1].length + 10);
        if (Number.isInteger(n) && !m[1].includes('.') && n <= 20) continue;
        if (/Note[n]?\s*:?\s*$/.test(before)) continue;
        if (n === 100 && /^\s*(?:%|Prozent)/.test(after)) continue;
        if (/^\s*:\s*50|^\s*zu\s*50/.test(after) && n === 50 || /50\s*(?::|zu)\s*$/.test(before) && n === 50) continue;
        if (numSet.has(n)) continue;
        if (!m[1].includes('.') && factNums.some((f) => Math.abs(f - n) < 1)) continue; // gerundet
        if (/(?:rund|fast|knapp|über|gut|beinahe|gegen|mehr als|weniger als|unter|etwa)\s*$/i.test(before) && factNums.some((f) => Math.abs(f - n) <= Math.max(1, n * 0.06))) continue;
        add('hard', `Die Zahl ${m[1]} steht nicht in den Fakten (auch nichts selbst ausrechnen).`);
      }

      // Behauptungen, die einen Beleg brauchen
      if (/Serienmeister|Rekordmeister/i.test(s) && !/Mehrfach Meister:/.test(F)) add('hard', 'Kein Team wurde mehrfach Meister, "Serienmeister" und "Rekordmeister" sind falsch.');
      if (/ungeschlagen|makellose\w*\s+(?:Bilanz|Weste|Saison)/i.test(s) && !/\b[1-9]\d?-0\b|(?<!["„])ungeschlagen/.test(F)) add('hard', 'Kein Team ist laut Fakten ungeschlagen.');
      if (/\bsieglos/i.test(s) && !/\b0-[1-9]\d?\b|sieglos|noch nie/.test(F)) add('hard', 'Kein Team ist laut Fakten sieglos.');
      for (const [re, key, word] of [[/High-?scorer|Topscorer der Woche/i, 'high', 'Highscorer'], [/Low-?scorer/i, 'low', 'Lowscorer']]) {
        if (!re.test(s)) continue;
        const named = TEAM_NAMES.filter((n) => s.includes(n) || NICK[n] && new RegExp(`\\b${NICK[n]}\\b`).test(s));
        if (o[key]) {
          if (named.length && !named.some((n) => o[key].includes(n)) && !/früher|bisher|schon|zuvor|Mal\b|\dx/i.test(s)) add('hard', `${word} der Woche war ${o[key].join(' und ')}, nicht ${named.join(' oder ')}.`);
        } else if (!re.test(F)) add('hard', `Zum ${word} steht nichts in den Fakten.`);
      }
      if (o.winner && o.loser && !/damals|schon einmal|erst(?:en|es) Duell|Hinspiel|Woche \d/.test(s)) {
        if (new RegExp(`${esc(o.loser)}\\s+(?:gewinnt|siegt|triumphiert|schlägt|besiegt|bezwingt)\\b`).test(s) || new RegExp(`${esc(o.winner)}\\s+(?:verliert|unterliegt)\\b`).test(s)) {
          add('hard', `Gewonnen hat ${o.winner}, verloren hat ${o.loser}.`);
        }
      }
      if (o.records) {
        for (const m of S.matchAll(new RegExp(`(${TEAM_RE})\\s*\\((\\d{1,2}-\\d{1,2})\\)`, 'g'))) {
          const known = o.records[m[1]];
          if (known && !known.includes(m[2])) add('hard', `${m[1]} hat die Bilanz ${known.join(' bzw. ')}, nicht ${m[2]}.`);
        }
      }

      // Managerin oder Manager
      const male = s.match(new RegExp(`\\b(Manager|Boss|Chef|Besitzer|König|Trainer|Coach|General|Architekt|Tabellenführer|Spitzenreiter|Favorit|Aussenseiter|Titelverteidiger)\\s+(?:von\\s+|hinter\\s+|bei\\s+)?(${FEMALE_RE})(?!-)`));
      if (male) add('hard', `${male[2]} hat eine Managerin, also die weibliche Form statt "${male[1]}".`);
      const female = s.match(new RegExp(`\\b(Managerin|Chefin|Besitzerin|Königin|Trainerin|Tabellenführerin|Spitzenreiterin|Favoritin|Aussenseiterin|Titelverteidigerin)\\s+(?:von\\s+|hinter\\s+|bei\\s+)?(${MALE_RE})(?!-)`));
      if (female) add('hard', `${female[2]} hat einen Manager, also die männliche Form statt "${female[1]}".`);
      const his = s.match(new RegExp(`\\b(${FEMALE_RE})\\s+(?:[a-zäöü]+\\s+){0,2}(sein(?:e|en|em|er|es)?)\\b(?!\\s+(?:muss|wird|kann|soll|will|dürfte|könnte))`));
      if (his && his[2] !== 'sein') add('hard', `Zu ${his[1]} gehört "ihr", nicht "${his[2]}".`);
      const rel = s.match(new RegExp(`(${FEMALE_RE}),\\s+(?:der|den|dem|dessen)\\s+[a-zäöü]`));
      if (rel) add('soft', `${rel[1]} hat eine Managerin, der Nebensatz muss mit "die" oder "deren" anschliessen.`);

      // Einzahl und Mehrzahl
      const plural = s.match(new RegExp(`(?<!,\\s)\\b([Dd]ie)\\s+(?:[a-zäöü]+en\\s+)?(Buhaaner|TM06|Hopp Schwiiz|Apukalypse Now)(?!-)\\b`))
        || s.match(/\b(den|bei den|mit den)\s+(Buhaanern)\b/)
        || s.match(new RegExp(`(?<!\\b(?:und|oder|für|gegen|von|bei|mit|wie)\\s|,\\s)(${SINGULAR_RE})\\s+(haben|hatten|sind|waren|werden|müssen|können|gewinnen|verlieren|kassieren|liegen|stehen|feiern|holen|bleiben|dürfen)\\b`));
      if (plural) add('hard', `"${plural[0].trim()}": der Teamname steht in der Einzahl und ohne Artikel.`);

      const nickVerb = s.match(NICK_VERB_RE);
      if (nickVerb) add('hard', `"${nickVerb[0]}": ${nickVerb[1] ? 'dieser Spitzname steht in der Mehrzahl' : 'dieser Spitzname steht in der Einzahl'}.`);

      const cup = s.match(/[A-Za-zÄÖÜäöü-]*(?:[Pp]okal(?!yp)|[Tt]rophäe|[Tt]rophy)[a-zäöü]*|\bCup\b/);
      if (cup) add('hard', `"${cup[0]}": Es gibt keinen Pokal, der Meister bekommt den Champions Ring.`);
      const jargon = s.match(/Kaderstärke\S*|\S*[Pp]rojektion\S*|Erwartungswert\S*|\bChalk\b|Netto-?[Bb]ilanz|Standardabweichung|Snapshot|Datenpunkt/);
      if (jargon) add('soft', `"${jargon[0]}" versteht am Handy niemand, sag es in normalen Worten.`);
      if (o.noOutlook && /(?:nächste|kommende)[rn]? Woche/i.test(s)) add('soft', 'Kein Ausblick auf die nächste Woche.');
      (o.banned || []).forEach((b) => { if (hasPhrase(s, b)) add('soft', `"${b}" stand in letzter Zeit zu oft in den Texten, bitte anders sagen.`); });
    }
  }
  const words = plainRefs(text).split(/\s+/).filter(Boolean).length;
  if (o.words && (words > o.words[1] * 1.35 || words < o.words[0] * 0.65)) issues.push({ level: 'soft', sentence: '', msg: `Der Text hat ${words} Wörter, verlangt sind ${o.words[0]} bis ${o.words[1]}.` });
  if (o.maxSentences) {
    const body = paragraphs.slice(1).flatMap(splitSentences).length;
    if (body > o.maxSentences) issues.push({ level: 'soft', sentence: '', msg: `Nach der Schlagzeile sind höchstens ${o.maxSentences} Sätze erlaubt, es sind ${body}.` });
  }
  return issues;
}

// Letzter Ausweg nach den Überarbeitungen: nachweislich falsche Sätze weglassen statt sie zu
// veröffentlichen. null, wenn danach kein brauchbarer Text übrig bliebe (dann versucht es der nächste Sync).
export function dropSentences(text, issues, headlineFirst = true) {
  const bad = new Set(issues.filter((i) => i.level === 'hard').map((i) => i.sentence));
  if (!bad.size) return text;
  const lines = text.split('\n');
  const first = lines.findIndex((l) => l.trim());
  const kept = lines.map((line, i) => {
    if (!line.trim()) return line;
    const sentences = splitSentences(line);
    if (headlineFirst && i === first) return sentences.some((s) => bad.has(s)) ? null : line;
    return sentences.some((s) => bad.has(s)) ? sentences.filter((s) => !bad.has(s)).join(' ') : line;
  });
  if (kept.includes(null)) return null;
  const out = cleanText(kept.join('\n'));
  const count = (t) => t.split(/\s+/).filter(Boolean).length;
  return count(out) >= count(text) * 0.6 ? out : null;
}

// ==== Sperrliste (Nummer 15) ====
// Bekannte Lieblingsfloskeln zählen ab 2 Texten, beliebige Wortgruppen ab 3.
const WATCH = ['satte', 'satten', 'sattem', 'mickrig', 'müde', 'müden', 'verrott', 'versauer', 'schmor', 'standesgemäss', 'gnadenlos', 'makulatur', 'ausgerechnet', 'förmlich',
  'walzt', 'marschiert', 'demontage', 'demontiert', 'sage und schreibe', 'auf dem papier', 'papierform', 'hielt, was der name', 'nennt man', 'nannte man', 'willkommen im', 'willkommen zu',
  'schweizer uhrwerk', 'schweizer taschenmesser', 'lehrstück', 'mit ansage', 'manchmal muss man', 'liegen gelassen', 'bekanntlich', 'offenbarungseid', 'trostpflaster', 'eiskalt', 'butterbrot'];
const COMMON = new Set(('der die das den dem des ein eine einen einem einer eines und oder aber denn doch nur noch schon auch mit ohne von vom zu zum zur im in am an auf aus bei für gegen über unter nach vor als wie wenn dass weil '
  + 'ist war sind hat hatte haben wird wurde werden sich er sie es ihr ihre ihren ihrer sein seine seinen seiner nicht kein keine so da dann damit dabei hier diese dieser dieses diesem mehr am bis um ja man '
  + 'woche wochen spiel spiele punkt punkte punkten sieg siege niederlage niederlagen bilanz team teams liga saison bank trade trades startaufstellung kader runde draft conference tabelle playoffs platz spieler afc nfc').split(' '));
const tokens = (t) => t.toLowerCase().replace(/[^a-zäöü\-\s]/g, ' . ').split(/\s+/).filter(Boolean);
function hasPhrase(text, phrase) {
  const t = text.toLowerCase();
  const i = t.indexOf(phrase);
  if (i < 0) return false;
  return i === 0 || !/[a-zäöü]/.test(t[i - 1]) || phrase.includes(' ');
}
export function bannedPhrases(recentTexts, facts = '', max = 14) {
  const texts = (recentTexts || []).filter(Boolean).slice(0, 20);
  if (texts.length < 3) return [];
  const df = new Map();
  const bump = (k) => df.set(k, (df.get(k) || 0) + 1);
  const names = TEAM_NAMES.map((n) => n.toLowerCase());
  texts.forEach((t) => {
    WATCH.forEach((w) => { if (hasPhrase(t, w)) bump(w); });
    const seen = new Set();
    const tk = tokens(t);
    for (let n = 3; n <= 4; n++) for (let i = 0; i + n <= tk.length; i++) {
      const g = tk.slice(i, i + n);
      if (g.includes('.') || g.filter((x) => !COMMON.has(x) && x.length > 3).length < 1) continue;
      const k = g.join(' ');
      if (!names.some((nm) => k.includes(nm) || nm.split(' ').some((p) => p.length > 3 && g.includes(p)))) seen.add(k);
    }
    seen.forEach(bump);
  });
  const lowFacts = facts.toLowerCase();
  const list = [...df].filter(([k, c]) => c >= (WATCH.includes(k) ? 2 : 3) && !lowFacts.includes(k)).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
  const out = [];
  list.forEach(([k]) => { if (!out.some((x) => x.includes(k) || k.includes(x))) out.push(k); });
  return out.slice(0, max);
}
// Lieblingsfloskeln, die in genau diesem Text stehen (für die Schlussredaktion, polish.mjs)
export const watchedPhrases = (text) => WATCH.filter((w) => hasPhrase(text, w));
export function banNote(banned) {
  return banned?.length ? `\n\nSPERRLISTE (in den letzten Texten zu oft gebraucht, hier verboten, auch abgewandelt): ${banned.map((b) => `"${b}"`).join(', ')}.` : '';
}

// ==== Textformen (Nummer 12) und Längen (Nummer 13) ====
const FORMS = {
  krimi: 'REPORTAGE EINES KRIMIS: baue Spannung auf, halte sie über mehrere Absätze und löse sie erst im letzten Absatz auf.',
  reportage: 'GROSSE REPORTAGE: szenischer Einstieg, Höhepunkt, Nachklang. Wie die Titelgeschichte am Tag danach.',
  ticker: 'LIVETICKER: 4 bis 6 Einträge, jeder ein eigener Absatz, jeder beginnt mit einem Stichwort und Doppelpunkt ("Anpfiff:", "Mitte der Woche:", "Kurz vor Schluss:", "Abpfiff:"). Keine Uhrzeiten, keine Wochentage und keine Führungswechsel, die nicht in den Fakten stehen. Was du nicht weisst, kommentiert der Ticker als Meinung.',
  urteil: 'GERICHTSURTEIL: beginnt mit "Im Namen der Liga". Absätze "Anklage:", "Beweislage:", "Urteil:". Strafe frei erfunden und klar als Scherz erkennbar.',
  zeugnis: 'SCHULZEUGNIS: 3 bis 4 Fächer, je ein Absatz im Muster "Fach: Note X. Begründung", mit ganzen Schweizer Noten von 1 (schlecht) bis 6 (sehr gut). Beide Teams kommen vor. Letzter Absatz "Bemerkung:".',
  fahndung: 'FAHNDUNGSPLAKAT: Absätze "Gesucht:", "Tatvorwurf:", "Besondere Kennzeichen:", "Belohnung:". Gesucht wird ein Spieler oder eine Mannschaftsleistung, nie eine reale Person aus der Liga.',
  todesanzeige: 'TODESANZEIGE FÜR DIE SERIE: die gerissene Serie wird betrauert, feierlich und mit schwarzem Humor. Betrauert wird nur die Serie, nie ein Mensch.',
  kleinanzeige: 'KLEINANZEIGE: der Bankspieler aus den Fakten wird inseriert ("Günstig abzugeben:", "Zustand:", "Abholung:"), dazwischen erfährt man, wie das Spiel ausging.'
};
const SHORT_FORMS = {
  todesanzeige: 'Todesanzeige für die gerissene Serie in zwei Sätzen, betrauert wird nur die Serie.',
  kleinanzeige: 'Kleinanzeige für den Bankspieler aus den Fakten in zwei Sätzen.',
  urteil: 'Gerichtsurteil in zwei Sätzen: Schuldspruch und Strafe.',
  fahndung: 'Vermisstenanzeige für die Gegenwehr des Verlierers in zwei Sätzen.',
  telegramm: 'Eiltelegramm an den Verlierer in zwei Sätzen.',
  grabrede: 'Kürzeste Trauerrede der Liga in zwei Sätzen, betrauert wird nur die Leistung.'
};
const isTitleGame = (g) => g.playoffTier === 'WINNERS_BRACKET';
export function lengthOf(game) {
  const margin = Math.abs(game.homeScore - game.awayScore);
  if (margin <= 5 || isTitleGame(game)) return 'long';
  return margin >= 50 ? 'short' : 'normal';
}
export const LENGTH_RULES = {
  long: { words: [160, 210], text: 'LÄNGE: 160 bis 200 Wörter in 4 bis 6 kurzen Absätzen. Das Spiel hat die grosse Bühne verdient.' },
  normal: { words: [80, 135], text: 'LÄNGE: 80 bis 130 Wörter in 3 bis 5 kurzen Absätzen.' },
  short: { words: [20, 65], maxSentences: 2, text: 'LÄNGE: Nach der Schlagzeile genau ZWEI Sätze, böse und trocken, jeder als eigener Absatz. Mehr hat diese Klatsche nicht verdient.' }
};
function hash(str) { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

// Jedes Spiel der Woche bekommt eine andere Form, abhängig nur von Woche und Paarung, damit ein
// zweiter Lauf dieselbe Wahl trifft. taken = Formen, die in dieser Woche schon vergeben sind.
export function assignForms(games, keyOf, taken = []) {
  const used = new Set(taken);
  const out = {};
  const rank = { long: 0, short: 1, normal: 2 };
  games.slice().sort((a, b) => rank[lengthOf(a)] - rank[lengthOf(b)] || keyOf(a).localeCompare(keyOf(b))).forEach((g) => {
    const len = lengthOf(g);
    const special = [g.endedStreak && 'todesanzeige', g.loserBenchRegret && 'kleinanzeige'].filter(Boolean);
    let pool;
    if (isTitleGame(g)) pool = ['reportage', 'krimi'];
    else if (len === 'long') pool = ['krimi', 'ticker', 'reportage'];
    else pool = [...special, ...Object.keys(len === 'short' ? SHORT_FORMS : FORMS).filter((f) => !['krimi', 'reportage', 'todesanzeige', 'kleinanzeige'].includes(f)).sort((a, b) => hash(keyOf(g) + a) - hash(keyOf(g) + b)), ...(len === 'short' ? [] : ['reportage'])];
    const form = pool.find((f) => !used.has(f)) || pool[0];
    used.add(form);
    out[keyOf(g)] = form;
  });
  return out;
}
export function formNote(form, length) {
  const text = length === 'short' ? SHORT_FORMS[form] || FORMS[form] : FORMS[form];
  return `TEXTFORM (verbindlich): ${text}\n${LENGTH_RULES[length].text}`;
}

// ==== Zahl des Spiels (Nummer 25) ====
// Kommt direkt aus den Daten, nie aus dem Text von Claude.
export function numberOfGame(game) {
  const f = (x) => Number(x).toFixed(1);
  const margin = Math.abs(game.homeScore - game.awayScore);
  if (margin === 0) return { value: f(game.homeScore), label: 'Punkte für beide' };
  if (margin <= 5) return { value: f(margin), label: margin === 1 ? 'Punkt Vorsprung' : 'Punkte Vorsprung' };
  const r = game.loserBenchRegret;
  if (r?.wouldHaveWon) return { value: f(r.benchPlayer.points), label: `Punkte von ${r.benchPlayer.name} auf der Bank` };
  if (game.endedStreak) return { value: String(game.endedStreak.length), label: `${game.endedStreak.type === 'WIN' ? 'Siege' : 'Niederlagen'} in Serie, jetzt ist Schluss` };
  if (margin >= 50) return { value: f(margin), label: 'Punkte Unterschied' };
  if (game.standout?.points >= 30) return { value: f(game.standout.points), label: `Punkte von ${game.standout.name}` };
  return { value: f(margin), label: 'Punkte Vorsprung' };
}

// ==== Running Gags (Nummer 17) ====
// data/running-gags.json: { teams: { "<Team>": [{ gag, weeks: [..] }] } }. weeks = Wochen, in denen er vorkam.
const GAG_FILE = 'running-gags.json';
const GAG_PAUSE = 2;
const GAGS_PER_TEAM = 8;
export async function loadGags() {
  const store = await readJsonSafe(GAG_FILE, { teams: {} });
  store.teams = store.teams || {};
  return store;
}
export async function saveGags(store) { await writeJson(GAG_FILE, { lastUpdated: nowIso(), teams: store.teams }); }
export function offerGags(store, teams, week, max = 2) {
  const all = teams.flatMap((team) => (store.teams[team] || []).map((g) => ({ team, g, last: Math.max(...g.weeks) })))
    .filter((x) => Math.min(...x.g.weeks) < week && x.last < week - GAG_PAUSE + 1 && !x.g.weeks.includes(week))
    .sort((a, b) => a.last - b.last);
  const out = [];
  all.forEach((x) => { if (out.length < max && !out.some((y) => y.team === x.team)) out.push(x); });
  return out;
}
export function gagsNote(offered) {
  const list = offered.map((x, i) => `G${i + 1} (${x.team}, zuletzt Woche ${x.last}): ${x.g.gag}`);
  return `\n\nRUNNING GAGS: ${list.length ? `Das haben wir früher schon erzählt. Wenn es passt, spiel auf höchstens EINEN davon an und dreh ihn weiter, nie bloss wiederholen. Passt keiner, lass es.\n${list.join('\n')}\n` : 'Für diese Teams gibt es gerade keinen passenden.\n'}`
    + `Danach darfst du ganz am Ende, nach einer Leerzeile, höchstens EINE Zeile für unser Notizbuch schreiben (wird nicht veröffentlicht), nur aus belegten Fakten, höchstens 25 Wörter:\n${list.length ? 'MERKEN: G1 | weitergedrehte Fassung (wenn du einen Gag benutzt hast, mit seiner Nummer)\n' : ''}MERKEN: Teamname | neuer Gag, der später wieder auftauchen könnte`;
}
export function splitNotes(text) {
  const notes = [];
  const body = String(text).split('\n').filter((l) => {
    const m = l.match(/^\s*\**MERKEN\**:\s*(.+)$/i);
    if (m) notes.push(m[1].trim());
    return !m;
  }).join('\n').trim();
  return { body, notes };
}
export function rememberGags(store, notes, offered, teams, week, facts) {
  let changed = false;
  notes.slice(0, 1).forEach((n) => {
    const [who, ...restParts] = n.split('|');
    const gag = cleanText(restParts.join('|'));
    if (!gag || gag.length > 220 || findIssues(gag, facts).some((i) => i.level === 'hard')) return;
    const ref = who.trim().match(/^G(\d)$/i);
    if (ref) {
      const x = offered[+ref[1] - 1];
      if (!x) return;
      x.g.gag = gag; x.g.weeks.push(week); changed = true;
      return;
    }
    const team = teams.find((t) => t === who.trim());
    if (!team) return;
    const list = (store.teams[team] = store.teams[team] || []);
    list.push({ gag, weeks: [week] });
    list.sort((a, b) => Math.max(...b.weeks) - Math.max(...a.weeks));
    list.length = Math.min(list.length, GAGS_PER_TEAM);
    changed = true;
  });
  return changed;
}

// ==== Nachbewertungen (Nummer 16) ====
// Urteil eines Transfers in drei Klassen. Nur wenn es kippt oder der Spieler ein Spiel entschieden hat,
// lohnt sich bei Claims und Pickups eine neue Bewertung.
export function verdictOf(net) { return net > 10 ? 'gut' : net < -10 ? 'schlecht' : 'offen'; }

// Wochen, in denen ein geholter Spieler das Spiel entschieden hat: gestartet, mindestens 15 Punkte, und
// ohne sein Plus gegenüber dem abgegebenen Spieler hätte das Team verloren.
export function decisiveWeeks(side, fromWeek, toWeek, lineups, scoreboard, ptsOf) {
  const out = [];
  for (let wk = fromWeek; wk <= toWeek; wk++) {
    const game = (scoreboard || []).find((w) => w.week === wk)?.games.find((g) => g.homeId === side.teamId || g.awayId === side.teamId);
    if (!game || (game.winner !== 'HOME' && game.winner !== 'AWAY')) continue;
    const won = (game.winner === 'HOME') === (game.homeId === side.teamId);
    if (!won) continue;
    const margin = Math.abs(game.homeScore - game.awayScore);
    const dropped = Math.max(0, ...side.lostIds.map((p) => ptsOf(p, wk) || 0));
    side.gainedIds.forEach((pid) => {
      const lu = lineups.weeks[wk]?.[pid];
      if (lu && lu[0] === side.teamId && lu[1] === 1 && lu[2] >= 15 && lu[2] - dropped > margin) {
        out.push({ week: wk, pid, points: lu[2], margin, opponent: game.homeId === side.teamId ? game.awayName : game.homeName });
      }
    });
  }
  return out;
}
