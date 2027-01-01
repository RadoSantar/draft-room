# 31.12.2026: «Was wäre möglich gewesen?» in der Draft-Rückschau

- `power-rankings.html`, Draft-Rückschau: zwei neue Abschnitte. «Was wäre möglich gewesen?» zeigt pro Team die beste Startelf, die an den echten Draft-Plätzen zu haben war. «Wer am meisten herausgeholt hat» vergleicht alle Teams damit.
- Regel (`possibleDraft` in `season.js`): An jedem Platz ist nur zu haben, wer innert der nächsten zehn Picks (`REACH`) wirklich wegging. Ohne Grenze hätten fast alle Teams denselben perfekten Draft. Die anderen Teams picken wie im echten Draft.
- `scripts/draft-points.mjs` holt volle Saisonpunkte der gedrafteten Spieler nach `data/draft-points.json`, auch für Wochen ohne Kader. Läuft nach beiden Syncs, holt nur bei einer neuen Woche etwas und schreibt nichts, wenn ESPNs Punkte nicht zum Archiv passen.
- Bis zum ersten Lauf rechnet die Seite mit `season-stats.json` und schreibt «Vorläufig» dazu.
- Offen: Der echte ESPN-Abruf ist nur mit Testdaten geprüft, vor allem für Defenses (negative IDs).
