# 31.12.2026: «Mein Team» und Team-Seite sind eine Seite

Auftrag von Andi: Es gab zwei Team-Seiten. Das Aussehen der Team-Seite gefällt besser, «Mein Team» hatte mehr Infos.

- **Adressen**: `team.html?team=NAME` zeigt ein Team, `team.html?mein` das eigene, `team.html` die Liste. `my-team.html` leitet nur
  noch auf `?mein` weiter (Lesezeichen, geteilte Links, gespeicherte Startansicht). Der gespeicherte Wert der Startansicht heisst
  weiterhin `my-team.html`. Menü und Kachel zeigen direkt auf `?mein`. Im Menü ist beim eigenen Team «Mein Team» markiert, sonst «Teams».
- **Persönlicher Teil** (`team-tips.js`, neu, nur beim eigenen Team): Duell der Woche, beste Aufstellung mit Umschalter, dazu als
  aufklappbare Zeilen Stärken und Schwächen, Free Agents, Trade-Ideen, Waiver Wire und frühere Tipps. Kommentare in
  `scripts/sync-espn.mjs`, die `my-team.html` nennen, meinen heute diese Datei (absichtlich nicht angefasst, Finale-Sync am 5.1.).
- **Aufbau** (Andi): zuoberst vier Kacheln (Bilanz, Punkte, Schnitt, Beste Woche) und die Playoff-Kachel (ab Woche 8, bis zum Finale). Darunter
  einklappbare Kapitel: Diese Woche, Resultate, Statistiken, Kader, Tipps, Transfers, Titel. Zu Beginn ist nur «Diese Woche» offen, bei anderen Teams «Gegen dein Team», gemerkt wird
  nichts (Andi wollte «Abschnitte merken» am 29.12. nicht). Direktlinks wie `team.html?mein#kader` öffnen das Kapitel.
- **Statistiken**: neu sind Punkte-Rang, Gegner-Schnitt, höchster Sieg, höchste Niederlage, Glück oder Pech, beste Einzelwoche und stärkste Starter (nur Starter, anders als «Stärken und Schwächen» mit dem ganzen Kader).
  Die Spieler-Kacheln laden erst beim Öffnen, weil `transaction-analyses.json` gross ist.
- **Nach dem Finale**: «Diese Woche» und die Tipps verschwinden, es bleiben die früheren Tipps. Dazu kommen Wrapped und Saisonreise
  (bester Spieler und bester Pickup stehen jetzt immer in den Statistiken). Vorher testen: `team.html?mein&saisonende`.
- **Weggelassen**: Playoff-Liste aller Teams (steht auf Start und im Spielplan), zweite Resultate-Tabelle im Rückblick, ADP bei Free Agents und Waiver Wire.
- **Knöpfe statt Links** (Andi): Vergleich, Draft Recap, Spielplan und Gegner sind Knöpfe (`.tm-more`). Links stehen nur noch im Fliesstext.
- **Behoben**: Bei den Trade-Ideen stand «Vorteil für dich», wenn man mehr abgab als bekam. Jetzt umgekehrt.

Geprüft mit Playwright bei 320, 390 und 1100 px, alle zehn Teams als eigenes Team, Zustand nach dem Finale mit erfundenen Siegern,
Free Agents mit erfundener ESPN-Antwort (ESPN ist aus der Cloud nicht erreichbar).

## Nachtrag: Award «Härtester Spielplan»

Neu in `awards()` (season.js) für die Hall of Fame: meiste Gegenpunkte pro Woche in der Liga-Phase. Im Wrapped ausgelassen, weil dort die
Medaille «Dickes Fell» dasselbe auszeichnet. Für 2024 und 2025 gibt es keine Gegenpunkte. Damit die Werte
von 2026 bleiben, gibt es das Saison-Archiv (nächster Abschnitt).

## Nachtrag: Saison-Archiv, Awards pro Jahr, Rekorde seit 2026

- `data/season-archive.json`: pro Jahr Teamnamen, Endstand, Bestwerte, Awards und Rekorde. Geschrieben von `scripts/archive-season.mjs`
  als eigener Schritt im ESPN-Sync (`continue-on-error`), sobald das Finale entschieden ist. Andere Jahre bleiben unberührt.
  Format und Rechnung stehen in `season.js`. Neue Felder pro Jahr sind möglich (Saison-Archiv, Nummer 52, ist damit nicht gebaut).
- Von Hand in `data/league-history.json` Eingetragenes hat Vorrang. Sonst ergänzt das Archiv die fehlenden Jahre.
- Team-Seite: Kapitel «Awards» pro Saison. Für 2024 und 2025 nur die vier Awards, die ESPNs Hall of Fame hergibt.
- Hall of Fame, Tab «Ewig»: «Rekorde seit 2026» (neun Stück) und Awards bei jeder früheren Saison.
- Beim Wechsel auf 2027 `SEASON` in `scripts/espn-client.mjs` und die Jahreszahlen in `team.html` und `hall-of-fame.html` zusammen erhöhen.
- Geprüft bei 320, 390 und 1100 px, dazu mit erfundenem Finale und mit leerer neuer Saison. Der echte Lauf steht am 5.1.2027 an.

## Nachtrag: Team der Woche

Award «Dauergast im Team der Woche» und Rekord `week-team`: Nominationen je Team aus `data/weekly-lineups.json`, Bankspieler zählen mit
(gleiche Zählung wie im Wrapped, dort ist der Award deshalb ausgelassen). `awards()` und `records()` brauchen dafür `d.lineups`.

## Nachtrag: Wochen-Awards

Neun Awards, die jede Woche neu vergeben werden (`weekAwards()` in season.js, Archivfeld `weekAwards`, nur Wochen mit entschiedenen Spielen).
Bei Gleichstand zählt die Woche für alle. Zähler auf jeder Team-Seite im Kapitel «Awards», Bestenliste in der Hall of Fame unter «Diese Saison».
Für 2024 und 2025 gibt es keine Wochenzahlen.

## Nachtrag 1.1.2027

Kachel «Tipp für deinen Kader» unter «Diese Woche» entfernt (Andi): Schwächste Position und freie Spieler stehen schon im Kapitel «Tipps».
