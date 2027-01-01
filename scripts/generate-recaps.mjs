// Lässt Claude für jedes abgeschlossene Spiel einen kurzen, reisserischen Recap
// im Stil des Saison-Ausblicks schreiben. Läuft nur, wenn ANTHROPIC_API_KEY gesetzt
// ist – ohne Key wird dieser Schritt übersprungen, der restliche Sync läuft normal weiter.
import { teamRulesNote, cleanText, splitHeadline, findIssues, dropSentences, bannedPhrases, banNote, assignForms, formNote, lengthOf, LENGTH_RULES,
  numberOfGame, loadGags, saveGags, offerGags, gagsNote, splitNotes, rememberGags, plainRefs } from './text-tools.mjs';
import { loadArticles, refsForGame, refsForWeek, refsNote, refFacts, refIssues, applyRefs } from './article-refs.mjs';

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = 'claude-sonnet-5';

const SYSTEM_PROMPT = `Du schreibst extrem reisserische und dramatische Spiel-Recaps (auf Deutsch) für die "Swiss League", eine private Fantasy-Football-Liga. Stil: wie ein Sport-Kommentator, der jedes Spiel als DAS Ereignis der Woche inszeniert – Superlative, Spannungsbogen, ruhig übertreiben. Dem Spiel ist jeweils eine TEXTFORM und eine LÄNGE zugeteilt, beide sind verbindlich. Sei dabei frech, scharfzüngig und schadenfroh: scheu dich nicht vor Spott und Sarkasmus, mit einem Lacher oder einer bissigen Pointe zum Schluss. Der Spott zielt IMMER auf Fantasy-Entscheidungen und -Leistungen (schlechte Bank-Aufstellung, enttäuschender Star, sich selbst besiegendes Team) – niemals auf die realen Personen dahinter persönlich.

WICHTIGSTE REGEL FÜR DIE FORM: Der Text muss sich wie EIN einziger, zusammenhängender Gedanke lesen – nicht wie eine Liste abgehakter Fakten. Du bekommst oft mehr Fakten mitgeliefert, als reinpassen: wähle die 1-2 stärksten aus, die zusammen EINE Pointe ergeben, und lass den Rest weg. Verbinde sie mit echten Übergängen und Kausalität ("deshalb", "obwohl", "und dann") statt mit Satz-für-Satz-Aneinanderreihung ("Fakt A. Fakt B. Fakt C."). Wenn zwei Fakten nicht organisch zueinander passen, nimm nur den stärkeren. Auch in Formen mit festen Absätzen (Ticker, Zeugnis, Urteil) führt alles auf dieselbe Pointe zu.

So gehst du mit den mitgelieferten Fakten um, gruppiert nach Wirkung:
- Grosse Dramatik/Übertreibung: Standout-Leistung, Kollaps/Comeback, Team-Storyline (Imperium/Dynastie/Erster Sieg/makellose Bilanz), Playoff-Kontext im Gewinner-Bracket. Hier darfst du richtig theatralisch werden, bildhafte Vergleiche einbauen ("legte los wie X").
- Schadenfreude/Sarkasmus: Bank-Reue, Waiver-Wire-Karma, Pechvogel der Woche, Hässlicher Sieg, schmeichelhafte oder ungerechte Bilanz, Draft-Reue/Schnäppchen, Playoff-Rennen (eliminierte Teams mit süffisantem Mitleid, Teams unter Druck ernst), Toilet-Bowl-Kontext (Humor dreht sich um: es geht nur darum, NICHT Letzter zu werden).
- Wiederkehrender Insider-Gag: Spitzname fürs Spiel (nur wenn er sich natürlich einflechten lässt, nie als Einstieg und nie erklären, dass das Spiel so heisst), Saison-Persönlichkeit ("mal wieder", "wie erwartet").
- Vorsichtig formulieren (Näherung, keine erfundene Präzision): alles auf Basis unserer Zwischenstände (Kollaps/Comeback, Frühstarter/Spätzünder, Zittersieg, Monday-Night-Rettung, Dauerhafter Nervenkrieg) – Dramatik ja, aber keine erfundenen exakten Zeitpunkte oder Spielzüge. Vermeide dabei technische Begriffe wie "Snapshot" oder "Datenpunkt" – das ist ein Football-Recap, kein Analytics-Report, sprich stattdessen von "Zwischenstand", "im Wochenverlauf" oder Ähnlichem.
- Kein Ausblick auf die nächste Woche. Der Schluss gehört der Pointe dieses Spiels.

Nutze nur die im Kontext gegebenen Fakten, erfinde keine Spieler-Stats oder Ereignisse, die nicht gegeben sind. Erfinde insbesondere KEINE Zeitangaben, die nicht gegeben sind – ein erwartetes Ergebnis bezieht sich nur auf DIESES eine Spiel/diese Woche, niemals auf "vor der Saison"/"schon beim Draft" o.ä., ausser das steht explizit so im Fakt.

FORM (exakt einhalten):
Zeile 1: Schlagzeile nur für dieses Spiel (höchstens 8 Wörter, OHNE Anführungszeichen, OHNE Punkt am Ende). Sie nennt die eine Geschichte des Spiels, nicht den zugeteilten Spitznamen und nicht bloss das Resultat.
Dann eine Leerzeile.
Danach der Text in kurzen Absätzen (je 1 bis 3 Sätze), getrennt durch Leerzeilen. Der erste Absatz ist EIN Satz, der allein verrät, wer gewonnen hat und warum das eine Geschichte ist (er erscheint fett). Das Resultat steht einmal im Text.
Keine Einleitung wie "Hier ist der Recap".`;

// Hinweis, der bei einem Wiederholversuch an den Prompt angehängt wird, wenn die vorige Antwort
// bei max_tokens abgeschnitten wurde. Das Token-Limit selbst bleibt gleich - Claude soll den Text
// so kürzen, dass er vollständig innerhalb des Limits Platz hat.
const SHORTER_RETRY_HINTS = [
  'WICHTIG: Dein vorheriger Versuch war zu lang und wurde mittendrin abgeschnitten. Schreib den Text deshalb spürbar kürzer (etwa ein Drittel weniger) und bring ihn vollständig zu Ende - lieber eine Storyline weniger als ein abgebrochener Satz. Das geforderte Format bleibt unverändert.',
  'WICHTIG: Auch der zweite Versuch war zu lang und wurde abgeschnitten. Schreib jetzt nur noch etwa HALB so viel wie sonst, beschränk dich auf das Allerwichtigste und schliess den Text sauber ab. Das geforderte Format bleibt unverändert.'
];

// Ab diesem max_tokens-Wert wird gestreamt (Saison-Rückblicke): ohne Streaming kommen die HTTP-
// Header erst, wenn die komplette Antwort fertig ist - bei sehr langen Texten kann das Nodes
// Standard-Header-Timeout (5 Min.) reissen. Mit Streaming fliessen die Daten sofort.
const STREAM_FROM_TOKENS = 8000;

async function requestClaudeStream(userPrompt, systemPrompt, maxTokens) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      stream: true,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '');
    throw new Error(`Claude-API-Fehler (${res.status}): ${text}`);
  }
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let stopReason = null;
  const handle = (line) => {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload) return;
    let ev;
    try { ev = JSON.parse(payload); } catch { return; }
    if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') text += ev.delta.text;
    else if (ev.type === 'message_delta' && ev.delta?.stop_reason) stopReason = ev.delta.stop_reason;
    else if (ev.type === 'error') throw new Error(`Claude-Stream-Fehler: ${JSON.stringify(ev.error)}`);
  };
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      handle(buffer.slice(0, idx).replace(/\r$/, ''));
      buffer = buffer.slice(idx + 1);
    }
  }
  if (buffer) handle(buffer);
  return { text: text.trim(), stopReason };
}

