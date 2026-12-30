# Session-Log 30.12.2026 – Schlagzeilen: immer die drei neuesten

Andi: Die Schlagzeilen auf der Startseite sollen immer die drei aktuellsten zeigen: eigenes Spiel, Transfers, Spieltag
(Rückblick, oder die Vorschau, sobald sie verfügbar ist).

- `start.html`: genau drei Einträge in dieser Reihenfolge, jeder für sich der neueste. Die Woche steht am Eintrag, nicht mehr im Titel.
- Spieltag: Rückblick am Dienstag, ab Mittwoch die Vorschau. Gleiche Freigabe wie im Spielplan, darum liegen
  `WEEK_DATES` und `weekRevealDate()` jetzt in `shared.js`. Zum Saisonstart 2027 dort die Termine ersetzen.
- Nach dem Finale gibt es keine Vorschau mehr: Dann ersetzt «Deine Saison» das eigene Spiel und der Saison-Rückblick den Spieltag.
- `schedule.html`: Die Vorschau hat neu die Sprungmarke `#week-preview-N`.
- Cache-Busting: theme.css/shared.js auf `?v=20261230a`.

Geprüft mit Playwright bei 390 px: Dienstag, Mittwoch, nach dem Finale (simuliert), fehlende Daten, ohne Team.
