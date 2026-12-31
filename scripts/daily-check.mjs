// Tägliche Kontrolle (Nummern 50 und 51 der Vorschlagsliste): hält den Supabase-Speicher wach und meldet per
// GitHub-Issue, wenn ein Text fehlt oder ein Sync ausbleibt. Schreibt nichts in data/ und ruft weder ESPN noch Claude auf.
// Ansehen ohne Meldung: node scripts/daily-check.mjs --dry-run
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// espn-client.mjs bricht ohne Zugangsdaten ab. Hier wird nur gelesen, darum genügen Platzhalter.
process.env.ESPN_S2 ||= 'unbenutzt';
process.env.ESPN_SWID ||= 'unbenutzt';
const { SEASON, readJsonSafe } = await import('./espn-client.mjs');
const { computeLastCompletedWeek } = await import('./sync-espn.mjs');
const { extractMoves } = await import('./transaction-analyses.mjs');

const HOUR = 3600e3, DAY = 24 * HOUR;
const FILES = ['scoreboard', 'standings', 'playoff-bracket', 'game-recaps', 'week-recaps', 'week-previews', 'transactions',
  'transaction-analyses', 'season-recap', 'season-stories', 'season-archive'];
const time = (iso) => Date.parse(iso || '') || 0;
const day = (iso) => (time(iso) ? new Date(iso).toLocaleDateString('de-CH', { timeZone: 'Europe/Zurich' }) : 'unbekannt');

/**
 * Vergleicht den Datenstand mit dem, was da sein müsste.
 * @param {Object} d - Inhalt der Dateien aus FILES, Schlüssel = Dateiname ohne .json, fehlende Datei = null.
 * @param {Date} now
 * @param {string} season
 * @returns {string[]} eine Zeile pro fehlender Sache
 */
