# Session-Log 29.12.2026 – Turnierbaum, Consolation Bracket Woche 17, Wochen-Buttons

Andi: Playoffs als Turnierbaum, Playoffs / Spiel um Platz 3 / Consolation Bracket getrennt, Woche 17 der
Consolation Bracket fehlte im Reiter "Playoffs". Abgeschlossene Wochen sollen wie Buttons aussehen.

- `scripts/sync-espn.mjs` `buildPlayoffBracket()`: `consBracket` hat neu `duel56/duel78/duel910` (Woche 16) und
  `place56/place78/place910` (Woche 17). Vorher standen unter `place*` die Duelle der Woche 16.
  Paarungen Woche 17: Sieger 5/6 – Sieger 7/8 (Platz 5/6), Verlierer 5/6 – Sieger 9/10 (Platz 7/8),
  Verlierer 7/8 – Verlierer 9/10 (Platz 9/10). Deckt sich mit den Paarungen im ESPN-Scoreboard.
- Folge für `season-recap.mjs`: `finalPlacements()` liest `place*`, die Endplatzierung im Saison-Rückblick
  stützt sich damit auf Woche 17. Vorher wäre sie aus Woche 16 gekommen und für mehrere Teams falsch gewesen.
- `data/playoff-bracket.json` mit den vorhandenen Sync-Daten neu erzeugt (Seeds und Titel-Bracket unverändert).
- `schedule.html`: drei Abschnitte, Turnierbaum mit Verbindungslinien, nach dem Spiel steht der Platz beim Team.
  Über den Partien im Spielplan steht das konkrete Spiel ("Spiel um Platz 5/6") statt "Platzierungsspiel".
  Abgeschlossene Wochen: ganzer Kopf ist ein Button mit Pfeil, offen dunkel eingefärbt.
- Die drei Playoff-Abschnitte sind mit denselben Buttons einklappbar (`.fold-btn`), anfangs alle offen. Ist genau einer
  offen, stellt `updateBracketSolo()` ihn über die Klasse `is-solo` deutlich grösser dar.
- `index.html` (Regeln & Guide): Beispiel zeigte noch 5–10, 6–9, 7–8, jetzt das echte Format.

Nachtrag nach Andis Rückmeldung: Woher ein Team kommt ("Verlierer Halbfinale A") steht nur noch als Platzhalter, solange
das Team offen ist. Beide Runden der Consolation Bracket heissen einheitlich "Duell um Platz 5/6" usw.

Geprüft mit Playwright bei 320, 360, 412 und 1000 px, mit den Ständen vor Woche 16, heute und nach Woche 17.
