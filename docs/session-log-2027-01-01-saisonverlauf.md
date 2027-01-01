# 1.1.2027: Saisonverlauf als Kurve (Nummer 29)

- `schedule.html`, unter der Tabelle: neues Kapitel «Saisonverlauf» (`#saisonverlauf`). Eine Linie pro Team zeigt den Platz in der Liga-Tabelle nach jeder Woche der Liga-Phase. Das eigene Team ist hervorgehoben, ein zweites lässt sich antippen und vergleichen. Ohne gewähltes Team ist das erstplatzierte markiert.
- Umschalter «Liga» und «Nach Conference» (Andis Wunsch): bei der Conference stehen NFC und AFC untereinander, je Platz 1 bis 5, sortiert wie `confStandings` im Sync.
- Code in `saisonverlauf.js`. `places()` rechnet die Plätze aus `data/scoreboard.json`, es gibt keine neue Datendatei. Gleiche Reihenfolge wie `sortByRecord()` in `scripts/sync-espn.mjs`: wird dort etwas geändert, hier nachziehen.
- Es zählen nur vollständig gewertete Wochen. Unter zwei Wochen bleibt das Kapitel ausgeblendet, in einer neuen Saison erscheint es also nach Woche 2.
- Bis 560px Breite stehen rechts nur die Logos, der Name erscheint nach dem Antippen oben.
- Die Verlaufstabellen unter Power Rankings sind unverändert.
- Geprüft: Plätze aller 15 Wochen gegen `sortByRecord()`, dazu 300 zufällige Saisons mit Gleichständen, Endstand gegen `standings.json`. Darstellung mit Playwright bei 360 und 1000px.