export function findMissing(d, now, season) {
  const out = [];
  const scoreboard = d.scoreboard?.data || [];
  const done = computeLastCompletedWeek(scoreboard);
  const lastWeek = Math.max(0, ...scoreboard.map((w) => w.week));

  // Der Watchdog versucht es bis Mittwoch 11:53 UTC. Was bis Mittwoch 12:00 nicht da ist, kommt nicht mehr von selbst.
  const wednesday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12));
  while (wednesday.getUTCDay() !== 3 || wednesday > now) wednesday.setUTCDate(wednesday.getUTCDate() - 1);
  const tuesday = wednesday.getTime() - 31 * HOUR;
  // Bis zum Draft der Saison holt kein Sync etwas (waitsForDraft in espn-client.mjs), gezählt wird erst ab da.
  const plans = globalThis.PlaybookConfig.seasons, start = time(plans[season]?.events.drafted);
  const synced = (iso) => Math.max(time(iso), start);
  const month = now.getUTCMonth() + 1;
  if ((month >= 9 || month === 1) && synced(d.scoreboard?.lastUpdated) < tuesday) {
    out.push(`Der wöchentliche ESPN-Sync ist diese Woche ausgeblieben (letzter Stand: ${day(d.scoreboard?.lastUpdated)}).`);
  } else if (done > 0 && done < lastWeek) {
    // Der Sync lief, die Woche war da aber noch nicht fertig gewertet. Die Vorschau stammt vom Dienstag davor.
    const preview = d['week-previews']?.data?.[done + 1];
    if (preview && time(preview.generatedAt) < tuesday) out.push(`Woche ${done + 1} ist noch nicht ausgewertet, alle Texte dazu fehlen.`);
  }
  // Läuft der tägliche Sync nicht, gibt es auch keine Commits mehr, und nach 60 Tagen ohne Commit schaltet GitHub
  // alle Zeitpläne ab, auch diesen hier. Darum das ganze Jahr prüfen.
  if (now - synced(d.transactions?.lastUpdated) > 3 * DAY) {
    out.push(`Der tägliche Transaktions-Sync steht still (letzter Stand: ${day(d.transactions?.lastUpdated)}).`);
  }

  // Ohne Saisonwechsel überspringt der Sync im Herbst alle Wochentexte, weil es Woche 1 schon gibt
  const nextYear = Number(season) + 1, draft = time(plans[nextYear]?.events.drafted);
  if (d['season-archive']?.seasons?.[season]) {
    if (!draft && now >= Date.UTC(nextYear, 6, 15)) out.push(`Der Termin für den Draft ${nextYear} fehlt noch. Nenn ihn Claude, einen Monat davor wechselt die Seite auf die neue Saison.`);
    else if (draft && now >= draft - 31 * DAY) out.push(`Der Saisonwechsel auf ${nextYear} steht an, der Draft ist am ${day(plans[nextYear].events.drafted)}. Sag Claude Bescheid.`);
  }

  const gameRecaps = d['game-recaps']?.data || {};
  scoreboard.filter((w) => w.week <= done).forEach(({ week, games }) => {
    games.forEach((g) => {
      if (!gameRecaps[`${week}-${[g.homeId, g.awayId].sort().join('-')}`]?.recap) out.push(`Spiel-Recap Woche ${week}: ${g.homeName} gegen ${g.awayName}`);
    });
    if (!d['week-recaps']?.data?.[week]?.recap) out.push(`Wochenrückblick Woche ${week}`);
  });

  const next = scoreboard.find((w) => w.week === done + 1);
  if (next?.games.length && next.games.every((g) => g.winner === 'UNDECIDED') && !d['week-previews']?.data?.[next.week]) {
    out.push(`Vorschau auf Woche ${next.week}`);
  }

  const analyses = d['transaction-analyses'] || {};
  const moves = extractMoves(d.transactions?.data);
  moves.filter((m) => !analyses.moves?.[m.id]?.entries?.['0']?.text).forEach((m) => out.push(`Transfer-Text Woche ${m.week}: ${m.title}`));
  for (let week = 1; week <= done; week++) {
    // Ohne Transfer in der Woche und ohne früheren Trade schreibt der Sync absichtlich keine Kolumne
    const hasTopic = moves.some((m) => m.week === week || (m.kind === 'TRADE' && m.week < week));
    if (hasTopic && !analyses.weeks?.[week]) out.push(`Transfer-Kolumne Woche ${week}`);
  }

  if (lastWeek && done === lastWeek) {
    if (!d['playoff-bracket']?.champBracket?.final?.winner) out.push('Sieger des Finales im Turnierbaum');
    const recap = String(d['season-recap']?.season) === String(season) ? d['season-recap'] : {};
    if (!recap.recap) out.push('Grosser Saison-Rückblick der Liga');
    const stories = d['season-stories'];
    if (recap.recap && String(stories?.season) === String(season) && stories.champion?.[recap.champion] && !recap.championStory) out.push('Die Reise des Meisters');
    (d.standings?.data || []).filter((t) => !recap.teams?.[t.id]?.recap).forEach((t) => out.push(`Saison-Rückblick ${t.name}`));
    if (analyses.tradeBalance?.length && !analyses.crown) out.push('Krönung des besten Traders');
    if (analyses.waiverBalance?.length && !analyses.waiverCrown) out.push('Waiver-Krönung');
    if (!d['season-archive']?.seasons?.[season]) out.push(`Saison-Archiv ${season} (Awards und Rekorde)`);
  }
  return out;
}

// Ein paar kleine Abfragen auf die Tabelle, die die Seite ohnehin nutzt. Die Antwort wird nie ausgegeben, weil das
// Protokoll öffentlich ist. Adresse und öffentlicher Schlüssel stehen nur in sync.js.
const PINGS = 3;
export async function pingStorage({ fetchFn = fetch, wait = 5000 } = {}) {
  const source = await readFile(new URL('../sync.js', import.meta.url), 'utf8');
  const value = (name) => new RegExp(`${name} = '([^']+)'`).exec(source)?.[1];
  const url = value('SUPABASE_URL'), key = value('SUPABASE_ANON_KEY');
  if (!url || !key) return 'Der gemeinsame Speicher lässt sich nicht prüfen: Adresse oder Schlüssel fehlt in sync.js.';
  let ok = 0, last = '';
  for (let i = 0; i < PINGS * 2 && ok < PINGS; i++) {
    if (i) await new Promise((r) => setTimeout(r, wait));
    try {
      const res = await fetchFn(`${url}/rest/v1/draftroom_settings?select=updated_at&order=updated_at.desc&limit=1`, {
        headers: { apikey: key }, signal: AbortSignal.timeout(15000)
      });
      if (res.ok && Array.isArray(await res.json())) ok++;
      else last = `Status ${res.status}`;
    } catch (e) {
      last = e.cause?.code || e.name;
    }
  }
  console.log(`Speicher: ${ok} von ${PINGS} Abfragen beantwortet.${last ? ` Letzter Fehler: ${last}` : ''}`);
  return ok ? null : `Der gemeinsame Speicher (Supabase) antwortet nicht (${last}). Ist das Projekt pausiert, kannst du es im [Supabase-Dashboard](https://supabase.com/dashboard/projects) wieder starten.`;
}

