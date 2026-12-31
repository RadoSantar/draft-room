# Grosser Liga-Rückblick und Reise des Meisters (31.12.2026)

Wunsch von Andi: zum Saisonabschluss eine allgemeine Liga-Geschichte in den News, die grösste von allen, dazu die Reise des Meisters.

- Texte von Hand in `data/season-stories.json`:
  - `league`: `title`, `text` (rund 3600 Wörter) und `parts`. `{{finale}}`, `{{ton}}`, `{{platz3}}`, `{{platz5}}`, `{{platz7}}`,
    `{{platz9}}`, `{{schluss}}` werden durch den Baustein des Siegers ersetzt, `{sieg}`, `{niederlage}`, `{differenz}`, `{held}`,
    `{heldPunkte}` durch die Zahlen des Spiels. `{{nachtrag}}` erscheint nur, wenn Woche 17 einen genannten Rekord bricht.
  - `champion`: je eine Fassung für Buhaaner und TM06, rückwärts erzählt vom Ring bis zum Draft.
- `finishLeague()` in `scripts/season-recap.mjs` setzt alles ein, sobald alle fünf Spiele der Woche 17 entschieden sind, ohne API-Key.
  Claude schreibt den Liga-Text nur noch, wenn keiner da ist. Ergebnis in `data/season-recap.json`: `recap`, `championStory`.
- Adressen: `news.html#2026-saison` und `news.html#2026-saison-meister`. Beide auch im Spielplan und in der Suche. Die Startseite
  zeigt nur den Einstieg und verlinkt auf den ganzen Artikel.
- `**fett**` am Absatzanfang wird in `articleHtml()` zu fettem Text (nur dafür gedacht).
- Geprüft mit nachgestellter Woche 17: beide Meister, alle Platzierungsspiele in beide Richtungen, gebrochene Rekorde, Anzeige bei 390 Pixeln.
  Resultate und Verweise per Skript gegen `data/scoreboard.json`.

## Offen
- Nach dem Sync vom 5.1.2027 gegenlesen, vor allem die Abschnitte zu Finale und Plätzen.
- Für 2027 neu schreiben und `season` erhöhen.
