# Session-Log 29.12.2026 – Benachrichtigungen im Profil

Andi: Benachrichtigungen aufs Handy, im Profil ein- und ausschaltbar.

- Profil, neuer Abschnitt "Benachrichtigungen": "Neue Recaps" (Wochen-Recap und Saison-Rückblick) und "Trades", je ein Schalter.
  Gilt pro Gerät, Standard ist Aus.
- Anleitung für Android und iPhone im Profil mit dem gemeinsamen Umschalter (`osGuideHtml`), klappt bei Sperre automatisch auf.
- `push.js`: An- und Abmeldung im Browser. Wird auf profil.html und start.html geladen; frischt die Anmeldung alle 3 Tage
  und bei Teamwechsel auf. `sw.js` zeigt die Meldung und öffnet beim Antippen die passende Stelle.
- `supabase/push.sql`: Tabellen `push_subscriptions` und `push_log`, für die Website nicht lesbar. Zugriff nur über Funktionen.
- `scripts/send-push.mjs`: Versand ohne npm-Pakete, läuft als letzter Schritt in espn-sync.yml und sync-transactions.yml.
  `push_log` verhindert doppelte Meldungen, der allererste Lauf meldet nichts. Meldungen gehen nur an Geräte, die auf der
  Live-Seite angemeldet sind. Eine Panne beim Versand lässt den Sync nicht scheitern.
- Workflow "Benachrichtigung testen" (push-test.yml): Testmeldung an die Geräte eines einzigen Teams.

Einmalige Einrichtung: `supabase/push.sql` im SQL Editor ausführen, dann das GitHub-Secret `PUSH_PRIVATE_KEY` anlegen.
Das Schlüsselpaar gehört zusammen: `PUBLIC_KEY` in push.js, der Hash in push.sql und das Secret müssen gemeinsam getauscht werden,
danach muss jedes Gerät die Benachrichtigungen neu einschalten.

Geprüft: Verschlüsselung gegen den Testvektor aus RFC 8291, SQL auf einem lokalen Postgres, Versand gegen einen simulierten
Push-Dienst, Profil mit Playwright bei 320 und 390 px. Echte Zustellung auf ein Handy erst nach der Einrichtung prüfbar.