// ---------- Meldung als GitHub-Issue ----------
const TITLE = 'Auf der Seite fehlt etwas';
const REPO = process.env.GITHUB_REPOSITORY, OWNER = process.env.GITHUB_REPOSITORY_OWNER;
const WEB = `https://github.com/${REPO}`;

async function github(method, path, body) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method, body: body && JSON.stringify(body),
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' }
  });
  if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

const bullets = (list) => list.map((x) => `- ${x}`).join('\n');
export function issueBody(list) {
  return `@${OWNER}, das fehlt gerade:\n\n${bullets(list)}\n\n`
    + `**Was du tun kannst:** Fehlende Texte holt der nächste [ESPN Sync](${WEB}/actions/workflows/espn-sync.yml) am Dienstag von selbst nach. `
    + 'Willst du nicht warten, öffne den Link, klick auf «Run workflow» und bestätige. Bleibt etwas länger liegen, frag Claude.\n\n'
    + 'Diese Meldung schliesst sich selbst, sobald alles da ist.';
}

/** Öffnet, ergänzt oder schliesst die eine Meldung. Eine E-Mail gibt es nur, wenn etwas neu fehlt oder alles wieder da ist. */
export async function report(list, api = github) {
  // Nur eigene Meldungen: im öffentlichen Repo kann jeder ein Issue mit diesem Titel eröffnen
  const open = (await api('GET', `/issues?state=open&creator=${encodeURIComponent('github-actions[bot]')}&per_page=100`))
    .find((i) => i.title === TITLE && !i.pull_request);
  if (!list.length) {
    if (!open) return 'nichts zu melden';
    await api('POST', `/issues/${open.number}/comments`, { body: 'Alles wieder da.' });
    await api('PATCH', `/issues/${open.number}`, { state: 'closed', state_reason: 'completed' });
    return `Meldung ${open.number} geschlossen`;
  }
  const body = issueBody(list);
  if (!open) return `Meldung ${(await api('POST', '/issues', { title: TITLE, body, assignees: [OWNER] })).number} eröffnet`;
  const known = new Set((open.body || '').split(/\r?\n/));
  const added = list.filter((x) => !known.has(`- ${x}`));
  if ((open.body || '').replace(/\r/g, '') === body) return `Meldung ${open.number} ist aktuell`;
  await api('PATCH', `/issues/${open.number}`, { body });
  if (added.length) await api('POST', `/issues/${open.number}/comments`, { body: `Neu dazugekommen:\n\n${bullets(added)}` });
  return `Meldung ${open.number} nachgeführt`;
}

async function sendTest() {
  const { number } = await github('POST', '/issues', {
    title: 'Testmeldung der täglichen Kontrolle', assignees: [OWNER],
    body: `@${OWNER}, das ist nur ein Test. Kommt diese Meldung bei dir an, erfährst du künftig auf diesem Weg, wenn auf der Seite ein Text fehlt.`
  });
  await github('PATCH', `/issues/${number}`, { state: 'closed', state_reason: 'completed' });
  console.log(`Testmeldung ${number} geschickt.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const storage = await pingStorage();
  const data = Object.fromEntries(await Promise.all(FILES.map(async (f) => [f, await readJsonSafe(`${f}.json`, null)])));
  const list = [...(storage ? [storage] : []), ...findMissing(data, new Date(), SEASON)];
  console.log(list.length ? `Es fehlt:\n${bullets(list)}` : 'Alles da.');
  if (!process.argv.includes('--dry-run')) {
    if (process.env.TEST_MESSAGE === 'true') await sendTest();
    console.log(await report(list));
  }
}
