# Verletzte Spieler (2.1.2027)

- Neu `data/injuries.json`: wer pro Woche verletzt gefehlt hat, geschrieben vom Dienstags-Sync (`scripts/injuries.mjs`, `updateInjuries()` in `sync-espn.mjs`). Aufbau steht im Kopf von `injuries.mjs`. ESPN kennt nur den heutigen Status, darum wird er nach jeder Woche festgehalten.
- Wochen 2 bis 16 der Saison 2026 einmalig aus der Git-Geschichte von `roster.json` nachgetragen. Für Woche 1 gibt es keinen Status. Die Bye-Wochen 2026 sind aus den Punkten abgeleitet, ab 2027 kommen sie von ESPN (noch nie live gelaufen).
- Gefehlt heisst: 0 Punkte, keine Bye-Woche, Status vor oder nach der Woche auf verletzt. Bei «fraglich» nur, wenn der Spieler sonst mindestens 5 Punkte im Schnitt macht.
- Ab 4 verpassten Spielen (`HURT_GAMES` in `season.js`) gilt ein Pick nicht mehr als Fehlgriff: Hall of Fame, Team-Seite, Wrapped, Saison-Archiv. Draft-Rückschau: neuer Block «Verletzungspech».
- Tipps auf der Team-Seite: Wer auf O, IR oder SUSP steht, ist nicht mehr in der besten Aufstellung, in Trade-Ideen, unter den Free Agents oder in der Kaderstärke. Gleiches im Sync (`buildOptimalLineup`, `fetchTopFreeAgent`).
- Texte: Die Spiel-Recaps zählen verletzte Wochen beim Draft-Flop nicht mehr. Transfer-Texte bekommen «fehlte verletzt in …» als Fakt und sollen es als Pech erzählen.
- Saisonwechsel: Die Datei beginnt beim ersten Sync der neuen Saison von selbst neu (Feld `season`).

## Transfers (Andis Wahl: Ausfälle gutschreiben)

- `sideWindow()` in `transaction-analyses.mjs`: Jedes verletzt verpasste Spiel zählt mit dem Schnitt der gespielten Spiele (Wochen mit 0 Punkten zählen nicht mit). `net` enthält die Gutschrift, `credit` nennt sie einzeln. Gilt für Nachbewertungen, beide Wertungen und die Kronen.
- Neuzugänge: nur solange sie im Kader des neuen Teams sind. Abgänge: nur bei Trades. Wer für einen Claim einen Verletzten entlässt, wird dafür nicht belastet.
- Alte Nachbewertungen behalten ihre Zahl, weil ihr Text dazu gehört.
- `moves[id].hurt`: Anzeige «Verletzt gefehlt» im Transfermarkt. Die Sofort-Analyse kennt Ausfälle vor dem Transfer, die Kolumne auch die bei älteren Trades.
- Wertungen und `hurt` für Woche 16 einmalig von Hand nachgerechnet (ohne ESPN). «Bester» und «schlechtester» Transfer sind bei den Claims erst nach dem nächsten Sync ganz genau.
- Fairness-Rechner (`index.html`): zeigt den Verletzungsstatus von ESPN, rechnet ihn aber nicht ein.
