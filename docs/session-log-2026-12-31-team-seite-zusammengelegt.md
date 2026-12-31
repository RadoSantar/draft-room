# 31.12.2026: «Mein Team» und Team-Seite sind eine Seite

Auftrag von Andi: Es gab zwei Team-Seiten. Das Aussehen der Team-Seite gefällt besser, «Mein Team» hatte mehr Infos.

- **Adressen**: `team.html?team=NAME` zeigt ein Team, `team.html?mein` das eigene, `team.html` die Liste. `my-team.html` leitet nur
  noch auf `?mein` weiter (Lesezeichen, geteilte Links, gespeicherte Startansicht). Der gespeicherte Wert der Startansicht heisst
  weiterhin `my-team.html`. Menü und Kachel zeigen direkt auf `?mein`. Im Menü ist beim eigenen Team «Mein Team» markiert, sonst «Teams».
- **Persönlicher Teil** (`team-tips.js`, neu, nur beim eigenen Team): Duell der Woche, beste Aufstellung mit Umschalter, dazu als
  Aufklapp-Knöpfe Stärken und Schwächen, Free Agents, Trade-Ideen, Waiver Wire und frühere Tipps. Kommentare in
  `scripts/sync-espn.mjs`, die `my-team.html` nennen, meinen heute diese Datei (absichtlich nicht angefasst, Finale-Sync am 5.1.).
- **Für alle Teams neu**: Playoff-Kachel (bis zum Finale, ab Woche 8) und mehr Saison-Zahlen, auf Andis Wunsch alle zusammen im Kachel-Block zuoberst. Resultate zeigen zuerst 5 Spiele.
- **Nach dem Finale**: «Diese Woche» und die Tipps verschwinden, es bleiben die früheren Tipps. Dazu kommen Wrapped und Saisonreise
  sowie bester Spieler und bester Pickup, jetzt bei jedem Team. Vorher testen: `team.html?mein&saisonende`.
- **Weggelassen**: Playoff-Liste aller Teams (steht auf Start und im Spielplan), zweite Resultate-Tabelle im Rückblick, ADP bei Free Agents und Waiver Wire.
- **Knöpfe statt Links** (Andi): Vergleich, Draft Recap, Spielplan und Gegner sind Knöpfe (`.tm-more`). Links stehen nur noch im Fliesstext.
- **Behoben**: Bei den Trade-Ideen stand «Vorteil für dich», wenn man mehr abgab als bekam. Jetzt umgekehrt.

Geprüft mit Playwright bei 320, 390 und 1100 px, alle zehn Teams als eigenes Team, Zustand nach dem Finale mit erfundenen Siegern,
Free Agents mit erfundener ESPN-Antwort (ESPN ist aus der Cloud nicht erreichbar).
