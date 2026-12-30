// Schickt Benachrichtigungen (Web Push) an alle, die sie auf profil.html eingeschaltet haben.
// Läuft nach jedem Sync, der data/ auf main gepusht hat. Anlässe:
//   recap: neuer Wochen-Recap (mit dem Ergebnis des eigenen Teams) oder Saison-Rückblick
//   trade: neuer Trade in der Liga
// Was schon gemeldet wurde, merkt sich die Datenbank (push_claim in supabase/push.sql). Mehrfaches
// Ausführen verschickt also nichts doppelt, und der allererste Lauf verschickt gar nichts.
//
// Testen, erreicht nur die Geräte eines einzigen Teams:
//   PUSH_PRIVATE_KEY=… node scripts/send-push.mjs --test "Buhaaner" [live|test]
import { createCipheriv, createECDH, createHash, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SUBJECT = 'https://radosantar.github.io/draft-room/';
const DATA = new URL('../data/', import.meta.url);

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const readJson = (file) => readFile(new URL(file, DATA), 'utf8').then(JSON.parse).catch(() => null);

/* ---- Web Push: Verschlüsselung (RFC 8291, aes128gcm) und Absender-Nachweis (VAPID, RFC 8292) ---- */
export function encrypt(payload, p256dh, auth, { salt = randomBytes(16), privateKey } = {}) {
  const ecdh = createECDH('prime256v1');
  if (privateKey) ecdh.setPrivateKey(privateKey); else ecdh.generateKeys();
  const own = ecdh.getPublicKey();
  const theirs = Buffer.from(p256dh, 'base64url');
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), theirs, own]);
  const ikm = Buffer.from(hkdfSync('sha256', ecdh.computeSecret(theirs), Buffer.from(auth, 'base64url'), info, 32));
  const key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
  const cipher = createCipheriv('aes-128-gcm', key, nonce);
  const body = Buffer.concat([cipher.update(payload), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head);
  head.writeUInt32BE(4096, 16);
  head[20] = own.length;
  return Buffer.concat([head, own, body]);
}

export function vapidHeader(endpoint, privateKey, now = Date.now()) {
  const ecdh = createECDH('prime256v1');
  ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'));
  const pub = ecdh.getPublicKey();
  const key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: privateKey, x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) } });
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: SUBJECT };
  const input = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify(claims));
  const signature = sign('sha256', Buffer.from(input), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${input}.${b64(signature)}, k=${b64(pub)}`;
}

/* ---- Anlässe ---- */
export function collectEvents({ weekRecaps, scoreboard, seasonRecap, transactions }) {
  const events = [];
  const recaps = Object.values(weekRecaps?.data || {}).filter((r) => r.headline && r.generatedAt).sort((a, b) => a.week - b.week);
  recaps.forEach((r, i) => {
    const games = (scoreboard?.data || []).find((w) => w.week === r.week)?.games || [];
    events.push({
      key: `recap-${r.generatedAt.slice(0, 4)}-${r.week}`, topic: 'recap', send: i === recaps.length - 1,
      message: (team) => {
        const g = games.find((x) => x.winner !== 'UNDECIDED' && (x.homeName === team || x.awayName === team));
        const home = g?.homeName === team;
        const own = g ? `${team} ${home ? g.homeScore : g.awayScore}:${home ? g.awayScore : g.homeScore} ${home ? g.awayName : g.homeName}\n` : '';
        return { title: `Der Recap zu Woche ${r.week} ist da`, body: own + r.headline, url: `schedule.html#week-recap-${r.week}`, tag: 'recap' };
      }
    });
  });
  if (seasonRecap?.headline) {
    const teams = Object.values(seasonRecap.teams || {});
    events.push({
      key: `season-${seasonRecap.season}`, topic: 'recap', send: true, replacesRecap: true,
      message: (team) => {
        const own = teams.find((t) => t.name === team && t.headline);
        return {
          title: own ? 'Dein Saison-Rückblick ist da' : 'Der Saison-Rückblick ist da',
          body: own ? own.headline : seasonRecap.headline,
          url: own ? `schedule.html#season-recap-team-${own.id}` : 'schedule.html#season-recap-main', tag: 'recap'
        };
      }
    });
  }
  (transactions?.data || []).filter((t) => t.type === 'TRADE').forEach((t) => {
    events.push({
      key: t.id, topic: 'trade', send: true,
      message: () => ({ title: t.title, body: t.detail, url: 'power-rankings.html?view=transfers', tag: t.id })
    });
  });
  return events;
}

