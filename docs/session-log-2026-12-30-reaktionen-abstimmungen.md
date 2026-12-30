# Session-Log 30.12.2026: Reaktionen und Abstimmungen

Auftrag von Andi: Reaktionen (🔥 😂 💀) auf Recaps und Trades, dazu Abstimmungen, z.B. über den Draft-Termin.

- **Speicher** `supabase/liga.sql`: Tabellen sind gesperrt, alles läuft über Funktionen. Jede Zeile gehört zu `live` oder
  `test`, die Testseite berührt also nie echte Stimmen.
- **Liga-Code**: ein zufälliger Code pro Team, geprüft auf dem Server (`liga_check`). Einmal pro Gerät eingeben, entweder im
  Profil oder beim ersten Reagieren. Das Tippspiel soll denselben Code nutzen und bekommt einen eigenen Abschnitt in liga.sql.
- **Reaktionen** (`liga.js`): hängen am Teilen-Knopf (`shareButtonHtml`), der Schlüssel ist dessen Sprungziel. Dadurch zeigen
  Startseite und Spielplan denselben Stand. Eine Reaktion pro Team und Text, nochmals antippen nimmt sie zurück. Vorschauen
  haben keine Reaktionen.
- **Abstimmungen** (`abstimmungen.html`): Jedes Team darf eine starten, beenden darf nur, wer sie gestartet hat. Alle sehen,
  wer was gewählt hat. Die Startseite weist darauf hin, bis das eigene Team abgestimmt hat.
- **Ohne eingerichteten Speicher**: Live bleiben Reaktionen ausgeblendet. Auf der Testseite läuft ein Probebetrieb, der nur
  auf dem Gerät speichert und eine erfundene Beispiel-Abstimmung zeigt.

## Vor dem Livegang
1. Andi führt `supabase/liga.sql` im SQL Editor aus. Am Schluss steht dort die Liste mit den Codes.
2. Jedes Team bekommt nur den eigenen Code.
3. Ist «Offline lesbar» auf main: `abstimmungen.html` und `liga.js` in `FILES` in sw.js ergänzen.

Geprüft: liga.sql in einem lokalen Postgres (PGlite) mit der Rolle anon, die Seiten mit Playwright gegen dieses Postgres bei
320, 390 und 1100 px. Nicht geprüft: das echte Supabase-Projekt, der Host ist aus der Cloud gesperrt.