async function requestClaude(userPrompt, systemPrompt, maxTokens) {
  if (maxTokens >= STREAM_FROM_TOKENS) return requestClaudeStream(userPrompt, systemPrompt, maxTokens);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Claude-API-Fehler (${res.status}): ${text}`);
  }
  const data = await res.json();
  // Bei aktiviertem Extended Thinking steht vor dem eigentlichen Text oft ein
  // "thinking"-Block an content[0] – nur content[0].text zu nehmen liefert dann fälschlich
  // leeren Text, obwohl die Antwort da ist. Alle "text"-Blöcke zusammenfügen ist robust
  // dagegen, unabhängig davon, ob/wie viele Nicht-Text-Blöcke davor stehen.
  const text = (data.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
  return { text, stopReason: data.stop_reason };
}

// ==== Grundregel für ALLE automatisch geschriebenen Texte (Wunsch von Andi, 30.12.2026) ====
// Fakten nie erfinden, Geschichten gern ausschmücken, jeder Text anders, immer reisserisch. Wird in
// callClaude() an jeden System-Prompt angehängt und gilt damit automatisch auch für neue Textarten.
export const STORY_RULE = `GRUNDREGEL (geht bei Widersprüchen allen anderen Stilvorgaben vor):
1. NICHTS ERFINDEN. Alles Nachprüfbare muss in den gelieferten Fakten stehen: Ergebnisse, Punkte, Bilanzen, Serien, Tabellenplätze, Titel und frühere Saisons, Rekorde, direkte Duelle, Favoritenrolle, Aufstellungen, Transfers, Verletzungen, Zitate, Ereignisse und Gründe. Das gilt auch für Schlagzeilen und Beinamen: "Serienmeister", "Dauerrivale", "Angstgegner", "ungeschlagen" oder "Rekord" nur, wenn ein Fakt es belegt. Fehlt dir eine Angabe, lass sie weg. Übernimm Zahlen genau so, wie sie in den Fakten stehen, und rechne nichts selbst aus, auch keine Differenzen und Summen. Prüfe vor dem Abgeben jede Zahl, jede Serie und jede Rolle für jedes erwähnte Team.
2. AUSSCHMÜCKEN IST ERWÜNSCHT. Rund um die Fakten darfst du frei fabulieren, solange klar ist, dass es Bild und Meinung ist: Vergleiche, Metaphern, Übertreibungen, Spott, Stimmungsbilder, Vorahnungen. Erlaubt: "zittert sich ins Finale wie ein Seiltänzer im Föhnsturm". Verboten: ein erfundenes Ereignis, das man für wahr halten könnte.
3. JEDER TEXT ANDERS. Wechsle Einstieg, Satzbau, Bildwelt, Aufbau und Schlusspointe. Keine Standardfloskeln, keine Schablone.
4. IMMER REISSERISCH: grosse Boulevard-Schlagzeilen-Sprache, Tempo, Drama, Biss.`;

// Erzählideen, die reihum mitgegeben werden (Start zufällig), damit in einem Lauf nicht zwei Texte
// hintereinander gleich gebaut sind. Nur Stil, nie Inhalt.
export const STORY_ANGLES = [
  'Kriminalfall: wer ist Täter, wer Opfer, was ist das Beweisstück',
  'Heldenepos mit viel Pathos und tiefem Fall',
  'Theaterabend mit Akten, Auftritt und Abgang',
  'Live-Kommentar mit überschlagender Stimme und kurzen, atemlosen Sätzen',
  'Gerichtsverhandlung mit Anklage und Urteil',
  'Wetterbericht: Sturmwarnung, Tiefdruckgebiet, Lawinengefahr',
  'Küche: Rezept, angebrannte Pfanne, bitterer Nachgeschmack',
  'Wilder Westen: Duell, Staub, rauchende Colts',
  'Seifenoper mit Verrat, Tränen und Cliffhanger',
  'Bergdrama: Gipfelsturm, dünne Luft, Absturz',
  'Einstieg mit der bittersten Zahl, von dort die Geschichte aufrollen',
  'Einstieg mit einer frechen Frage, die der Text am Ende beantwortet'
];
let angleIndex = Math.floor(Math.random() * STORY_ANGLES.length);
export function nextStoryAngle() {
  angleIndex = (angleIndex + 1) % STORY_ANGLES.length;
  return `ERZÄHLIDEE FÜR DIESEN TEXT (nur Tonfall und Bildwelt, dosiert einsetzen; Format und Fakten bleiben verbindlich): ${STORY_ANGLES[angleIndex]}.`;
}

// Anfänge der letzten Texte derselben Art mitgeben, damit der neue anders einsteigt.
export function avoidRepeatsNote(texts) {
  const openings = (texts || []).filter(Boolean).map((t) => `- ${t.replace(/\s+/g, ' ').slice(0, 160)}`);
  if (!openings.length) return '';
  return '\n\nSo begannen die letzten Texte. Steig anders ein und wiederhole weder Schlagzeilen-Muster noch Bilder daraus. Das sind KEINE Fakten für den neuen Text:\n' + openings.join('\n');
}
const lastWeekTexts = (byWeek, field) => Object.values(byWeek || {})
  .sort((a, b) => b.week - a.week).slice(0, 12).map((e) => `${e.headline}\n\n${e[field]}`);

// Bis zu 3 Versuche: wird eine Antwort bei max_tokens abgeschnitten (z.B. "...als wäre das nic"),
// darf sie nicht als fertiger Text gecacht werden, sonst bliebe das Bruchstück für immer stehen.
// Statt dann aufzugeben (so fiel am 1.12.2026 der komplette Wochenüberblick für Woche 12 aus),
// wird mit demselben Limit neu angefragt - mit der ausdrücklichen Bitte, kürzer zu schreiben.
async function requestComplete(userPrompt, systemPrompt, maxTokens) {
  for (let attempt = 0; attempt <= SHORTER_RETRY_HINTS.length; attempt++) {
    const prompt = attempt === 0 ? userPrompt : userPrompt + '\n\n' + SHORTER_RETRY_HINTS[attempt - 1];
    const { text, stopReason } = await requestClaude(prompt, systemPrompt, maxTokens);
    if (stopReason === 'max_tokens') {
      console.warn(`Claude-Antwort bei max_tokens (${maxTokens}) abgeschnitten (Versuch ${attempt + 1}) - neuer, kürzerer Versuch…`);
      continue;
    }
    if (!text) {
      throw new Error(`Claude-Antwort war leer (stop_reason: ${stopReason || '?'})`);
    }
    if (attempt > 0) console.log(`Kürzerer Versuch ${attempt + 1} passte ins Limit.`);
    return text;
  }
  throw new Error(`Claude-Antwort wurde auch nach ${SHORTER_RETRY_HINTS.length + 1} Versuchen bei max_tokens abgeschnitten (${maxTokens} Tokens reichten nicht)`);
}

/**
 * Schreibt einen Text und prüft ihn gegen seine Fakten (findIssues in text-tools.mjs). Stimmt etwas
 * nicht, muss Claude genau diese Stellen verbessern. Nach zwei Runden werden nachweislich falsche
 * Sätze gestrichen. Geht auch das nicht, wirft die Funktion, und der nächste Sync versucht es neu.
 * @param {string} basePrompt - Fakten + Aufgabe. NUR hier stehende Zahlen gelten als belegt.
 * @param {Object} o
 * @param {string[]} [o.recent] - letzte Texte derselben Art (Einstiege und Floskeln meiden), keine Fakten.
 * @param {string} [o.facts] - Fakten für die Prüfung, falls basePrompt noch Anweisungen mit Zahlen enthält.
 * @param {Object} [o.checks] - Zusatzangaben für findIssues().
 * @param {string|null} [o.angle] - Erzählidee, null = keine (z.B. bei fester Textform).
 * @param {boolean} [o.headline] - beginnt der Text mit einer Schlagzeile?
 * @param {Object|null} [o.refs] - ältere Artikel zum Verlinken (refsFor...() in article-refs.mjs).
 * @param {Function} [o.onNotes] - bekommt die MERKEN-Zeilen für die Running Gags.
 */
const MAX_CORRECTIONS = 2;
export async function callClaude(basePrompt, baseSystemPrompt = SYSTEM_PROMPT, maxTokens = 600, o = {}) {
  const systemPrompt = [baseSystemPrompt, STORY_RULE, teamRulesNote(`${basePrompt}\n${refFacts(o.refs)}`)].join('\n\n');
  const recent = (o.recent || []).map(plainRefs);
  const banned = bannedPhrases(recent, basePrompt);
  const angle = o.angle === null ? '' : '\n\n' + (o.angle || nextStoryAngle());
  const userPrompt = basePrompt + refsNote(o.refs) + avoidRepeatsNote(recent.slice(0, 6)) + banNote(banned) + angle;
  const facts = [o.facts || basePrompt, refFacts(o.refs)].filter(Boolean).join('\n');
  const checks = { ...o.checks, banned };
  const read = (raw) => {
    const { body, notes } = splitNotes(raw);
    const text = cleanText(body);
    // In der Schlagzeile hat ein Verweis nichts verloren, sie steht auch in Listen und Suche.
    return { text: o.headline ? text.replace(/^.*/, plainRefs) : text, notes: notes.map(plainRefs) };
  };

  // Ohne sauber getrennte Schlagzeile ist auch ein sonst fehlerfreier Text unbrauchbar.
  const check = (text) => {
    const list = findIssues(text, facts, checks);
    list.push(...refIssues(text, o.refs));
    if (o.headline) {
      try { splitHeadline(text); } catch { list.push({ level: 'hard', sentence: '', msg: 'Das Format stimmt nicht: zuerst nur die Schlagzeile, dann eine Leerzeile, dann der Text.' }); }
    }
    return list;
  };

  let draft = read(await requestComplete(userPrompt, systemPrompt, maxTokens));
  const notes = draft.notes;
  let issues = check(draft.text);
  for (let round = 1; round <= MAX_CORRECTIONS && issues.length; round++) {
    // Reine Stilfragen sind eine Runde wert, mehr nicht.
    if (round > 1 && !issues.some((i) => i.level === 'hard')) break;
    console.log(`Textprüfung, Runde ${round}: ${issues.map((i) => i.msg).join(' | ')}`);
    const list = issues.map((i) => `- ${i.sentence ? `«${i.sentence}»: ` : ''}${i.msg}`).join('\n');
    const fix = `${basePrompt}${refsNote(o.refs)}\n\nDEIN ENTWURF:\n${draft.text}\n\nEINE PRÜFUNG HAT DIESE FEHLER GEFUNDEN:\n${list}\n\nSchreib den ganzen Text noch einmal im selben Format. Ändere nur die beanstandeten Stellen und lass alles andere Wort für Wort stehen. Fehlt für eine Aussage der Beleg, streich sie. Keine Erklärung, keine MERKEN-Zeile.`;
    let next;
    try {
      next = read(await requestComplete(fix, systemPrompt, maxTokens));
    } catch (e) {
      console.warn('Überarbeitung fehlgeschlagen, es bleibt beim letzten Entwurf:', e.message);
      break;
    }
    const nextIssues = check(next.text);
    const weight = (list) => list.filter((i) => i.level === 'hard').length * 100 + list.length;
    if (weight(nextIssues) <= weight(issues)) { draft = next; issues = nextIssues; }
  }
  if (issues.some((i) => i.level === 'hard')) {
    const cut = dropSentences(draft.text, issues, !!o.headline);
    if (!cut) throw new Error(`Text hat die Faktenprüfung nicht bestanden: ${issues.filter((i) => i.level === 'hard').map((i) => i.msg).join(' | ')}`);
    console.warn(`Textprüfung: ${issues.filter((i) => i.level === 'hard').length} unbelegte Stelle(n) gestrichen.`);
    draft.text = cut;
  }
  if (notes.length && o.onNotes) o.onNotes(notes);
  return applyRefs(draft.text, o.refs);
}

const WEEK_SYSTEM_PROMPT = `Du schreibst den WOCHENÜBERBLICK für die "Swiss League", eine private Fantasy-Football-Liga – im Stil einer reisserischen Sport-Boulevard-Zeitung (wie die Titelseite einer Boulevard-Sportredaktion): grosse Schlagzeilen-Sprache, zugespitzt, aber unterhaltsam statt gemein. Du bekommst alle Spiele der Woche mit ihren wichtigsten Fakten – daraus bastelst du EINEN zusammenhängenden Überblick über den gesamten Spieltag, keine Aneinanderreihung von Einzelrecaps.

FORM (exakt einhalten):
Zeile 1: Eine einzige, knackige Schlagzeile (maximal 8 Wörter, reisserisch, OHNE Anführungszeichen, OHNE Punkt am Ende) – wie eine Boulevard-Titelseite, fasst die auffälligste Geschichte der Woche zusammen.
Dann eine Leerzeile.
Danach 5-7 Sätze Fliesstext in 3 bis 4 kurzen Absätzen, getrennt durch Leerzeilen (der erste Absatz ist EIN Satz und erscheint fett), der die Woche als Ganzes erzählt: wähle 4-5 der interessantesten Geschichten aus den gelieferten Spielen aus (grösster Aussenseiter-Sieg/Upset, beeindruckendste Einzelleistung, dramatischster Kollaps oder knappste Partie, grösste Bank-Fehlentscheidung, auffälligste Team-Storyline) und verwebe sie zu EINEM Erzählbogen mit echten Übergängen, nicht Spiel-für-Spiel abgehakt. Bei wenigen Spielen pro Woche deckt das oft schon alle ab – nur bei wirklich unspektakulären Partien darfst du eine weglassen, statt sie krampfhaft einzubauen.

Stil: frech, schadenfroh, mit Sport-Boulevard-Schlagzeilen-Vokabular ("Drama", "Sensation", "Blamage", "Show"), Spott zielt immer auf Fantasy-Entscheidungen, nie persönlich auf die realen Menschen dahinter. Nutze nur die gelieferten Fakten, erfinde nichts - das gilt ausdrücklich auch für pauschale Saison-Charakterisierungen eines Teams ("eine Saison voller Kantersiege", "bisher dominant", "seit Wochen stark"): jedes Spiel kommt mit der echten Saison-Bilanz (Siege-Niederlagen) - widerspricht eine solche Formulierung dieser Bilanz (z.B. "voller Siege" bei einem Team mit nur 1 Sieg), schreib sie NICHT. Vermeide technische Begriffe wie "Snapshot" oder "Datenpunkt" – sprich stattdessen von "Zwischenstand" oder "im Wochenverlauf". Schreib NUR Schlagzeile + Leerzeile + Fliesstext, keine weitere Einleitung, keine zusätzliche Überschrift wie "Wochenüberblick:".

Schlusssatz: falls du den Text mit einer Art Fazit/Moral abschliesst, wähle sie aus der STÄRKSTEN Geschichte DIESER Woche – nicht automatisch die Bank-Fehlentscheidung, auch wenn eine vorkommt. Variiere das Thema des Schlusssatzes von Woche zu Woche (z.B. Aussenseiter-Sieg, Papierform-Blamage, Comeback, Serie/Tabellensituation) statt immer wieder "Bank im Griff haben"/"Checkt eure Bank" o.ä. – das kam in mehreren aufeinanderfolgenden Wochen vor und wirkt dadurch wie eine Floskel statt wie ein auf DIESE Woche zugeschnittenes Fazit.`;

// Deterministischer Pseudo-Zufall aus einem String-Seed (kein echter Zufall nötig – soll bei
// wiederholten Läufen mit denselben Daten dieselbe Auswahl treffen). Liefert eine gemischte Kopie
// von items, aus der der Aufrufer die ersten `count` nimmt.
function seededShuffle(items, seedStr) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Playoff-Einordnung eines Spiels (Wochen 16+17) für alle Prompts. ESPN markiert die Titelspiele mit
// WINNERS_BRACKET, das Spiel um Platz 3 mit WINNERS_CONSOLATION_LADDER und die Platzierungsspiele der
// übrigen Teams mit LOSERS_CONSOLATION_LADDER.
export function playoffContextText(game) {
  if (game.playoffTier === 'WINNERS_BRACKET') {
    return game.week >= 17
      ? 'Playoff-Kontext: Das ist das FINALE, der Sieger ist Meister.'
      : 'Playoff-Kontext: Das ist ein HALBFINALE, der Sieger zieht ins Finale in Woche 17 ein, der Verlierer spielt um Platz 3.';
  }
  if (game.playoffTier === 'WINNERS_CONSOLATION_LADDER') return 'Playoff-Kontext: Das ist das Spiel um Platz 3.';
  if (game.playoffTier) return 'Playoff-Kontext: Das ist ein Platzierungsspiel der Consolation Bracket (Plätze 5-10), beide Teams haben die Playoffs verpasst und können nicht mehr Meister werden.';
  return '';
}
// Bisherige Meister fest vorgeben: ohne diesen Fakt nannte die Vorschau auf Woche 17 Buhaaner frei
// erfunden "Serienmeister", obwohl das Team noch nie einen Titel geholt hat.
export function championsNote(champions) {
  if (!champions?.length) return 'Titel: Zu früheren Meisterschaften liegen keine Angaben vor, schreib nichts über Titel früherer Saisons.\n';
  const counts = {};
  champions.forEach((c) => { counts[c.team] = (counts[c.team] || 0) + 1; });
  const multi = Object.keys(counts).filter((t) => counts[t] > 1);
  return `Bisherige Meister der Liga (Stand vor dieser Saison): ${champions.map((c) => `${c.team} (${c.year})`).join(', ')}. Alle anderen Teams haben noch NIE einen Titel geholt. `
    + (multi.length ? `Mehrfach Meister: ${multi.map((t) => `${t} (${counts[t]} Titel)`).join(', ')}. ` : 'Kein Team wurde bisher mehr als einmal Meister. ')
    + 'Nenne Teams nur dann Meister, Titelverteidiger, Serien- oder Rekordmeister, wenn das hier so steht.\n';
}
const PLAYOFF_WEEK_NOTE = 'WICHTIG: Die reguläre Saison ist seit Woche 15 vorbei, jetzt sind PLAYOFFS. Stell die Titelspiele (Halbfinale bzw. Finale) in den Mittelpunkt und auch in die Schlagzeile, die Platzierungsspiele nur am Rand. Schreib nicht so, als liefe die reguläre Saison, das Playoff-Rennen oder der Kampf um Tabellenplätze noch. Bilanzen und Tabellenplätze stammen aus der regulären Saison.\n';

// ==== Playoff-Chancen in den Texten (Wunsch von Andi, 22.12.2026) ====
// Bis Woche 9 kommen die Playoffs "immer wieder mal" vor, abwechselnd in Überblick und Vorschau. Nach
// Woche 10 beginnt das letzte Saisondrittel: ab dann in jedem Text und mit mehr Gewicht.
// Massgebend ist die Zahl der gespielten Wochen (Vorschau auf Woche 11 = 10 gespielte Wochen).
const PLAYOFF_LIGHT_RECAP_WEEKS = [4, 7];
const PLAYOFF_LIGHT_PREVIEW_WEEKS = [5, 8];
const PLAYOFF_INTENSE_FROM_WEEK = 10;
const PLAYOFF_HEADLINE_FROM_WEEK = 13;
export function playoffFocus(completedWeeks, kind) {
  if (completedWeeks >= 15 && kind === 'preview') return null; // ab dann laufen die Playoffs selbst
  if (completedWeeks > 15) return null;
  if (completedWeeks >= PLAYOFF_INTENSE_FROM_WEEK) return 'intense';
  const weeks = kind === 'preview' ? PLAYOFF_LIGHT_PREVIEW_WEEKS : PLAYOFF_LIGHT_RECAP_WEEKS;
  return weeks.includes(completedWeeks) ? 'light' : null;
}

// Auf 5 Prozent gerundet: die Hochrechnung kennt nur Punkteschnitt und Restspielplan, genauere Zahlen
// wären erfundene Präzision.
export function fmtOdds(p) {
  if (p < 0.05) return 'unter 5%';
  if (p > 0.95) return 'über 95%';
  return `rund ${Math.round(p * 20) * 5}%`;
}

function playoffOddsLine(t, { withPrev, withNext }) {
  let line = `- ${t.name} (${t.conf} Platz ${t.rank}, ${fmtRecord(t)}): `;
  if (t.status === 'clinched') return line + (withPrev && t.prevStatus !== 'clinched' ? 'Playoffs SICHER, diese Woche fix gemacht.' : 'Playoffs SICHER.');
  if (t.status === 'eliminated') return line + (withPrev && t.prevStatus !== 'eliminated' ? 'RAUS, diese Woche rechnerisch ausgeschieden.' : 'RAUS.');
  line += `Chance ${fmtOdds(t.pct)}`;
  if (withPrev && t.prevPct != null && fmtOdds(t.prevPct) !== fmtOdds(t.pct)) line += ` (vor einer Woche ${fmtOdds(t.prevPct)})`;
  if (withNext && t.ifWin != null && t.ifLoss != null && fmtOdds(t.ifWin) !== fmtOdds(t.ifLoss)) line += `, mit Sieg im nächsten Spiel ${fmtOdds(t.ifWin)}, mit Niederlage ${fmtOdds(t.ifLoss)}`;
  return line + '.';
}

export function buildPlayoffOddsNote(odds, kind) {
  const focus = odds ? playoffFocus(odds.throughWeek, kind) : null;
  if (!focus) return '';
  const done = odds.remainingWeeks === 0;
  const sorted = odds.teams.slice().sort((a, b) => a.conf.localeCompare(b.conf) || a.rank - b.rank);
  const opts = { withPrev: kind === 'recap', withNext: focus === 'intense' };
  let note = done
    ? '\nPLAYOFF-ENTSCHEIDUNG: Die reguläre Saison ist mit dieser Woche vorbei, die vier Halbfinalisten stehen fest (Top 2 je Conference):\n'
    : `\nPLAYOFF-CHANCEN nach Woche ${odds.throughWeek} (noch ${odds.remainingWeeks} ${odds.remainingWeeks === 1 ? 'Woche' : 'Wochen'} reguläre Saison, die Top 2 jeder Conference kommen ins Halbfinale, bei gleicher Bilanz zählt zuerst das direkte Duell, dann die Punkte):\n`;
  note += sorted.map((t) => playoffOddsLine(t, opts)).join('\n') + '\n';

  if (done) {
    note += 'So nutzt du das: Wer es geschafft hat und wer knapp gescheitert ist, ist DAS Hauptthema dieser Woche, auch in der Schlagzeile. Die Reihenfolge oben berücksichtigt die Tiebreaker schon: Bei gleicher Bilanz schreib nur, dass der Tiebreaker entschieden hat, und erfinde keinen genaueren Grund. Du darfst dafür 2 Sätze mehr schreiben als sonst.\n';
    return note;
  }
  if (focus === 'light') {
    note += 'So nutzt du das: Bau in 1-2 Sätzen einen Zwischenstand zum Playoff-Rennen ein, passend zur Geschichte der Woche, mit höchstens einer Prozentzahl. Das Rennen ist noch lang, bleib also bei Tendenzen. Es ist ein Nebenthema.\n';
  } else {
    note += `So nutzt du das: Das letzte Saisondrittel läuft, das Playoff-Rennen ist jetzt ein HAUPTTHEMA. Widme ihm 2-3 Sätze (du darfst dafür 2 Sätze mehr schreiben als sonst): ${kind === 'preview'
      ? 'Für wen geht es diese Woche um am meisten, was ändern Sieg oder Niederlage, welche direkten Duelle entscheiden das Rennen?'
      : 'Wer hat diese Woche einen grossen Schritt gemacht, wem läuft die Zeit davon, wo ist es am engsten?'} Such dir die 2-3 spannendsten Teams aus, zähl nicht alle auf, und nenn höchstens drei Prozentzahlen.\n`;
    if (odds.throughWeek >= PLAYOFF_HEADLINE_FROM_WEEK) note += 'Die Schlagzeile soll sich diesmal um das Playoff-Rennen drehen.\n';
  }
  note += 'Regeln für die Zahlen: Die Prozente stammen aus unserer eigenen Hochrechnung der Restspiele. Übernimm sie nur so, wie sie hier stehen, und rechne nichts selbst aus. Schreib "sicher dabei", "ausgeschieden" oder "eliminiert" NUR bei Teams, die oben mit SICHER bzw. RAUS markiert sind, auch "unter 5%" ist noch nicht ausgeschieden.\n';
  return note;
}

// Playoff-Folge eines einzelnen Spiels für den Spiel-Recap, erst in der intensiven Phase und nur,
// wenn sich wirklich etwas bewegt hat - sonst stünde in jedem Recap derselbe Satz.
const PLAYOFF_SWING_MIN = 0.1;
export function playoffSwingText(game, odds) {
  if (!odds || game.playoffTier || playoffFocus(odds.throughWeek, 'recap') !== 'intense') return '';
  const parts = [game.homeId, game.awayId].map((id) => odds.teams.find((t) => t.id === id)).filter(Boolean).map((t) => {
    if (t.status !== t.prevStatus && t.status === 'clinched') return `${t.name} hat damit das Playoff-Ticket SICHER.`;
    if (t.status !== t.prevStatus && t.status === 'eliminated') return `${t.name} ist damit rechnerisch RAUS aus dem Playoff-Rennen.`;
    if (t.status !== 'open' || t.prevPct == null || Math.abs(t.pct - t.prevPct) < PLAYOFF_SWING_MIN) return null;
    return `Die Playoff-Chance von ${t.name} ${t.pct > t.prevPct ? 'steigt' : 'fällt'} laut unserer Hochrechnung von ${fmtOdds(t.prevPct)} auf ${fmtOdds(t.pct)}.`;
  }).filter(Boolean);
  if (!parts.length) return '';
  return `Playoff-Folge dieser Woche (bau das in einem Satz ein, die Zahlen genau so übernehmen): ${parts.join(' ')} `;
}

// Sammelt alle verfügbaren Storyline-Fakten für ein Spiel, je Fakt mit einer Kategorie getaggt
// (siehe pickFactsForGame weiter unten: die Kategorie wird über die Woche hinweg gezählt, damit
// z.B. nicht in 4 von 5 Spielen dieselbe "Bank-Reue"-Geschichte auftaucht). Nicht jedes Spiel hat
// jeden Fakt (z.B. positionale Dominanz oder eine Serie gibt es nicht immer) – das allein sorgt
// schon für Abwechslung, die Kategorie-Deckelung sorgt zusätzlich dafür, dass verfügbare, aber
// schon oft genutzte Fakten anderen Spielen mit weniger Auswahl Platz machen.
// Ohne diesen Zusatz las Claude «war schon 2x Highscorer» als Leistung DIESER Woche und krönte im
// Überblick zu Woche 10 TM06 (195) statt Hopp Schwiiz (206).
function tallyThisWeek(s) {
  if (!s.thisWeek) return '';
  const { names, score } = s.thisWeek;
  return ` DIESE Woche ${names.length > 1 ? 'waren' : 'war'} es ${names.join(' und ')} mit ${score.toFixed(1)} Punkten.`;
}
// Höchste und tiefste Punktzahl der Woche: { high: { names, score }, low: { names, score } }.
export function weekExtremes(games) {
  const sides = games.flatMap((g) => [{ name: g.homeName, score: g.homeScore }, { name: g.awayName, score: g.awayScore }]);
  const pick = (score) => ({ score, names: sides.filter((s) => s.score === score).map((s) => s.name) });
  return { high: pick(Math.max(...sides.map((s) => s.score))), low: pick(Math.min(...sides.map((s) => s.score))) };
}

// «8.3 verdiente Siege» versteht niemand: ganze Siege, und nur wenn sie sich vom echten Wert unterscheiden.
function deservedWinsText(e) {
  if (!e) return null;
  const fair = Math.round(e.expectedWins);
  if (fair === e.actualWins) return null;
  return e.lucky
    ? `Glückliche Bilanz: ${e.team} hat ${e.actualWins} Siege, gemessen an den erzielten und kassierten Punkten wären eher ${fair} verdient.`
    : `Ungerechte Bilanz: ${e.team} hat nur ${e.actualWins} Siege, gemessen an den erzielten und kassierten Punkten wären eher ${fair} verdient.`;
}

function collectFacts(game) {
  const facts = [];

  if (game.standout) {
    const s = game.standout;
    const standoutTeam = s.side === 'home' ? game.homeName : game.awayName;
    facts.push({ category: 'standout', text: `Standout-Leistung des Spiels: ${s.name} (${s.pos}) mit ${s.points.toFixed(1)} Punkten für ${standoutTeam}.` });
  }

  if (game.loserBenchRegret) {
    const r = game.loserBenchRegret;
    let t = `Bank-Reue: ${r.team} liess ${r.benchPlayer.name} (${r.benchPlayer.pos}, ${r.benchPlayer.points.toFixed(1)} Punkte) auf der Bank sitzen, während Starter ${r.starter.name} (${r.starter.points.toFixed(1)} Punkte) spielte.`;
    t += r.wouldHaveWon ? ' Mit dem Tausch hätte es sogar zum Sieg gereicht!' : ' Auch mit dem Tausch hätte es nicht ganz zum Sieg gereicht, aber es wäre knapper geworden.';
    facts.push({ category: 'loserBenchRegret', text: t });
  }

  if (game.winnerBenchRegret) {
    const r = game.winnerBenchRegret;
    facts.push({ category: 'winnerBenchRegret', text: `Trotz Sieg liess ${r.team} auf der Bank Punkte liegen: ${r.benchPlayer.name} (${r.benchPlayer.pos}, ${r.benchPlayer.points.toFixed(1)} Punkte) sass draussen, während Starter ${r.starter.name} nur ${r.starter.points.toFixed(1)} Punkte brachte – am Ende reichte es trotzdem.` });
  }

  if (game.positionalDominance) {
    const d = game.positionalDominance;
    facts.push({ category: 'positionalDominance', text: `Positionale Dominanz: Allein die ${d.pos}s von ${d.team} holten ${d.groupTotal.toFixed(1)} Punkte – mehr als das komplette Team von ${d.opponent} (${d.opponentTotal.toFixed(1)}) zusammen.` });
  }

  if (game.endedStreak) {
    const e = game.endedStreak;
    facts.push({ category: 'streak', text: e.type === 'WIN'
      ? `Serie gerissen: ${e.team} hatte vor diesem Spiel ${e.length} Siege in Folge, damit ist jetzt Schluss.`
      : `Serie gerissen: ${e.team} hatte vor diesem Spiel ${e.length} Niederlagen in Folge und gewinnt jetzt endlich wieder.` });
  }

  if (game.streak) {
    const s = game.streak;
    facts.push({ category: 'streak', text: s.streakType === 'WIN'
      ? `${s.team} gewinnt damit das ${s.streakLength}. Spiel in Folge.`
      : `${s.team} kassiert damit die ${s.streakLength}. Niederlage in Folge.` });
  }

  if (game.optimalLineupGap) {
    const g = game.optimalLineupGap;
    facts.push({ category: 'optimalLineupGap', text: `Aufstellungs-Patzer: ${g.team} spielte ${g.actualTotal.toFixed(1)} Punkte, mit der bestmöglichen Aufstellung aus dem kompletten Kader wären ${g.optimalTotal.toFixed(1)} Punkte drin gewesen – ${g.gap.toFixed(1)} Punkte leichtfertig liegen gelassen.` });
  }

  if (game.confStanding) {
    const c = game.confStanding;
    const record = `${c.wins}-${c.losses}${c.ties ? '-' + c.ties : ''}`;
    facts.push({ category: 'confStanding', text: c.prevRank != null && c.prevRank !== c.rank
      ? (c.rank < c.prevRank
        ? `${c.team} klettert in der ${c.conf}-Tabelle von Platz ${c.prevRank} auf Platz ${c.rank} (Bilanz ${record}).`
        : `${c.team} fällt in der ${c.conf}-Tabelle von Platz ${c.prevRank} auf Platz ${c.rank} zurück (Bilanz ${record}).`)
      : `${c.team} steht in der ${c.conf}-Tabelle auf Platz ${c.rank} (Bilanz ${record}).` });
  }

  if (game.seasonExtreme) {
    const e = game.seasonExtreme;
    facts.push({ category: 'seasonExtreme', text: e.type === 'high'
      ? `${e.team} erzielt mit ${e.score.toFixed(1)} Punkten die bisher höchste Wochenpunktzahl der gesamten Saison.`
      : `${e.team} erzielt mit ${e.score.toFixed(1)} Punkten die bisher niedrigste Wochenpunktzahl der gesamten Saison.` });
  }

  if (game.playoffRace) {
    const r = game.playoffRace;
    let t = null;
    if (r.status === 'eliminated') {
      t = `Playoff-Rennen: ${r.team} kann selbst mit einer perfekten Restsaison rechnerisch nicht mehr an den letzten Playoff-Platz herankommen – schon draussen.`;
    } else if (r.status === 'chasing') {
      t = `Playoff-Rennen: ${r.team} liegt ${r.winsBehind} Sieg(e) hinter dem letzten Playoff-Platz zurück, ist aber noch nicht rechnerisch raus.`;
    } else if (r.clinched) {
      t = `Playoff-Rennen: ${r.team} hat einen Playoff-Platz rechnerisch sicher (aktuell Seed ${r.seed}).`;
    } else if (r.status === 'in') {
      t = `Playoff-Rennen: ${r.team} steht aktuell auf einem Playoff-Platz (Seed ${r.seed})${r.cushion != null ? `, mit ${r.cushion} Sieg(en) Polster auf das erste Team ausserhalb` : ''}.`;
    }
    if (t) facts.push({ category: 'playoffRace', text: t });
  }

  if (game.unluckyLoser) {
    const u = game.unluckyLoser;
    facts.push({ category: 'unluckyLoser', text: `Pechvogel der Woche: ${u.team} verliert trotz ${u.score.toFixed(1)} Punkten – ein Score, mit dem ${u.beatenCount === 1 ? 'ein anderes Spiel' : u.beatenCount + ' andere Spiele'} diese Woche gewonnen worden wäre(n).` });
  }

  if (game.uglyWin) {
    const w = game.uglyWin;
    facts.push({ category: 'uglyWin', text: `Hässlicher Sieg: ${w.team} gewinnt mit nur ${w.score.toFixed(1)} Punkten – der niedrigsten Siegerpunktzahl der gesamten Woche.` });
  }

  if (game.rematch) {
    const r = game.rematch;
    let t = r.isRevenge
      ? `Revanche: In Woche ${r.week} gab es zwischen diesen beiden Teams schon ein Duell (${r.scoreLine}), damals gewann ${r.winner} – diesmal hat sich das Blatt gewendet.`
      : `Wiederholung: In Woche ${r.week} gab es zwischen diesen beiden Teams schon ein Duell (${r.scoreLine}) – ${r.winner ? r.winner + ' gewinnt erneut' : 'auch das endete ähnlich'}.`;
    if (r.isFinalMeeting) t += ' Damit ist die Saison-Serie zwischen den beiden Teams entschieden, es steht kein weiteres Duell mehr auf dem Programm.';
    if (r.h2h) t += ` Direkte Duelle diese Saison inklusive diesem: ${r.h2h}.`;
    facts.push({ category: 'rematch', text: t });
  }

  if (game.kickerDecisive) {
    const k = game.kickerDecisive;
    facts.push({ category: 'kickerDecisive', text: `Unwahrscheinlicher Held: ${k.name} (${k.pos}) von ${k.team} steuerte ${k.points.toFixed(1)} Punkte bei – mehr als der Sieg-Vorsprung von ${k.margin.toFixed(1)} Punkten, ohne diese Position hätte es nicht gereicht.` });
  }

  if (game.waiverKarma) {
    const wk = game.waiverKarma;
    facts.push({ category: 'waiverKarma', text: `Waiver-Wire-Karma: ${wk.droppingTeam} warf ${wk.player.name} diese Saison schon mal ab – jetzt spielt er für ${wk.karmaTeam} und liefert ausgerechnet gegen die alten Besitzer ${wk.player.points.toFixed(1)} Punkte ab.` });
  }

  if (game.comeback) {
    const c = game.comeback;
    let text = `Kollaps/Comeback laut unseren Zwischenständen im Wochenverlauf: ${c.collapsedTeam} lag zeitweise mit rund ${c.peakLead.toFixed(1)} Punkten voran, am Ende gewann aber trotzdem ${c.winnerTeam}.`;
    if (c.priorBest !== undefined) {
      text += ` Das ist die grösste Aufholjagd der bisherigen Saison von ${c.winnerTeam} (bisheriger Bestwert: ${c.priorBest.toFixed(1)} Punkte Rückstand).`;
    }
    facts.push({ category: 'comeback', text });
  }

  if (game.leadChanges) {
    const lc = game.leadChanges;
    const text = lc.changes >= 3
      ? `Achterbahn-Niederlage laut unseren Zwischenständen: Die Führung wechselte im Wochenverlauf mindestens ${lc.changes} Mal den Besitzer – am Ende ging ${lc.loserTeam} trotz des ständigen Hin und Her leer aus.`
      : `Nervenkrieg laut unseren Zwischenständen: Die Führung wechselte im Wochenverlauf mindestens ${lc.changes} Mal den Besitzer.`;
    facts.push({ category: 'leadChanges', text });
  }

  if (game.pace) {
    const p = game.pace;
    facts.push({ category: 'pace', text: p.type === 'fast'
      ? `Frühstarter laut unseren Zwischenständen: ${p.team} hatte schon früh in der Woche ${p.earlyScore.toFixed(1)} von am Ende ${p.finalScore.toFixed(1)} Punkten drauf.`
      : `Spätzünder laut unseren Zwischenständen: ${p.team} stand früh in der Woche noch bei quasi ${p.earlyScore.toFixed(1)} Punkten, kam am Ende aber auf ${p.finalScore.toFixed(1)}.` });
  }

  if (game.survivedScare) {
    const s = game.survivedScare;
    facts.push({ category: 'survivedScare', text: `Zittersieg laut unseren Zwischenständen: ${s.team} lag zeitweise mit rund ${s.peakLead.toFixed(1)} Punkten vorne, der Vorsprung schmolz aber auf nur noch ${s.finalMargin.toFixed(1)} zusammen, bevor es am Ende doch noch reichte.` });
  }

  if (game.mondayRescue) {
    const r = game.mondayRescue;
    facts.push({ category: 'mondayRescue', text: `Monday-Night-Rettung laut unseren Zwischenständen: ${r.team} lag vor dem Montagabend noch mit rund ${r.deficitBeforeMonday.toFixed(1)} Punkten zurück, gewann das Spiel aber am Ende doch noch – nur dank der Montagabend-Spieler möglich.` });
  }

  if (game.sustainedNailbiter) {
    facts.push({ category: 'sustainedNailbiter', text: `Dauerhafter Nervenkrieg laut unseren Zwischenständen: Über weite Strecken der Woche lagen die Teams innerhalb von 5 Punkten auseinander – nicht nur am Ende knapp, sondern die ganze Woche über zum Zerreissen gespannt.` });
  }

  if (game.wireToWire) {
    const w = game.wireToWire;
    facts.push({ category: 'wireToWire', text: `Wire-to-Wire laut unseren Zwischenständen: ${w.team} lag zu keinem erfassten Zeitpunkt der Woche auch nur kurz zurück und kontrollierte das Spiel von Anfang bis Ende durch (Endabstand ${w.finalMargin.toFixed(1)} Punkte) – nie wirklich in Gefahr.` });
  }

  if (game.biggestSwing) {
    const bs = game.biggestSwing;
    facts.push({ category: 'biggestSwing', text: `Grösster Ruck laut unseren Zwischenständen: Innerhalb von nur rund ${bs.minutes} Minuten verschob sich der Punkteabstand um ${bs.swing.toFixed(1)} Punkte – der heftigste Sprung der ganzen Woche in diesem Spiel.` });
  }

  if (game.buzzerBeater) {
    const bb = game.buzzerBeater;
    facts.push({ category: 'buzzerBeater', text: `Buzzer-Beater laut unseren Zwischenständen: ${bb.winnerTeam} lag beim letzten erfassten Zwischenstand noch mit rund ${bb.marginBefore.toFixed(1)} Punkten zurück – die Führung kippte erst ganz zum Schluss.` });
  }

  if (game.seasonPersonality) {
    const sp = game.seasonPersonality;
    facts.push({ category: 'seasonPersonality', text: `Saison-Persönlichkeit: ${sp.team} hat sich diese Saison einen Ruf erarbeitet als ${sp.label} (${sp.count} von ${sp.games} Spielen mit Live-Daten passen zu diesem Muster).` });
  }

  const deserved = deservedWinsText(game.expectation);
  if (deserved) facts.push({ category: 'expectation', text: deserved });

  if (game.draftValue) {
    const d = game.draftValue;
    facts.push({ category: 'draftValue', text: d.type === 'bargain'
      ? `Schnäppchen der Woche: ${d.name} von ${d.team} wurde erst in Draft-Runde ${d.round} gedraftet und liefert jetzt ${d.points.toFixed(1)} Punkte als Standout des Spiels ab. Schreibe IMMER "Draft-Runde ${d.round}", NIE nur "Runde ${d.round}" - das ist die Runde des Saison-Drafts, keine Spielwoche/Spielrunde.`
      : `Draft-Reue: ${d.name} von ${d.team} wurde bereits in Draft-Runde ${d.round} gedraftet, brachte aber nur ${d.points.toFixed(1)} Punkte – während ein Bankspieler ihn deutlich blamierte. Schreibe IMMER "Draft-Runde ${d.round}", NIE nur "Runde ${d.round}" - das ist die Runde des Saison-Drafts, keine Spielwoche/Spielrunde.` });
  }

  if (game.empireStoryline) {
    const emp = game.empireStoryline;
    const templates = {
      firstWinBroken: `${emp.team} feiert nach ${emp.losses} Niederlagen in Serie endlich den ersten Saisonsieg.`,
      winless: `${emp.team} bleibt nach ${emp.losses} Spielen weiter sieglos.`,
      perfectRecord: `${emp.team} bleibt mit einer makellosen ${emp.wins}-0-Bilanz weiter ungeschlagen.`,
      empire: `${emp.team} baut die dominante ${emp.wins}-${emp.losses}-Bilanz mit diesem Sieg weiter aus.`,
      empireCrumbling: `${emp.team} (${emp.wins}-${emp.losses}) musste sich trotz starker Saisonbilanz geschlagen geben.`,
      turnaround: `${emp.team} gewinnt trotz insgesamt noch unterdurchschnittlicher ${emp.wins}-${emp.losses}-Bilanz bereits das ${emp.streak}. Spiel in Folge.`
    };
    facts.push({ category: 'empireStoryline', text: `Team-Storyline: ${templates[emp.type]}` });
  }

  // ---- Zusätzliche Kategorien (siehe sync-espn.mjs für die Berechnung) ----

  if (game.powerRankMovement) {
    const m = game.powerRankMovement;
    facts.push({ category: 'powerRankMovement', text: m.direction === 'up'
      ? `Power-Rankings: ${m.team} klettert von Platz ${m.from} auf Platz ${m.to}.`
      : `Power-Rankings: ${m.team} fällt von Platz ${m.from} auf Platz ${m.to} zurück.` });
  }

  if (game.leagueBestPosition) {
    const l = game.leagueBestPosition;
    facts.push({ category: 'leagueBestPosition', text: `Liga-Bestwert: ${l.name} (${l.pos}) von ${l.team} war mit ${l.points.toFixed(1)} Punkten der beste ${l.pos} der gesamten Liga diese Woche.` });
  }

  if (game.marginExtreme) {
    const m = game.marginExtreme;
    facts.push({ category: 'marginExtreme', text: m.type === 'closest'
      ? `Mit nur ${m.margin.toFixed(1)} Punkten Unterschied war das hier das knappste Spiel der gesamten Woche.`
      : `Mit ${m.margin.toFixed(1)} Punkten Unterschied war das hier das deutlichste Spiel der gesamten Woche.` });
  }

  if (game.positionalFlop) {
    const f = game.positionalFlop;
    facts.push({ category: 'positionalFlop', text: `Positions-Flop: Die ${f.pos}s von ${f.team} brachten zusammen nur ${f.groupTotal.toFixed(1)} Punkte.` });
  }

  if (game.waiverInstantSuccess) {
    const w = game.waiverInstantSuccess;
    facts.push({ category: 'waiverInstantSuccess', text: `Sofort-Erfolg vom Waiver: ${w.name} (${w.pos}) wurde diese Woche erst von ${w.team} geholt und lieferte direkt ${w.points.toFixed(1)} Punkte als Starter ab.` });
  }

  if (game.chalk) {
    const c = game.chalk;
    facts.push({ category: 'chalk', text: `Keine Überraschung: ${c.team} gewinnt etwa so deutlich, wie es die Aufstellungen DIESER Woche erwarten liessen. Das sagt nichts über die Zeit vor der Saison oder den Draft.` });
  }

  if (game.formTrend) {
    const f = game.formTrend;
    facts.push({ category: 'formTrend', text: f.direction === 'up'
      ? `Formkurve: ${f.team} steigert die Punktzahl seit 3 Wochen in Folge (${f.scores.map((s) => s.toFixed(0)).join(' → ')}).`
      : `Formkurve: ${f.team} fällt seit 3 Wochen in Folge in der Punktzahl ab (${f.scores.map((s) => s.toFixed(0)).join(' → ')}).` });
  }

  if (game.positionalSlump) {
    const s = game.positionalSlump;
    facts.push({ category: 'positionalSlump', text: `Dauerschwäche: Die ${s.pos}s von ${s.team} liegen im Saison-Schnitt bei nur ${s.teamAvg.toFixed(1)} Punkten pro Woche, der Liga-Schnitt liegt bei ${s.leagueAvg.toFixed(1)}.` });
  }

  if (game.seasonBenchTotal) {
    const b = game.seasonBenchTotal;
    facts.push({ category: 'seasonBenchTotal', text: `Saison-Bank-Bilanz: ${b.team} hat über die bisherige Saison schon insgesamt ${b.total.toFixed(1)} Punkte auf der Bank liegen gelassen.` });
  }

  if (game.tradeImpact) {
    const t = game.tradeImpact;
    facts.push({ category: 'tradeImpact', text: `Trade-Wirkung: ${t.name} (${t.pos}), per Trade zu ${t.team} gewechselt, liefert mit ${t.points.toFixed(1)} Punkten direkt ab.` });
  }

  if (game.lastSeasonTrade) facts.push({ category: 'lastSeasonTrade', text: game.lastSeasonTrade });

  if (game.consistency) {
    const c = game.consistency;
    facts.push({ category: 'consistency', text: `Konstanz-Award: ${c.team} hat über die bisherige Saison die gleichmässigsten Punktzahlen der ganzen Liga, von Woche zu Woche schwankt niemand weniger.` });
  }

  if (game.upsetTally) {
    const u = game.upsetTally;
    facts.push({ category: 'upsetTally', text: `Aussenseiter-Bilanz: ${u.team} hat diese Saison schon ${u.count} von ${u.games} Spielen als Aussenseiter gewonnen.` });
  }

  if (game.perfectWeekProximity) {
    const p = game.perfectWeekProximity;
    facts.push({ category: 'perfectWeekProximity', text: `Fast perfekt: ${p.name} (${p.pos}) von ${p.team} war mit ${p.points.toFixed(1)} Punkten ganz nah an der eigenen Saison-Bestleistung von ${p.seasonBest.toFixed(1)} dran.` });
  }

  // ---- Weitere Statistik-Kategorien (siehe sync-espn.mjs, zweite Runde 2026-09-15) ----

  if (game.longestStreak) {
    const l = game.longestStreak;
    facts.push({ category: 'longestStreak', text: l.type === 'WIN'
      ? `Saison-Rekord: ${l.team} steht bei ${l.length} Siegen in Folge – die längste Siegesserie des Teams in dieser Saison.`
      : `Negativ-Rekord: ${l.team} steckt in ${l.length} Niederlagen in Folge – die längste Pleitenserie des Teams in dieser Saison.` });
  }

  if (game.marginTally) {
    const m = game.marginTally;
    facts.push({ category: 'marginTally', text: m.type === 'close'
      ? `Nervenkrieg-Bilanz: ${m.team} hat schon ${m.count} von ${m.games} Saisonspielen mit weniger als 5 Punkten Unterschied entschieden.`
      : `Alles-oder-nichts-Bilanz: ${m.team} hat schon ${m.count} von ${m.games} Saisonspielen mit mehr als 30 Punkten Unterschied entschieden.` });
  }

  if (game.scoringLeaderTally) {
    const s = game.scoringLeaderTally;
    facts.push({ category: 'scoringLeaderTally', text: s.type === 'high'
      ? `Serientäter oben: ${s.team} war in FRÜHEREN Wochen dieser Saison schon ${s.count}x Wochen-Highscorer der gesamten Liga.${tallyThisWeek(s)}`
      : `Serientäter unten: ${s.team} war in FRÜHEREN Wochen dieser Saison schon ${s.count}x Wochen-Lowscorer der gesamten Liga.${tallyThisWeek(s)}` });
  }

  if (game.ironMan) {
    const i = game.ironMan;
    facts.push({ category: 'ironMan', text: `Eisenmann der Liga: ${i.name} (${i.pos}) von ${i.team} stand diese Saison bereits alle ${i.weeks} Wochen in der Startaufstellung.` });
  }

  if (game.topWeeklyPerformance) {
    const t = game.topWeeklyPerformance;
    facts.push({ category: 'topWeeklyPerformance', text: `Mount Rushmore: ${t.name} (${t.pos}) von ${t.team} knackt mit ${t.points.toFixed(1)} Punkten die Top-4-Einzelwochenleistungen der gesamten Liga-Geschichte (Platz ${t.rank}).` });
  }

  if (game.seasonMilestone) {
    const s = game.seasonMilestone;
    facts.push({ category: 'seasonMilestone', text: `Meilenstein: ${s.team} knackt diese Woche die ${s.milestone}-Punkte-Marke für die Saison (aktuell ${s.total.toFixed(1)}).` });
  }

  if (game.seasonDraftValue) {
    const d = game.seasonDraftValue;
    facts.push({ category: 'seasonDraftValue', text: d.type === 'bargain'
      ? `Saison-Schnäppchen: ${d.name} (in Draft-Runde ${d.round} gedraftet) hat schon ${d.totalPoints.toFixed(1)} Saisonpunkte für ${d.team} abgeliefert. Schreibe IMMER "Draft-Runde ${d.round}", NIE nur "Runde ${d.round}" - das ist die Runde des Saison-Drafts, keine Spielwoche/Spielrunde.`
      : `Saison-Draft-Reue: ${d.name} (in Draft-Runde ${d.round} gedraftet) kommt für ${d.team} nur auf ${d.avg.toFixed(1)} Punkte im Wochenschnitt. Schreibe IMMER "Draft-Runde ${d.round}", NIE nur "Runde ${d.round}" - das ist die Runde des Saison-Drafts, keine Spielwoche/Spielrunde.` });
  }

  if (game.leagueActivity) {
    const a = game.leagueActivity;
    facts.push({ category: 'leagueActivity', text: `Kader-Dauerbaustelle: ${a.team} hat diese Saison schon ${a.count} Kaderbewegungen (Waiver/Trades) hinter sich – so viele wie kein anderes Team der Liga.` });
  }

  // ---- Punkt D: Liga-Historie (siehe sync-espn.mjs) ----

  if (game.defendingChampion) {
    const d = game.defendingChampion;
    facts.push({ category: 'defendingChampion', text: `Titelverteidiger: ${d.team} gewann die Meisterschaft ${d.year} und steht diese Saison bei ${d.wins}-${d.losses}.` });
  }

  if (game.allTimeRecord) {
    const r = game.allTimeRecord;
    facts.push({ category: 'allTimeRecord', text: r.type === 'playerWeek'
      ? `Liga-Rekord geknackt: ${r.name} von ${r.team} stellt mit ${r.points.toFixed(1)} Punkten einen neuen All-Time-Liga-Rekord auf – der alte Rekord stand bei ${r.prevRecord.toFixed(1)} Punkten (${r.prevHolder}, Saison ${r.prevYear}).`
      : r.type === 'biggestWin' ? `Liga-Rekord geknackt: ${r.team} feiert mit ${r.points.toFixed(1)} Punkten Vorsprung den höchsten Sieg seit Beginn der Aufzeichnung (Saison 2026) – der alte Rekord stand bei ${r.prevRecord.toFixed(1)} Punkten Vorsprung (${r.prevHolder}, Saison ${r.prevYear}).`
      : r.type === 'worstWeek' ? `Negativrekord: ${r.team} liefert mit ${r.points.toFixed(1)} Punkten die schwächste Woche seit Beginn der Aufzeichnung (Saison 2026) ab – der alte Tiefstwert stand bei ${r.prevRecord.toFixed(1)} (${r.prevHolder}, Saison ${r.prevYear}).`
      : `Liga-Rekord geknackt: ${r.team} stellt mit ${r.points.toFixed(1)} Team-Punkten in einer Woche einen neuen All-Time-Liga-Rekord auf – der alte Rekord stand bei ${r.prevRecord.toFixed(1)} (${r.prevHolder}, Saison ${r.prevYear}).` });
  }

  if (game.playoffHistory) {
    const p = game.playoffHistory;
    facts.push({ category: 'playoffHistory', text: `Playoff-Geschichte: ${p.team1} und ${p.team2} standen sich schon in den ${p.year}er-Playoffs gegenüber (${p.score1.toFixed(1)}:${p.score2.toFixed(1)}), damals gewann ${p.winner}.` });
  }

  if (game.lastSeason) facts.push({ category: 'lastSeason', text: lastSeasonText(game.lastSeason) });

  return facts;
}

// Das direkte Duell der letzten Saison, vor dem Spiel (revenge null) und danach. Quelle: findLastSeasonFact() in sync-espn.mjs.
function lastSeasonText(l) {
  const games = l.duels.map((d) => `${d.final ? 'im Finale' : `in Woche ${d.week}`} gewann ${d.winner} ${d.high.toFixed(1)}:${d.low.toFixed(1)}`).join(', ');
  const [a, b] = l.wins;
  const story = l.revenge === true ? `Die Revanche ist geglückt: ${l.revengeFor} hat das letzte Duell der Saison ${l.year} verloren und dieses Spiel gewonnen.`
    : l.revenge === false ? `Die Revanche ist missglückt: ${l.revengeFor} hat schon das letzte Duell der Saison ${l.year} verloren und verliert wieder.`
      : `Offene Rechnung: ${l.revengeFor} hat das letzte Duell verloren. Gelingt diesmal die Revanche?`;
  return `Rückblick auf letzte Saison (${l.year}), direkte Duelle: ${games}. Bilanz damals: ${a.team} ${a.wins}, ${b.team} ${b.wins} Siege. ${story} Sag immer dazu, dass das letzte Saison war, die Wochen gehören nicht zur laufenden Saison.`;
}

// Wählt bis zu maxFacts Fakten für ein Spiel aus, bevorzugt Kategorien, die diese Woche noch nicht
// (oder erst 1x) benutzt wurden. categoryUsage wird über alle Spiele der Woche hinweg mitgeführt und
// hier hochgezählt – so kann z.B. "Bank-Reue" in höchstens capPerCategory Spielen der Woche als Fakt
// landen, auch wenn theoretisch mehr Spiele davon betroffen wären. Reicht die Auswahl an unverbrauchten
// Kategorien für ein Spiel nicht aus (wenige verfügbare Fakten, alles schon ausgereizt), wird mit den
// meistgenutzten Kategorien aufgefüllt, damit kein Recap komplett ohne Fakten dasteht.
//
// Manche Kategorien lesen sich für die Leserschaft wie dieselbe Geschichte, obwohl sie technisch
// unterschiedliche Felder sind (Bank-Reue beim Verlierer vs. beim Sieger trotz Sieg) - die teilen
// sich hier deshalb ein gemeinsames Budget, statt beide unabhängig bis zu capPerCategory auszureizen
// (sonst könnten z.B. 4 von 5 Spielen irgendeine Bank-Geschichte erzählen statt max. 2).
const CATEGORY_GROUP = {
  loserBenchRegret: 'benchRegret',
  winnerBenchRegret: 'benchRegret',
  // optimalLineupGap ("Die Bank wusste es besser"/lineupDisaster-Badges) und seasonBenchTotal
  // (Saison-Summe) sind technisch andere Fakten, lesen sich für die Leserschaft aber wie dieselbe
  // "Bank-Missmanagement"-Geschichte wie loser-/winnerBenchRegret - deshalb dasselbe Budget.
  optimalLineupGap: 'benchRegret',
  seasonBenchTotal: 'benchRegret',
  // longestStreak ist die Saison-Rekord-Variante derselben "Serie"-Geschichte wie streak - teilt sich
  // deshalb das Budget, statt in derselben Woche beide Varianten unabhängig auszureizen.
  longestStreak: 'streak',
  // seasonDraftValue ist die saisonlange Variante von draftValue (Schnäppchen/Draft-Reue) - gleiches Thema.
  seasonDraftValue: 'draftValue'
};
function groupOf(category) { return CATEGORY_GROUP[category] || category; }

function pickFactsForGame(game, categoryUsage, seedSuffix, maxFacts, capPerCategory, factCollector = collectFacts) {
  const key = game.week + '-' + [game.homeId, game.awayId].sort().join('-') + seedSuffix;
  const shuffled = seededShuffle(factCollector(game), key);
  const fresh = [];
  const overused = [];
  shuffled.forEach((fact) => {
    ((categoryUsage[groupOf(fact.category)] || 0) < capPerCategory ? fresh : overused).push(fact);
  });
  // Reicht "fresh" nicht: mit den am wenigsten überstrapazierten Kategorien auffüllen (stabile
  // Sortierung erhält dabei die Shuffle-Reihenfolge innerhalb gleich oft genutzter Kategorien),
  // damit sich der Überlauf über mehrere Kategorien verteilt statt eine einzelne immer weiter zu nutzen.
  overused.sort((a, b) => (categoryUsage[groupOf(a.category)] || 0) - (categoryUsage[groupOf(b.category)] || 0));
  const picked = fresh.concat(overused).slice(0, maxFacts);
  picked.forEach((fact) => {
    const g = groupOf(fact.category);
    categoryUsage[g] = (categoryUsage[g] || 0) + 1;
  });
  return picked;
}

// Kuratierte "Spitznamen" pro Spiel-Situation – mehrere pro Kategorie für Abwechslung, gedacht als
// wiederkehrendes, augenzwinkerndes Liga-Ritual (ähnlich "Tor des Monats"). Trifft eine Situation auf
// mehrere Kategorien zu (z.B. Blowout + Bank-Reue), landen alle passenden Spitznamen in einem
// gemeinsamen Topf, aus dem – wieder seedbasiert-deterministisch – nur einer gezogen wird.
const BADGE_POOL = {
  blowout: [
    'Die Klatsche der Woche', 'Frühstück serviert', 'Schulhof-Abreibung', 'Der Elfmeter der Woche',
    'Liga-Massaker', 'Exekution ohne Gnade', 'Der Offenbarungseid', 'Keine Partie, eine Demontage'
  ],
  nailbiter: [
    'Herzschlagfinale der Woche', 'Zitterpartie der Woche', 'Photo Finish', 'Nervenkrieg pur',
    'Bis zur letzten Sekunde', 'Der Krimi der Woche', 'Kopf-an-Kopf-Rennen', 'Das Fotofinish der Liga'
  ],
  upset: [
    'David gegen Goliath', 'Der Aussenseiter-Coup', 'Vorschau? Welche Vorschau?', 'Papierform war gestern',
    'Der Prophet lag falsch', 'Aussenseiter schreiben Geschichte', 'Wer hätte das gedacht?',
    'Die Rechnung ohne den Wirt gemacht', 'Die Umfragewerte für die Tonne'
  ],
  fatalBenchRegret: [
    'Eigentor der Woche', 'Selbstzerstörung par excellence', 'Bank-Bankrott', 'Hausgemachte Pleite',
    'Der Bank-GAU', 'Eigenverschuldetes Debakel', 'Der Griff ins Klo', 'Selbstsabotage vom Feinsten'
  ],
  standout: [
    'Ein-Mann-Armee', 'MVP der Woche', 'Der Unaufhaltsame', 'Solo-Gala',
    'Der Alleinunterhalter', 'Der Königsmacher', 'Einzelkämpfer der Extraklasse', 'Die Ein-Personen-Gala'
  ],
  winStreak: [
    'Unaufhaltsam', 'Auf Erfolgskurs', 'Der Lauf geht weiter',
    'Der Siegeszug', 'Nicht zu stoppen', 'Die Erfolgsserie wächst'
  ],
  lossStreak: [
    'Free Fall', 'Krisenmodus', 'Der Absturz geht weiter', 'Kein Land in Sicht',
    'Der Negativrekord ruft', 'Die Pechsträhne hält', 'Tiefer geht immer'
  ],
  dominance: [
    'One-Man-Show', 'Die Übermacht', 'Allein gegen alle – und gewonnen',
    'Der Alleingang', 'Eine Positionsgruppe, ein Sieg', 'Im Alleingang zum Sieg getragen'
  ],
  tie: [
    'Unentschieden-Drama', 'Keiner wollte gewinnen', 'Geteiltes Leid',
    'Der Punktegleichstand', 'Niemand verliert, niemand gewinnt so richtig'
  ],
  lineupDisaster: [
    'Der Bank-Fluch', 'Verschenktes Potential', 'Hätte, hätte, Fahrradkette',
    'Der Aufstellungs-Patzer der Woche', 'Selbst im Weg gestanden', 'Die Bank wusste es besser'
  ],
  seasonHigh: [
    'Saisonrekord geknackt', 'Die Bestmarke der Saison', 'Die Woche des Jahres',
    'Neuer Punkte-Höchststand', 'So gut war noch niemand', 'Der Saisonhöhepunkt'
  ],
  seasonLow: [
    'Der Tiefpunkt der Saison', 'Saison-Fiasko', 'Die schwächste Vorstellung des Jahres',
    'Neuer Negativrekord', 'So schlecht war noch niemand', 'Der Saison-Tiefschlag'
  ],
  championshipHunt: [
    'Alles steht auf dem Spiel', 'Der Weg zur Krone', 'Playoff-Fieber', 'Do or Die',
    'Die Championship ruft', 'Showdown um den Titel'
  ],
  toiletBowl: [
    'Der Kampf um die rote Laterne', 'Niemand will das hier gewinnen', 'Willkommen im Toilet Bowl',
    'Der Wettbewerb, den keiner will', 'Ruhm? Fehlanzeige', 'Der Trostpreis-Krieg'
  ],
  raceEliminated: [
    'Playoffs? Schon vorbei', 'Die Saison ist gelaufen', 'Ab in den Toilet-Bowl-Modus',
    'Mathematisch schon Geschichte', 'Der Traum ist ausgeträumt', 'Rechnerisch schon im Winterschlaf'
  ],
  raceMustWin: [
    'Muss-Gewinn-Spiel', 'Der letzte Strohhalm', 'Jetzt oder nie',
    'Alles oder nichts', 'Die letzte Chance klopft an', 'Der Point of no Return'
  ],
  unluckyLoser: [
    'Pechvogel der Woche', 'Die bitterste Niederlage der Woche', 'Verloren trotz Top-Score',
    'Der Gerechtigkeit zum Trotz', 'Falsche Woche für diesen Score', 'Zur falschen Zeit am falschen Ort'
  ],
  uglyWin: [
    'Der hässliche Sieg', 'Sieg mit Stil-Abzug', 'Der schwächste Sieger der Woche',
    'Gewonnen, aber bitte nicht klatschen', 'Der Sieg, der niemanden beeindruckt'
  ],
  revenge: [
    'Die Revanche ist geglückt', 'Zurückgeschlagen', 'Wiedergutmachung serviert', 'Die Quittung folgt auf dem Fusse'
  ],
  repeatResult: [
    'Der Fluch hält an', 'Schon wieder das gleiche Ergebnis', 'Déjà-vu der unschönen Art', 'Zweimal die gleiche Lektion'
  ],
  kickerHero: [
    'Der Kicker hat\'s gerichtet', 'Unwahrscheinlicher Held', 'Die unterschätzte Position liefert', 'Der Kicker-Krimi'
  ],
  waiverKarma: [
    'Karma ist eine Diva', 'Der Fluch des Drops', 'Selbst schuld', 'Zurückgekehrt, um sich zu rächen', 'Die eigene Entscheidung rächt sich'
  ],
  comeback: [
    'Der Kollaps der Woche', 'Vom Sicher-Geglaubten zum Nichts', 'Zurück in die Gosse, wo sie herkamen',
    'Die Feuerwehr, die ausging', 'Der grosse Einbruch', 'Zu früh gefeiert'
  ],
  seesaw: [
    'Nervenkrieg mit Ansage', 'Das Hin und Her der Woche', 'Wer zuletzt lacht...', 'Die Wundertüte der Woche'
  ],
  fastStart: [
    'Der Frühstarter', 'Sofort auf Betriebstemperatur', 'Volle Kraft voraus ab Donnerstag'
  ],
  slowStart: [
    'Der Spätzünder', 'Erst spät in Fahrt gekommen', 'Vom Nichts zum Etwas'
  ],
  survivedScare: [
    'Der Zittersieg', 'Fast verspielt, aber gehalten', 'Die knappste Kurve der Woche', 'Zittern bis zum Schluss'
  ],
  mondayRescue: [
    'Die Monday-Night-Rettung', 'Gerettet in letzter Sekunde', 'Der Montagabend-Held', 'In letzter Minute gedreht'
  ],
  sustainedNailbiter: [
    'Dauerhafter Nervenkrieg', 'Von Anfang bis Ende zum Zerreissen gespannt', 'Die ganze Woche ein Krimi'
  ],
  wireToWire: [
    'Von Anfang bis Ende kontrolliert', 'Nie in Gefahr', 'Wire-to-Wire', 'Die Führung nie abgegeben'
  ],
  biggestSwing: [
    'Der Ruck der Woche', 'In wenigen Minuten alles anders', 'Der plötzliche Umschwung'
  ],
  buzzerBeater: [
    'Der Buzzer-Beater', 'Gekippt in letzter Sekunde', 'Erst ganz am Schluss gedreht'
  ],
  seasonPersonalityComeback: [
    'Der ewige Last-Minute-Held', 'Bekannt für die grosse Aufholjagd', 'Comeback-König der Liga'
  ],
  seasonPersonalityCollapse: [
    'Der Wiederholungstäter', 'Notorischer Vorsprungs-Verspieler', 'Schon wieder: der Klassiker'
  ],
  seasonPersonalityNailbiter: [
    'Dauergast in Nervenkriegen', 'Macht es sich nie einfach', 'Der Drama-Magnet der Liga'
  ],
  seasonPersonalityWireToWire: [
    'Der Kontrollfreak', 'Führt vom ersten bis zum letzten Punkt', 'Lässt nichts anbrennen'
  ],
  pythagoreanLucky: [
    'Die Bilanz schmeichelt', 'Mehr Glück als Verstand', 'Auf Sand gebaut', 'Das Punktekonto lügt'
  ],
  pythagoreanUnlucky: [
    'Verdient mehr als die Bilanz zeigt', 'Pech mit System', 'Die Zahlen sprechen eine andere Sprache'
  ],
  bargain: [
    'Schnäppchen der Woche', 'Der Steal des Drafts', 'Value-Pick liefert', 'Wer braucht Runde 1?'
  ],
  draftRegret: [
    'Draft-Reue', 'Der teuerste Flop', 'Erstrunden-Enttäuschung', 'Fehlinvestition des Drafts'
  ],
  empireFirstWinBroken: [
    'Der Bann ist gebrochen', 'Endlich!', 'Der erste Schritt aus der Krise', 'Monatelang gewartet, jetzt ist es da'
  ],
  empireWinless: [
    'Der Abstiegskandidat', 'Die Geduldsprobe', 'Warten auf den ersten Lichtblick'
  ],
  empirePerfect: [
    'Makellos', 'Die perfekte Bilanz hält', 'Ungeschlagen und ungebremst', 'Die weisse Weste'
  ],
  empireDynasty: [
    'Das Imperium ist zementiert', 'Gekommen, um zu bleiben', 'Die Dynastie nimmt Form an', 'Der Thron gehört ihnen'
  ],
  empireCrumbling: [
    'Der Fall des Imperiums', 'Erste Risse im Thron', 'Die Krone wackelt', 'Auch Dynastien bröckeln mal'
  ],
  empireTurnaround: [
    'Der Aufstieg beginnt', 'Die Wende ist da', 'From Zero to Hero', 'Die Auferstehung'
  ],
  powerRankUp: [
    'Der Aufsteiger der Woche', 'Auf dem Weg nach oben', 'Klettert die Rangliste hoch'
  ],
  powerRankDown: [
    'Der Absteiger der Woche', 'Der Rutsch nach unten', 'Verliert an Boden'
  ],
  leagueBestPosition: [
    'Der Liga-Beste seiner Position', 'Positions-König der Woche', 'Keiner war besser auf dieser Position'
  ],
  closestGame: [
    'Das Fotofinish der Woche', 'Zum Anfassen knapp', 'Der Krimi mit dem knappsten Ausgang'
  ],
  widestGame: [
    'Die deutlichste Klatsche der Woche', 'Ohne jeden Zweifel', 'Der klarste Fall der Woche'
  ],
  positionalFlop: [
    'Die Position, die nicht geliefert hat', 'Kollektives Versagen', 'Der Positions-Blackout'
  ],
  waiverInstantSuccess: [
    'Der Sofort-Treffer vom Waiver', 'Frisch geholt, direkt geliefert', 'Der Waiver-Coup der Woche'
  ],
  chalk: [
    'Genau nach Plan', 'Die Prognose hatte recht', 'Wie bestellt'
  ],
  formTrendUp: [
    'Die Formkurve zeigt steil nach oben', 'Im Aufwind', 'Wird von Woche zu Woche stärker'
  ],
  formTrendDown: [
    'Die Formkurve zeigt steil nach unten', 'Im Sinkflug', 'Wird von Woche zu Woche schwächer'
  ],
  positionalSlump: [
    'Die Dauerbaustelle', 'Seit Wochen die gleiche Schwachstelle', 'Der chronische Schwachpunkt'
  ],
  seasonBenchTotal: [
    'Der Bank-Millionär', 'Saisonlanges Verschenken', 'Der Dauer-Fehlgriff auf der Bank'
  ],
  tradeImpact: [
    'Der Trade zahlt sich aus', 'Handelsgewinn', 'Der Deal, der eingeschlagen hat'
  ],
  consistency: [
    'Der Zuverlässigste der Liga', 'Immer verlässlich', 'Der Fels in der Brandung'
  ],
  upsetTally: [
    'Der Aussenseiter-Spezialist', 'Liebt es, zu überraschen', 'Der notorische Überraschungssieger'
  ],
  perfectWeekProximity: [
    'Fast die perfekte Woche', 'Ganz nah dran am eigenen Rekord', 'Knapp am Saisonbestwert vorbei'
  ],
  seasonStreakRecord: [
    'Der neue Saison-Rekord', 'Die längste Serie der Saison', 'Historisch für dieses Team'
  ],
  closeSpecialist: [
    'Der Krimi-Spezialist', 'Kennt nur den knappen Weg', 'Nervenkrieg als Standardprogramm'
  ],
  blowoutSpecialist: [
    'Der Extremist', 'Kennt nur schwarz oder weiss', 'Alles oder nichts, immer wieder'
  ],
  scoringLeaderHigh: [
    'Der Wochen-Champion-Sammler', 'Kennt die Spitze der Woche genau', 'Serientäter an der Tabellenspitze'
  ],
  scoringLeaderLow: [
    'Der Wochen-Schlusslicht-Sammler', 'Serientäter ganz unten', 'Dauergast im Tabellenkeller der Woche'
  ],
  ironMan: [
    'Der Eisenmann der Liga', 'Nie auf der Bank', 'Zuverlässig wie ein Uhrwerk'
  ],
  mountRushmore: [
    'Mount-Rushmore-reif', 'Unter den besten Vier aller Zeiten', 'Geschichte geschrieben'
  ],
  milestone: [
    'Meilenstein geknackt', 'Die runde Zahl ist da', 'Punkte-Marke durchbrochen'
  ],
  activeManager: [
    'Der Waiver-Wire-Junkie', 'Nie zufrieden mit dem Kader', 'Dauerhaft am Umbauen'
  ],
  defendingChampion: [
    'Der Titelverteidiger', 'Trägt die Krone', 'Regierender Meister im Härtetest'
  ],
  allTimeRecord: [
    'Neuer Liga-Rekord', 'Geschichte geschrieben', 'Die Bestenliste hat einen neuen Namen'
  ],
  playoffHistory: [
    'Die alte Playoff-Rechnung', 'Revanche für die Bracket-Geschichte', 'Wiedersehen aus den Playoffs'
  ],
  lastSeasonRevenge: [
    'Revanche mit einem Jahr Anlauf', 'Alte Rechnung beglichen', 'Ein Jahr gewartet, es hat sich gelohnt'
  ],
  lastSeasonRepeat: [
    'Neues Jahr, altes Leid', 'Der Angstgegner bleibt', 'Alles wie letzte Saison'
  ]
};

// Ordnet Badge-Kategorien der zugrundeliegenden Fakten-Kategorie zu (siehe collectFacts/
// CATEGORY_GROUP weiter oben). Ohne das könnte z.B. der Spitzname "Die Bank wusste es besser"
// (fatalBenchRegret) in einem Spiel auftauchen, obwohl die Bank-Reue als FAKT diese Woche schon
// deckelbedingt nicht mehr ausgewählt wurde - der Spitzname würde das Thema trotzdem wieder
// hochspülen. Kategorien ohne Eintrag hier (blowout, nailbiter, tie, upset, championshipHunt,
// toiletBowl) hängen nicht an einem Fakt, sondern an Score/Kontext und sind von der Deckelung
// nicht betroffen.
const BADGE_CATEGORY_TO_FACT_CATEGORY = {
  fatalBenchRegret: 'loserBenchRegret',
  standout: 'standout',
  winStreak: 'streak',
  lossStreak: 'streak',
  dominance: 'positionalDominance',
  lineupDisaster: 'optimalLineupGap',
  seasonHigh: 'seasonExtreme',
  seasonLow: 'seasonExtreme',
  raceEliminated: 'playoffRace',
  raceMustWin: 'playoffRace',
  unluckyLoser: 'unluckyLoser',
  uglyWin: 'uglyWin',
  revenge: 'rematch',
  repeatResult: 'rematch',
  kickerHero: 'kickerDecisive',
  waiverKarma: 'waiverKarma',
  comeback: 'comeback',
  seesaw: 'leadChanges',
  fastStart: 'pace',
  slowStart: 'pace',
  survivedScare: 'survivedScare',
  mondayRescue: 'mondayRescue',
  sustainedNailbiter: 'sustainedNailbiter',
  wireToWire: 'wireToWire',
  biggestSwing: 'biggestSwing',
  buzzerBeater: 'buzzerBeater',
  seasonPersonalityComeback: 'seasonPersonality',
  seasonPersonalityCollapse: 'seasonPersonality',
  seasonPersonalityNailbiter: 'seasonPersonality',
  seasonPersonalityWireToWire: 'seasonPersonality',
  pythagoreanLucky: 'expectation',
  pythagoreanUnlucky: 'expectation',
  bargain: 'draftValue',
  draftRegret: 'draftValue',
  empireFirstWinBroken: 'empireStoryline',
  empireWinless: 'empireStoryline',
  empirePerfect: 'empireStoryline',
  empireDynasty: 'empireStoryline',
  empireCrumbling: 'empireStoryline',
  empireTurnaround: 'empireStoryline',
  powerRankUp: 'powerRankMovement',
  powerRankDown: 'powerRankMovement',
  leagueBestPosition: 'leagueBestPosition',
  closestGame: 'marginExtreme',
  widestGame: 'marginExtreme',
  positionalFlop: 'positionalFlop',
  waiverInstantSuccess: 'waiverInstantSuccess',
  chalk: 'chalk',
  formTrendUp: 'formTrend',
  formTrendDown: 'formTrend',
  positionalSlump: 'positionalSlump',
  seasonBenchTotal: 'seasonBenchTotal',
  tradeImpact: 'tradeImpact',
  consistency: 'consistency',
  upsetTally: 'upsetTally',
  perfectWeekProximity: 'perfectWeekProximity',
  seasonStreakRecord: 'longestStreak',
  closeSpecialist: 'marginTally',
  blowoutSpecialist: 'marginTally',
  scoringLeaderHigh: 'scoringLeaderTally',
  scoringLeaderLow: 'scoringLeaderTally',
  ironMan: 'ironMan',
  mountRushmore: 'topWeeklyPerformance',
  milestone: 'seasonMilestone',
  activeManager: 'leagueActivity',
  defendingChampion: 'defendingChampion',
  allTimeRecord: 'allTimeRecord',
  playoffHistory: 'playoffHistory',
  lastSeasonRevenge: 'lastSeason',
  lastSeasonRepeat: 'lastSeason'
};

function pickBadge(game, wasUpset, margin, categoryUsage, capPerCategory) {
  const categories = [];
  if (game.winner === 'TIE') categories.push('tie');
  if (margin >= 50) categories.push('blowout');
  if (margin > 0 && margin <= 5) categories.push('nailbiter');
  if (wasUpset) categories.push('upset');
  if (game.loserBenchRegret?.wouldHaveWon) categories.push('fatalBenchRegret');
  if (game.standout && game.standout.points >= 30) categories.push('standout');
  if (game.streak?.streakType === 'WIN' && game.streak.streakLength >= 3) categories.push('winStreak');
  if (game.streak?.streakType === 'LOSS' && game.streak.streakLength >= 3) categories.push('lossStreak');
  if (game.positionalDominance) categories.push('dominance');
  if (game.optimalLineupGap && game.optimalLineupGap.gap >= 15) categories.push('lineupDisaster');
  if (game.seasonExtreme?.type === 'high') categories.push('seasonHigh');
  if (game.seasonExtreme?.type === 'low') categories.push('seasonLow');
  if (game.playoffTier === 'WINNERS_BRACKET') categories.push('championshipHunt');
  if (game.playoffTier === 'LOSERS_BRACKET') categories.push('toiletBowl');
  if (game.playoffRace?.status === 'eliminated') categories.push('raceEliminated');
  if (game.playoffRace?.status === 'chasing' && game.playoffRace.winsBehind <= 1) categories.push('raceMustWin');
  if (game.unluckyLoser) categories.push('unluckyLoser');
  if (game.uglyWin) categories.push('uglyWin');
  if (game.rematch?.isRevenge) categories.push('revenge');
  if (game.rematch && !game.rematch.isRevenge) categories.push('repeatResult');
  if (game.kickerDecisive) categories.push('kickerHero');
  if (game.waiverKarma) categories.push('waiverKarma');
  if (game.comeback) categories.push('comeback');
  if (game.leadChanges) categories.push('seesaw');
  if (game.pace?.type === 'fast') categories.push('fastStart');
  if (game.pace?.type === 'slow') categories.push('slowStart');
  if (game.survivedScare) categories.push('survivedScare');
  if (game.mondayRescue) categories.push('mondayRescue');
  if (game.sustainedNailbiter) categories.push('sustainedNailbiter');
  if (game.wireToWire) categories.push('wireToWire');
  if (game.biggestSwing) categories.push('biggestSwing');
  if (game.buzzerBeater) categories.push('buzzerBeater');
  if (game.seasonPersonality?.key === 'comebackWins') categories.push('seasonPersonalityComeback');
  if (game.seasonPersonality?.key === 'collapseLosses') categories.push('seasonPersonalityCollapse');
  if (game.seasonPersonality?.key === 'sustainedNailbiters') categories.push('seasonPersonalityNailbiter');
  if (game.seasonPersonality?.key === 'ledWireToWire') categories.push('seasonPersonalityWireToWire');
  if (game.expectation?.lucky === true) categories.push('pythagoreanLucky');
  if (game.expectation?.lucky === false) categories.push('pythagoreanUnlucky');
  if (game.draftValue?.type === 'bargain') categories.push('bargain');
  if (game.draftValue?.type === 'draftRegret') categories.push('draftRegret');
  if (game.empireStoryline?.type === 'firstWinBroken') categories.push('empireFirstWinBroken');
  if (game.empireStoryline?.type === 'winless') categories.push('empireWinless');
  if (game.empireStoryline?.type === 'perfectRecord') categories.push('empirePerfect');
  if (game.empireStoryline?.type === 'empire') categories.push('empireDynasty');
  if (game.empireStoryline?.type === 'empireCrumbling') categories.push('empireCrumbling');
  if (game.empireStoryline?.type === 'turnaround') categories.push('empireTurnaround');
  if (game.powerRankMovement?.direction === 'up') categories.push('powerRankUp');
  if (game.powerRankMovement?.direction === 'down') categories.push('powerRankDown');
  if (game.leagueBestPosition) categories.push('leagueBestPosition');
  if (game.marginExtreme?.type === 'closest') categories.push('closestGame');
  if (game.marginExtreme?.type === 'widest') categories.push('widestGame');
  if (game.positionalFlop) categories.push('positionalFlop');
  if (game.waiverInstantSuccess) categories.push('waiverInstantSuccess');
  if (game.chalk) categories.push('chalk');
  if (game.formTrend?.direction === 'up') categories.push('formTrendUp');
  if (game.formTrend?.direction === 'down') categories.push('formTrendDown');
  if (game.positionalSlump) categories.push('positionalSlump');
  if (game.seasonBenchTotal) categories.push('seasonBenchTotal');
  if (game.tradeImpact) categories.push('tradeImpact');
  if (game.consistency) categories.push('consistency');
  if (game.upsetTally) categories.push('upsetTally');
  if (game.perfectWeekProximity) categories.push('perfectWeekProximity');
  if (game.longestStreak) categories.push('seasonStreakRecord');
  if (game.marginTally?.type === 'close') categories.push('closeSpecialist');
  if (game.marginTally?.type === 'blowout') categories.push('blowoutSpecialist');
  if (game.scoringLeaderTally?.type === 'high') categories.push('scoringLeaderHigh');
  if (game.scoringLeaderTally?.type === 'low') categories.push('scoringLeaderLow');
  if (game.ironMan) categories.push('ironMan');
  if (game.topWeeklyPerformance) categories.push('mountRushmore');
  if (game.seasonMilestone) categories.push('milestone');
  if (game.seasonDraftValue?.type === 'bargain') categories.push('bargain');
  if (game.seasonDraftValue?.type === 'bust') categories.push('draftRegret');
  if (game.leagueActivity) categories.push('activeManager');
  if (game.defendingChampion) categories.push('defendingChampion');
  if (game.allTimeRecord) categories.push('allTimeRecord');
  if (game.playoffHistory) categories.push('playoffHistory');
  if (game.lastSeason && game.lastSeason.revenge !== null) categories.push(game.lastSeason.revenge ? 'lastSeasonRevenge' : 'lastSeasonRepeat');

  // Fakten-gebundene Kategorien rausfiltern, deren Thema diese Woche schon am Limit ist. Anders als
  // bei den Fakten selbst gibt es hier KEIN Zurückfallen auf die überstrapazierte Kategorie: ein
  // Spiel ganz ohne Spitzname ist unauffällig, ein Spitzname wie "Die Bank wusste es besser" in
  // einem 3. Spiel würde das Thema aber genau wieder hochspülen, das die Fakten-Deckelung vermeiden soll.
  const eligible = categories.filter((c) => {
    const factCategory = BADGE_CATEGORY_TO_FACT_CATEGORY[c];
    if (!factCategory) return true;
    return (categoryUsage[groupOf(factCategory)] || 0) < capPerCategory;
  });
  const candidates = eligible.flatMap((c) => BADGE_POOL[c].map((label) => ({ label, category: c })));
  if (!candidates.length) return null;
  const key = game.week + '-' + [game.homeId, game.awayId].sort().join('-') + '-badge';
  const chosen = seededShuffle(candidates, key)[0];
  const factCategory = BADGE_CATEGORY_TO_FACT_CATEGORY[chosen.category];
  if (factCategory) {
    const g = groupOf(factCategory);
    categoryUsage[g] = (categoryUsage[g] || 0) + 1;
  }
  return chosen.label;
}

// Bilanz-Format "A-B" bzw. "A-B-C" bei Unentschieden, oder null ohne Daten (z.B. Woche 1).
function fmtRecord(r) {
  if (!r) return null;
  return `${r.wins}-${r.losses}${r.ties ? '-' + r.ties : ''}`;
}

// Zieht das Ergebnis GENAU dieses Spiels aus einer Bilanz heraus, die (wie homeRecord/awayRecord
// aus sync-espn.mjs) den Stand NACH der Woche zeigt - für die Favoriten-Frage zählt aber die Bilanz
// VOR diesem Spiel, sonst würde "wer gewonnen hat" zirkulär zum Favoriten erklärt (ein Team, das von
// 2-2 auf 3-2 gewinnt, hätte dann nachträglich als Favorit gegolten, nur weil es gewonnen hat).
// Exportiert, damit sync-espn.mjs (archiveSeasonStats(), Upset-Tally für die Saison) dieselbe Regel
// nutzt statt sie ein zweites Mal mit der alten Projektions-Logik nachzubauen.
// Playoff-Spiele zählen nicht zur Bilanz der regulären Saison, dort ist die Bilanz schon der Stand davor.
export function recordBeforeGame(record, won, lost, tied, playoffTier = null) {
  if (!record) return null;
  if (playoffTier) return { wins: record.wins, losses: record.losses, ties: record.ties || 0 };
  return { wins: record.wins - (won ? 1 : 0), losses: record.losses - (lost ? 1 : 0), ties: (record.ties || 0) - (tied ? 1 : 0) };
}

// Favorit wird aus der ECHTEN Sieg-Niederlage-Bilanz bestimmt (ein 4-0-Team ist klar favorisiert
// gegen ein 1-3-Team), NICHT mehr aus der Kaderstärke-Projektion - die sagt nur etwas über die
// Rosterstärke dieser Woche, nicht darüber, wer im Saisonverlauf tatsächlich der Favorit ist. Ohne
// Bilanz-Daten (z.B. Woche 1, oder exakt gleiche Bilanz) fällt die Entscheidung auf die Projektion
// zurück, rein um nie ohne Antwort dazustehen. Die ersten beiden Parameter müssen keine Namen sein -
// die Funktion gibt nur einen davon unverändert zurück, sync-espn.mjs übergibt hier Team-IDs.
export function sameRecord(a, b) {
  return !!a && !!b && a.wins === b.wins && a.losses === b.losses && (a.ties || 0) === (b.ties || 0);
}
export function favoriteByRecord(homeName, awayName, homeRecord, awayRecord, homeProj, awayProj) {
  const winPct = (r) => {
    if (!r) return null;
    const played = r.wins + r.losses + (r.ties || 0);
    return played ? (r.wins + 0.5 * (r.ties || 0)) / played : null;
  };
  const homePct = winPct(homeRecord);
  const awayPct = winPct(awayRecord);
  if (homePct != null && awayPct != null && homePct !== awayPct) return homePct > awayPct ? homeName : awayName;
  return homeProj >= awayProj ? homeName : awayName;
}

export function buildPrompt(game, facts, categoryUsage, playoffOdds = null, form = null) {
  const margin = Math.abs(game.homeScore - game.awayScore);
  const winner = game.winner === 'HOME' ? game.homeName : game.winner === 'AWAY' ? game.awayName : null;
  const loser = game.winner === 'HOME' ? game.awayName : game.winner === 'AWAY' ? game.homeName : null;
  const homeWon = game.winner === 'HOME';
  const awayWon = game.winner === 'AWAY';
  const tied = game.winner === 'TIE';
  const homeRecordBefore = recordBeforeGame(game.homeRecord, homeWon, awayWon, tied, game.playoffTier);
  const awayRecordBefore = recordBeforeGame(game.awayRecord, awayWon, homeWon, tied, game.playoffTier);
  const favorite = favoriteByRecord(game.homeName, game.awayName, homeRecordBefore, awayRecordBefore, game.homeProj, game.awayProj);
  const evenRecords = sameRecord(homeRecordBefore, awayRecordBefore);
  const wasUpset = winner && loser && !evenRecords && winner !== favorite;
  const projFavorite = game.homeProj >= game.awayProj ? game.homeName : game.awayName;
  const projDivergesFromRecord = homeRecordBefore && awayRecordBefore && !evenRecords && projFavorite !== favorite;

  let context = `Woche ${game.week}: ${game.homeName}${homeRecordBefore ? ` (Bilanz vor diesem Spiel: ${fmtRecord(homeRecordBefore)})` : ''} gegen ${game.awayName}${awayRecordBefore ? ` (Bilanz vor diesem Spiel: ${fmtRecord(awayRecordBefore)})` : ''}. `;
  if (game.playoffTier) context += playoffContextText(game) + ' Die reguläre Saison ist vorbei, Bilanzen und Tabellenplätze stammen von dort. ';
  context += championsNote(game.champions);
  context += `Endstand: ${game.homeName} ${game.homeScore.toFixed(1)} : ${game.awayScore.toFixed(1)} ${game.awayName}. `;
  if (game.winner === 'TIE') {
    context += 'Das Spiel endete unentschieden. ';
  } else {
    context += `${winner} gewinnt mit ${margin.toFixed(1)} Punkten Vorsprung gegen ${loser}. `;
    // Favorit = bessere Sieg-Niederlage-Bilanz VOR diesem Spiel, NICHT die Kaderstärke-Projektion
    // (siehe favoriteByRecord() oben - frühere Fehler kamen davon, Projektion und Favoritenstatus
    // gleichzusetzen, u.a. ein Team fälschlich als "schon vor der Saison Favorit" bezeichnet).
    context += evenRecords
      ? 'Beide Teams gingen mit exakt gleicher Bilanz in dieses Spiel, es gab KEINEN Bilanz-Favoriten und keinen Aussenseiter. '
      : wasUpset
      ? `${favorite} ging laut Sieg-Niederlage-Bilanz als Favorit in dieses Spiel – ${winner} hat hier also den Aussenseiter-Sieg gelandet. `
      : `${winner} ging schon laut Bilanz als Favorit in dieses Spiel und bestätigt das hier. `;
    if (projDivergesFromRecord) {
      context += `Nebenfakt (nicht als Favoritenrolle verkaufen): ${projFavorite} war diese Woche auf dem Papier stärker besetzt, hatte aber die schlechtere Bilanz. `;
    }
  }

  facts.forEach((fact) => { context += fact.text + ' '; });
  context += playoffSwingText(game, playoffOdds);

  const badge = pickBadge(game, wasUpset, margin, categoryUsage, 2);
  if (badge) context += `Spitzname für dieses Spiel: "${badge}". `;

  // Bilanz nach dem Spiel mitgeben: Texte nennen sie gern, und selbst rechnen darf Claude nicht.
  if (!game.playoffTier && game.homeRecord && game.awayRecord) context += `Neue Bilanz nach diesem Spiel: ${game.homeName} ${fmtRecord(game.homeRecord)}, ${game.awayName} ${fmtRecord(game.awayRecord)}. `;
  // Der Pflicht-Ausblick auf die nächste Woche ist weg (Nummer 11): er machte jeden Schluss gleich.
  if (form) context += '\n\n' + formNote(form, lengthOf(game)) + '\n\n';
  context += 'Schreibe jetzt den Recap.';
  return context;
}

/**
 * @param {Array} games - Spiele einer Woche, angereichert mit week/homeProj/awayProj.
 * @param {Object} existingByKey - bereits vorhandene Recaps (key -> recap), um Doppel-Calls zu vermeiden.
 * @param {Object|null} playoffOdds - Ergebnis von computePlayoffOdds() (sync-espn.mjs), oder null.
 * @returns {Promise<Object>} key -> recap text (nur neu generierte)
 */
export async function generateRecapsForGames(games, existingByKey, playoffOdds = null) {
  if (!ANTHROPIC_API_KEY) {
    console.log('ANTHROPIC_API_KEY nicht gesetzt – überspringe Recap-Generierung.');
    return {};
  }
  const out = {};
  // Über alle Spiele DIESES Laufs hinweg mitgeführt (siehe pickFactsForGame), damit z.B. nicht in
  // 4 von 5 Spielen dieselbe "Bank-Reue"-Geschichte als Fakt landet und sich die Recaps redundant
  // lesen - max. 2 Spiele pro Fakten-Kategorie.
  const categoryUsage = {};
  const keyOf = (g) => g.week + '-' + [g.homeId, g.awayId].sort().join('-');
  const sameWeek = Object.values(existingByKey).filter((r) => games.length && r.week === games[0].week && r.form).map((r) => r.form);
  const forms = assignForms(games.filter((g) => !existingByKey[keyOf(g)]), keyOf, sameWeek);
  const articles = await loadArticles();
  const gagStore = await loadGags();
  let gagsChanged = false;
  for (const game of games) {
    const key = keyOf(game);
    if (existingByKey[key]) continue;
    try {
      // maxFacts=2 statt 3: der SYSTEM_PROMPT weist Claude ohnehin an, aus den mitgelieferten
      // Fakten nur die 1-2 stärksten zu einer Pointe zu verweben - 3 pro Spiel anzubieten kostete
      // in Wochen mit wenig Fakten-Vielfalt (z.B. Woche 1, ohne Saison-Historie für Serie/
      // Erwartungswert/Revanche/Waiver-Karma) unnötig Budget für Kategorien wie "Standout" oder
      // "Bank-Reue", die dadurch schneller an ihre Obergrenze stiessen als nötig.
      const facts = pickFactsForGame(game, categoryUsage, '', 2, 2);
      const recent = [...Object.values(out), ...Object.values(existingByKey).sort((a, b) => b.week - a.week)].slice(0, 15)
        .map((r) => (r.headline ? r.headline + '\n\n' : '') + r.recap);
      const form = forms[key];
      const teams = [game.homeName, game.awayName];
      const gags = offerGags(gagStore, teams, game.week);
      const base = buildPrompt(game, facts, categoryUsage, playoffOdds, form);
      const prompt = base + gagsNote(gags);
      // Für die Prüfung ohne die Vorgaben zu Form und Länge, deren Zahlen sind keine Fakten.
      const evidence = [base.split('\n\nTEXTFORM')[0], ...gags.map((x) => x.g.gag)].join('\n');
      const homeWon = game.winner === 'HOME';
      const rule = LENGTH_RULES[lengthOf(game)];
      let notes = [];
      // Seit 31.12.2026 4000: auch 900 war zu knapp, daran scheiterten die Recaps 10-6-8 und 11-10-7. Das
      // Limit ist nur eine Obergrenze, die Länge steuert LENGTH_RULES.
      const raw = await callClaude(prompt, undefined, 4000, {
        recent, facts: evidence, refs: refsForGame(articles, game.homeName, game.awayName, game.week), headline: true, angle: null, onNotes: (n) => { notes = n; },
        checks: {
          ...(game.winner === 'TIE' ? {} : { winner: homeWon ? game.homeName : game.awayName, loser: homeWon ? game.awayName : game.homeName }),
          words: rule.words, maxSentences: rule.maxSentences, noOutlook: true
        }
      });
      const { headline, body } = splitHeadline(raw);
      out[key] = { week: game.week, homeName: game.homeName, awayName: game.awayName, headline, recap: body, form, number: numberOfGame(game) };
      if (rememberGags(gagStore, notes, gags, teams, game.week, evidence)) gagsChanged = true;
      console.log('Recap generiert:', game.homeName, 'vs', game.awayName);
    } catch (err) {
      console.error('Recap fehlgeschlagen für', game.homeName, 'vs', game.awayName, ':', err.message);
    }
  }
  if (gagsChanged) await saveGags(gagStore);
  return out;
}

// Baut aus allen Spielen einer Woche einen kompakten Fakten-Digest für den Wochenüberblick:
// pro Spiel Endstand + Sieger/Aussenseiter-Info + die 2 stärksten, noch nicht überstrapazierten
// Fakten (aus collectFacts, derselben Quelle wie die Einzel-Recaps, mit eigener Kategorie-Deckelung
// getrennt von den Einzel-Recaps), damit Claude daraus die spannendsten Geschichten der Woche
// herauspicken kann statt jedes Spiel einzeln abzuhaken.
export function buildWeekPrompt(games, openBeforeMonday, playoffOdds = null) {
  const week = games[0].week;
  const categoryUsage = {};
  let context = `Woche ${week}: Hier sind alle ${games.length} Spiele dieser Woche mit ihren wichtigsten Fakten. Schreibe daraus EINEN Wochenüberblick (nicht pro Spiel einzeln):\n\n`;
  if (games.some((g) => g.playoffTier)) context += PLAYOFF_WEEK_NOTE + '\n';
  context += championsNote(games[0].champions) + '\n';
  games.forEach((game, i) => {
    const margin = Math.abs(game.homeScore - game.awayScore);
    const winner = game.winner === 'HOME' ? game.homeName : game.winner === 'AWAY' ? game.awayName : null;
    const loser = game.winner === 'HOME' ? game.awayName : game.winner === 'AWAY' ? game.homeName : null;
    const homeWon = game.winner === 'HOME';
    const awayWon = game.winner === 'AWAY';
    const tied = game.winner === 'TIE';
    const homeRecordBefore = recordBeforeGame(game.homeRecord, homeWon, awayWon, tied, game.playoffTier);
    const awayRecordBefore = recordBeforeGame(game.awayRecord, awayWon, homeWon, tied, game.playoffTier);
    const favorite = favoriteByRecord(game.homeName, game.awayName, homeRecordBefore, awayRecordBefore, game.homeProj, game.awayProj);
    const evenRecords = sameRecord(homeRecordBefore, awayRecordBefore);
  const wasUpset = winner && loser && !evenRecords && winner !== favorite;
    const projFavorite = game.homeProj >= game.awayProj ? game.homeName : game.awayName;
    const projDivergesFromRecord = homeRecordBefore && awayRecordBefore && !evenRecords && projFavorite !== favorite;
    const homeRecord = fmtRecord(game.homeRecord);
    const awayRecord = fmtRecord(game.awayRecord);

    // Echte Saison-Bilanz (Stand nach diesem Spiel) explizit mitgeben, als Grounding gegen erfundene
    // Saison-Charakterisierungen ("eine Saison voller Kantersiege" o.ä. ohne Beleg) - live beobachtet
    // bei einem 1-4-Team. Nur erwähnen, was die Bilanz tatsächlich hergibt, nichts dazuerfinden.
    let line = `Spiel ${i + 1}: ${game.homeName}${homeRecord ? ' (Saison-Bilanz ' + homeRecord + ')' : ''} ${game.homeScore.toFixed(1)} : ${game.awayScore.toFixed(1)} ${game.awayName}${awayRecord ? ' (Saison-Bilanz ' + awayRecord + ')' : ''}.`;
    if (game.winner === 'TIE') {
      line += ' Unentschieden.';
    } else {
      line += ` ${winner} gewinnt mit ${margin.toFixed(1)} Punkten gegen ${loser}.`;
      // Favorit = bessere Sieg-Niederlage-Bilanz VOR diesem Spiel, NICHT die Kaderstärke-Projektion
      // (siehe favoriteByRecord() weiter oben in dieser Datei).
      line += wasUpset ? ` Aussenseiter-Sieg laut Bilanz, ${favorite} ging als Bilanz-Favorit in dieses Spiel.` : evenRecords ? ' Beide hatten vorher die gleiche Bilanz, es gab keinen Bilanz-Favoriten.' : '';
      if (projDivergesFromRecord) {
        line += ` Nebenfakt (nicht als Favoritenrolle verkaufen): ${projFavorite} war diese Woche auf dem Papier stärker besetzt, hatte aber die schlechtere Bilanz.`;
      }
    }

    if (game.playoffTier) line += ' ' + playoffContextText(game);
    const facts = pickFactsForGame(game, categoryUsage, '-week', 2, 2);
    facts.forEach((fact) => { line += ' ' + fact.text; });
    context += line + '\n';
  });
  // Liga-weiter Fakt (nicht pro Spiel, siehe countGamesOpenBeforeMonday() in sync-espn.mjs): wie
  // viele Matchups waren beim MNF-Kickoff noch knapp/offen - nur erwähnen, wenn mindestens eines
  // betroffen war, sonst wäre der Satz eine Nicht-Aussage.
  if (openBeforeMonday && openBeforeMonday.open >= 1) {
    context += `\nLiga-weiter Fakt: ${openBeforeMonday.open} von ${openBeforeMonday.total} Matchups dieser Woche waren beim Anpfiff des Monday Night Football noch mit höchstens 15 Punkten Vorsprung offen - selbst wo der Vorsprung am Ende hielt, war es zu dem Zeitpunkt noch nicht sicher entschieden.\n`;
  }
  const { high, low } = weekExtremes(games);
  context += `\nHöchste Punktzahl DIESER Woche: ${high.names.join(' und ')} (${high.score.toFixed(1)}). Tiefste: ${low.names.join(' und ')} (${low.score.toFixed(1)}). Nenne niemand anderen Highscorer oder Lowscorer der Woche. "Tabellennachbar" nur, wenn die Tabellenplätze hier stehen und direkt aufeinander folgen.\n`;
  context += buildPlayoffOddsNote(playoffOdds, 'recap');
  context += '\nSchreibe jetzt den Wochenüberblick.';
  return context;
}

/**
 * @param {Array} games - alle angereicherten Spiele einer abgeschlossenen Woche.
 * @param {Object} existingWeeks - bereits vorhandene Wochen-Recaps (week -> Eintrag), um Doppel-Calls zu vermeiden.
 * @param {Object|null} openBeforeMonday - { open, total } aus countGamesOpenBeforeMonday(), oder null.
 * @param {Object|null} playoffOdds - Ergebnis von computePlayoffOdds() (sync-espn.mjs), oder null.
 * @returns {Promise<Object|null>} { week, headline, recap, generatedAt } oder null, wenn nichts Neues generiert wurde.
 */
export async function generateWeekRecap(games, existingWeeks, openBeforeMonday, playoffOdds = null) {
  if (!ANTHROPIC_API_KEY) return null;
  if (!games.length) return null;
  const week = games[0].week;
  if (existingWeeks[week]) return null;
  try {
    const prompt = buildWeekPrompt(games, openBeforeMonday, playoffOdds);
    // 4000 statt 2500: am 1.12.2026 (Woche 12) wurde die Antwort bei 2500 abgeschnitten und der
    // Wochenüberblick fiel komplett aus. Das Limit ist nur eine Obergrenze - die Länge selbst
    // steuert der WEEK_SYSTEM_PROMPT, mehr Puffer kostet also nichts extra.
    const { high, low } = weekExtremes(games);
    const records = {};
    games.forEach((g) => { [[g.homeName, g.homeRecord], [g.awayName, g.awayRecord]].forEach(([n, r]) => { if (r) records[n] = [fmtRecord(r), ...['HOME', 'AWAY', 'TIE'].map((w) => fmtRecord(recordBeforeGame(r, (w === 'HOME') === (n === g.homeName) && w !== 'TIE', w !== 'TIE' && (w === 'HOME') !== (n === g.homeName), w === 'TIE', g.playoffTier)))]; }); });
    const raw = await callClaude(prompt, WEEK_SYSTEM_PROMPT, 4000, { recent: lastWeekTexts(existingWeeks, 'recap'), refs: refsForWeek(await loadArticles(), games, week), headline: true, checks: { high: high.names, low: low.names, records } });
    const { headline, body: recap } = splitHeadline(raw);
    console.log('Wochen-Recap generiert für Woche', week);
    return { week, headline, recap, generatedAt: new Date().toISOString() };
  } catch (err) {
    console.error('Wochen-Recap fehlgeschlagen für Woche', week, ':', err.message);
    return null;
  }
}

// ==== Wochen-Vorschau (2026-09-15) ====
// Analog zum Wochen-Recap, aber VOR dem ersten Spiel des Spieltags und nach vorne gerichtet: was
// steht diese Woche auf dem Spiel, statt was ist passiert. Nutzt bewusst NUR Fakten, die schon vor
// dem Anpfiff feststehen (Bilanz, Serie, Tabellenplatz, Playoff-Kontext, Erwartungswert, frühere
// Duelle) - siehe buildPreviewMoments() in sync-espn.mjs, das dieselben Fakten-Funktionen wie
// findKeyMoments() wiederverwendet, aber ohne alles, was tatsächliche Spielleistung braucht.

const WEEK_PREVIEW_SYSTEM_PROMPT = `Du schreibst die WOCHEN-VORSCHAU für die "Swiss League", eine private Fantasy-Football-Liga - im selben reisserischen Sport-Boulevard-Stil wie der Wochenüberblick, aber nach vorne gerichtet: was steht diese Woche auf dem Spiel, statt was ist passiert. Du bekommst alle Spiele der KOMMENDEN Woche mit Bilanz, Tabellenstand, Serie, Playoff-Kontext und ggf. früheren Duellen dieser Saison - daraus baust du EINEN Ausblick, keine Aneinanderreihung von Einzelvorschauen.

FORM (exakt einhalten):
Zeile 1: Eine einzige, knackige Schlagzeile (maximal 8 Wörter, reisserisch, OHNE Anführungszeichen, OHNE Punkt am Ende) - die auffälligste Storyline der kommenden Woche.
Dann eine Leerzeile.
Danach 4-6 Sätze Fliesstext in 2 bis 4 kurzen Absätzen, getrennt durch Leerzeilen (der erste Absatz ist EIN Satz und erscheint fett): wähle 3-4 der interessantesten Storylines aus (grösstes Prestige-Duell laut Papierform, gefährlichste Serie auf dem Spiel, spannendste Playoff-Implikation, pikanteste Revanche) und verwebe sie zu EINEM Erzählbogen mit echten Übergängen. Nenne nicht jedes Spiel der Woche - nur die Highlights.

WICHTIG: Das hier ist eine VORSCHAU, kein Rückblick - schreib im Konjunktiv/Futur ("könnte", "droht", "steht auf dem Spiel", "muss beweisen"), erfinde KEINE Ergebnisse oder Spielverläufe, die noch nicht stattgefunden haben (die Spiele sind noch nicht gespielt!). Nutze nur die gelieferten Fakten (Bilanzen, Serien, Tabellenstände, frühere Duelle, wer auf dem Papier stärker besetzt ist). Behaupte NIE eine Alleinstellung ("einziges Team mit...", "als Einzige(r)...") ausser sie steht explizit als Fakt da - die Bilanzen ALLER Spiele der Woche stehen im Prompt, prüfe sie gegeneinander, bevor du eine Exklusivität formulierst.

Stil: frech, Vorfreude/Spannung statt Schadenfreude (die kommt erst nach den Spielen), Sport-Boulevard-Vokabular ("Showdown", "Prüfstein", "Härtetest", "steht auf dem Spiel"). Vermeide technische Begriffe wie "Snapshot" oder "Projektion" im engeren Sinne - sag zum Beispiel "auf dem Papier stärker besetzt". Schreib NUR Schlagzeile + Leerzeile + Fliesstext, keine weitere Einleitung, keine Überschrift wie "Vorschau:".`;

// Sammelt Vorschau-taugliche Fakten für ein noch nicht gespieltes Spiel - Gegenstück zu
// collectFacts(), aber bewusst ohne alles, was tatsächliche Spielleistung voraussetzt (kein
// Standout, keine Bank-Reue etc., die gibt's vor dem Anpfiff ja noch nicht).
function collectPreviewFacts(game) {
  const facts = [];

  if (game.streak) {
    const s = game.streak;
    facts.push({ category: 'streak', text: s.streakType === 'WIN'
      ? `${s.team} geht mit einer Serie von ${s.streakLength} Siegen in Folge in diese Woche.`
      : `${s.team} steckt in einer Serie von ${s.streakLength} Niederlagen in Folge und braucht dringend eine Trendwende.` });
  }

  if (game.confStanding) {
    const c = game.confStanding;
    const record = `${c.wins}-${c.losses}${c.ties ? '-' + c.ties : ''}`;
    facts.push({ category: 'confStanding', text: game.playoffTier
      ? `${c.team} hat die reguläre Saison als Tabellen-${c.rank}. der ${c.conf} abgeschlossen.`
      : `${c.team} geht als Tabellen-${c.rank}. der ${c.conf} (Bilanz ${record}) in diese Woche.` });
  }

  if (game.playoffRace) {
    const r = game.playoffRace;
    let t = null;
    if (r.status === 'eliminated') t = `Playoff-Kontext: Für ${r.team} geht es diese Woche rechnerisch um nichts mehr im Playoff-Rennen - schon eliminiert.`;
    else if (r.status === 'chasing') t = `Playoff-Kontext: ${r.team} liegt ${r.winsBehind} Sieg(e) hinter dem letzten Playoff-Platz zurück - Druck pur.`;
    else if (r.clinched) t = `Playoff-Kontext: ${r.team} hat den Playoff-Platz schon rechnerisch sicher (aktuell Seed ${r.seed}).`;
    else if (r.status === 'in') t = `Playoff-Kontext: ${r.team} steht aktuell auf einem Playoff-Platz (Seed ${r.seed}) und will den diese Woche verteidigen.`;
    if (t) facts.push({ category: 'playoffRace', text: t });
  }

  const deserved = deservedWinsText(game.expectation);
  if (deserved) facts.push({ category: 'expectation', text: deserved });

  if (game.rematch) {
    const r = game.rematch;
    let t = `Bereits in Woche ${r.week} standen sich diese beiden Teams gegenüber (${r.scoreLine}), damals gewann ${r.winner}.`;
    t += r.isFinalMeeting ? ' Letzte Chance in dieser Saison auf Wiedergutmachung.' : ' Die nächste Runde folgt.';
    if (r.h2h) t += ` Siege in den bisherigen direkten Duellen dieser Saison: ${r.h2h}.`;
    facts.push({ category: 'rematch', text: t });
  }

  if (game.lastSeasonTrade) facts.push({ category: 'lastSeasonTrade', text: game.lastSeasonTrade });

  if (game.defendingChampion) {
    const d = game.defendingChampion;
    facts.push({ category: 'defendingChampion', text: `Titelverteidiger: ${d.team} gewann die Meisterschaft ${d.year} und geht mit ${d.wins}-${d.losses} in diese Woche.` });
  }

  if (game.playoffHistory) {
    const p = game.playoffHistory;
    facts.push({ category: 'playoffHistory', text: `Playoff-Geschichte: ${p.team1} und ${p.team2} standen sich schon in den ${p.year}er-Playoffs gegenüber (${p.score1.toFixed(1)}:${p.score2.toFixed(1)}), damals gewann ${p.winner} – ${game.playoffTier ? 'jetzt treffen sie wieder nach der regulären Saison aufeinander' : "heute geht's um die Revanche in der regulären Saison"}.` });
  }

  return facts;
}

// Baut aus allen Spielen der KOMMENDEN Woche einen Fakten-Digest für die Vorschau - analog zu
// buildWeekPrompt(), aber mit Bilanz statt Endstand (die Spiele sind ja noch nicht gespielt) und
// collectPreviewFacts() statt collectFacts() als Quelle.
export function buildWeekPreviewPrompt(games, playoffOdds = null) {
  const week = games[0].week;
  const categoryUsage = {};

  // Ungeschlagen-Bilanz VORAB über alle Spiele der Woche berechnen und explizit mitgeben, statt
  // Claude die 5 einzelnen Bilanz-Angaben selbst gegeneinander abgleichen zu lassen - Live-Fehler
  // beobachtet (22.9.2026, Woche-3-Vorschau): Text behauptete "Zurich City Ravens als einziges Team
  // ungeschlagen", dabei waren TM06 und Apukalypse Now ebenfalls noch ohne Niederlage - beide sogar
  // an anderer Stelle im selben Text korrekt erwähnt. Ein bereits fertig berechneter Fakt verhindert
  // diesen Cross-Team-Zählfehler zuverlässiger als nur eine Prompt-Anweisung.
  const allTeamRecords = [];
  games.forEach((g) => {
    if (g.homeRecord) allTeamRecords.push({ name: g.homeName, ...g.homeRecord });
    if (g.awayRecord) allTeamRecords.push({ name: g.awayName, ...g.awayRecord });
  });
  const unbeaten = allTeamRecords.filter((t) => t.losses === 0 && (t.ties || 0) === 0 && t.wins > 0);

  let context = `Woche ${week}: Hier sind alle ${games.length} Spiele der KOMMENDEN Woche (noch nicht gespielt) mit Bilanz und Kontext.\n`;
  if (unbeaten.length === 1) {
    context += `Fakt: ${unbeaten[0].name} ist aktuell das EINZIGE noch ungeschlagene Team der Liga - das darfst du so hervorheben.\n`;
  } else if (unbeaten.length > 1) {
    context += `Fakt: Aktuell sind ${unbeaten.length} Teams noch ungeschlagen: ${unbeaten.map((t) => t.name).join(', ')}. KEINES davon ist "das einzige ungeschlagene Team" - behaupte das nicht, auch nicht implizit.\n`;
  } else {
    // Ohne diesen expliziten Gegenfakt hat Claude live (27.10.2026, Woche-8-Vorschau) frei das Wort
    // "ungeschlagen" für die beiden Tabellenführer verwendet, obwohl ihre eigene mitgelieferte
    // Bilanz (6-1) im selben Satz eine Niederlage auswies - reine Floskel ("die Besten der Liga"),
    // nicht durch die Daten gedeckt. Jetzt ausdrücklich dementiert, auch wenn kein Team betroffen ist.
    context += `Fakt: AKTUELL IST KEIN TEAM DER LIGA MEHR UNGESCHLAGEN - jedes Team hat mindestens eine Niederlage. Nenne niemanden "ungeschlagen"/"ohne Niederlage"/"makellos", auch nicht die Tabellenführer - prüfe bei jedem Team erst die mitgelieferte Bilanz, bevor du es so beschreibst.\n`;
  }
  if (games.some((g) => g.playoffTier)) context += PLAYOFF_WEEK_NOTE;
  context += championsNote(games[0].champions);
  context += `Schreibe daraus EINE Wochen-Vorschau:\n\n`;
  games.forEach((game, i) => {
    // Favorit = bessere aktuelle Sieg-Niederlage-Bilanz, NICHT die Kaderstärke-Projektion (siehe
    // favoriteByRecord() weiter oben in dieser Datei) - bei der Vorschau ist game.homeRecord/
    // awayRecord bereits der Stand VOR diesem (noch nicht gespielten) Spiel, keine Anpassung nötig.
    const favorite = favoriteByRecord(game.homeName, game.awayName, game.homeRecord, game.awayRecord, game.homeProj, game.awayProj);
    const projFavorite = game.homeProj >= game.awayProj ? game.homeName : game.awayName;
    const projDivergesFromRecord = game.homeRecord && game.awayRecord && !sameRecord(game.homeRecord, game.awayRecord) && projFavorite !== favorite;
    const homeRecord = fmtRecord(game.homeRecord) || '0-0';
    const awayRecord = fmtRecord(game.awayRecord) || '0-0';

    let line = `Spiel ${i + 1}: ${game.homeName} (Bilanz ${homeRecord}) gegen ${game.awayName} (Bilanz ${awayRecord}). ${sameRecord(game.homeRecord, game.awayRecord) ? 'Gleiche Bilanz, kein Bilanz-Favorit.' : `Bilanz-Favorit: ${favorite}.`}`;
    if (projDivergesFromRecord) {
      line += ` Nebenfakt (nicht als Favoritenrolle verkaufen): ${projFavorite} ist diese Woche auf dem Papier stärker besetzt, hat aber die schlechtere Bilanz.`;
    }

    if (game.playoffTier) line += ' ' + playoffContextText(game);
    const facts = pickFactsForGame(game, categoryUsage, '-preview', 2, 2, collectPreviewFacts);
    facts.forEach((fact) => { line += ' ' + fact.text; });
    // Zusätzlich zu den zwei Fakten, damit der Rückblick bei keinem Duell ausgelost wird und fehlt
    if (game.lastSeason) line += ' ' + lastSeasonText(game.lastSeason);
    context += line + '\n';
  });
  if (games.some((g) => g.lastSeason)) context += 'Nimm den Rückblick auf letzte Saison nur bei den ein bis drei Spielen auf, bei denen er die Geschichte trägt.\n';
  context += buildPlayoffOddsNote(playoffOdds, 'preview');
  context += '\nSchreibe jetzt die Wochen-Vorschau.';
  return context;
}

/**
 * @param {Array} games - alle Spiele der KOMMENDEN (noch nicht gespielten) Woche, angereichert mit
 *   week/homeProj/awayProj/homeRecord/awayRecord + Vorschau-Fakten (siehe buildPreviewMoments in sync-espn.mjs).
 * @param {Object} existingPreviews - bereits vorhandene Wochen-Vorschauen (week -> Eintrag), um Doppel-Calls zu vermeiden.
 * @param {Object|null} playoffOdds - Ergebnis von computePlayoffOdds() (sync-espn.mjs), oder null.
 * @returns {Promise<Object|null>} { week, headline, preview, generatedAt } oder null, wenn nichts Neues generiert wurde.
 */
export async function generateWeekPreview(games, existingPreviews, playoffOdds = null) {
  if (!ANTHROPIC_API_KEY) return null;
  if (!games.length) return null;
  const week = games[0].week;
  if (existingPreviews[week]) return null;
  try {
    const prompt = buildWeekPreviewPrompt(games, playoffOdds);
    const raw = await callClaude(prompt, WEEK_PREVIEW_SYSTEM_PROMPT, 2500, {
      recent: lastWeekTexts(existingPreviews, 'preview'), refs: refsForWeek(await loadArticles(), games, week), headline: true,
      checks: { records: Object.fromEntries(games.flatMap((g) => [[g.homeName, [fmtRecord(g.homeRecord) || '0-0']], [g.awayName, [fmtRecord(g.awayRecord) || '0-0']]])) }
    });
    const { headline, body: preview } = splitHeadline(raw);
    console.log('Wochen-Vorschau generiert für Woche', week);
    return { week, headline, preview, generatedAt: new Date().toISOString() };
  } catch (err) {
    console.error('Wochen-Vorschau fehlgeschlagen für Woche', week, ':', err.message);
    return null;
  }
}