// Finale: Recap und Saison-Rückblick kommen im selben Lauf, dann reicht der Rückblick.
export function pickEvents(events, freshKeys) {
  const fresh = events.filter((e) => e.send && freshKeys.includes(e.key));
  const season = fresh.some((e) => e.replacesRecap);
  return fresh.filter((e) => !(season && e.topic === 'recap' && !e.replacesRecap));
}

/* ---- Versand ---- */
async function main() {
  const privateKey = (process.env.PUSH_PRIVATE_KEY || '').trim();
  if (!privateKey) { console.log('PUSH_PRIVATE_KEY fehlt, keine Benachrichtigungen.'); return; }
  const token = createHash('sha256').update('draftroom-push:' + privateKey).digest('hex');
  const syncJs = await readFile(new URL('../sync.js', import.meta.url), 'utf8');
  const baseUrl = process.env.PUSH_DB_URL || syncJs.match(/SUPABASE_URL = '([^']+)'/)[1];
  const apiKey = syncJs.match(/SUPABASE_ANON_KEY = '([^']+)'/)[1];
  const rpc = async (name, args) => {
    const res = await fetch(`${baseUrl}/rest/v1/rpc/${name}`, {
      method: 'POST', headers: { apikey: apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: token, ...args })
    });
    if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
    return res.status === 204 ? null : res.json();
  };
  const push = async (sub, msg) => {
    const res = await fetch(sub.endpoint, {
      method: 'POST', redirect: 'error', body: encrypt(Buffer.from(JSON.stringify(msg)), sub.p256dh, sub.auth),
      headers: { Authorization: vapidHeader(sub.endpoint, privateKey), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' }
    });
    if (res.status === 404 || res.status === 410) { await rpc('push_remove', { p_endpoint: sub.endpoint }); return 'abgemeldet'; }
    if (!res.ok) throw new Error(`Push-Dienst antwortet ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return 'zugestellt';
  };
  // Adressen der Geräte nie ausgeben: Die Logs dieses Repos sind öffentlich.
  const sendAll = async (subs, messageFor) => {
    const counts = {};
    for (const sub of subs) {
      let result;
      try { result = await push(sub, messageFor(sub.team)); } catch (e) { result = 'fehlgeschlagen'; console.error(e.message); }
      counts[result] = (counts[result] || 0) + 1;
    }
    console.log('Geräte:', subs.length, JSON.stringify(counts));
    return counts;
  };

  const testAt = process.argv.indexOf('--test');
  if (testAt >= 0) {
    const team = process.argv[testAt + 1];
    const site = process.argv[testAt + 2] || 'live';
    if (!team) throw new Error('--test braucht einen Teamnamen');
    const subs = (await rpc('push_list')).filter((s) => s.team === team && s.site === site);
    const counts = await sendAll(subs, () => ({ title: 'Testmeldung', body: `Benachrichtigungen für ${team} funktionieren.`, url: 'profil.html', tag: 'test' }));
    if (!counts.zugestellt) process.exitCode = 1;
    return;
  }

  const [weekRecaps, scoreboard, seasonRecap, transactions] = await Promise.all(
    ['week-recaps.json', 'scoreboard.json', 'season-recap.json', 'transactions.json'].map(readJson));
  const events = collectEvents({ weekRecaps, scoreboard, seasonRecap, transactions });
  await rpc('push_list'); // Erst prüfen, ob die Datenbank antwortet: Was push_claim liefert, gilt als gemeldet.
  const todo = pickEvents(events, await rpc('push_claim', { p_keys: events.map((e) => e.key) }));
  if (!todo.length) { console.log('Nichts Neues zu melden.'); return; }
  // GitHub Pages braucht nach dem Push etwa eine Minute, bis der neue Text auf der Seite steht.
  await new Promise((r) => setTimeout(r, Number(process.env.PUSH_WAIT_MS ?? 120000)));
  const subs = (await rpc('push_list')).filter((s) => s.site === 'live');
  for (const e of todo) {
    console.log('Melde', e.key);
    await sendAll(subs.filter((s) => s.topics.includes(e.topic)), e.message);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
