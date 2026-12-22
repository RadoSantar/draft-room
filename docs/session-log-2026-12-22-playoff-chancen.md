# Session-Log 22.12.2026: Playoff-Chancen in den Wochentexten

Wunsch von Andi für die nächste Saison: Die Texte sollen immer wieder auf die Playoffs und die Chancen eingehen, nach
Woche 10 intensiver (letztes Saisondrittel).

## Wann (`playoffFocus()` in `generate-recaps.mjs`)
- Nach Woche 4 und 7 im Wochenüberblick, nach Woche 5 und 8 in der Vorschau: 1-2 Sätze Zwischenstand.
- Ab Abschluss von Woche 10 in jedem Überblick und jeder Vorschau: 2-3 Sätze, Hauptthema. Ab Woche 13 auch die Schlagzeile.
- Spiel-Recaps ab Woche 10: ein Satz, wenn sich die Chance um mindestens 10 Prozentpunkte bewegt oder ein Team fix
  dabei bzw. raus ist.
- Nach Woche 15: Überblick mit der Entscheidung. Wochen 16/17 bleiben beim Playoff-Text aus PR 4.

## Wie (`computePlayoffOdds()` in `sync-espn.mjs`)
- 10'000 Durchläufe des echten Restspielplans, Top 2 je Conference, Tiebreaker wie in der Tabelle (`sortByRecord()`).
- Teamstärke = Punkteschnitt der Saison, zum Liga-Schnitt gezogen. Kader, Verletzungen und Byes fliessen nicht ein,
  deshalb sind die Zahlen in den Texten auf 5% gerundet.
- "Sicher" und "raus" kommen nicht aus der Simulation, sondern aus `computeClinchStatus()`.

## Geprüft
- Mit den Daten 2026 für jede Woche 1-15 nachgerechnet: kein Team fälschlich "sicher" oder "raus".
- Die Prompts sind geprüft, die fertigen Claude-Texte nicht (kein API-Key in der Umgebung).

## Nebenbei behoben
- `findPlayoffRaceFact()` zählte in der Vorschau ein Restspiel zu wenig, Teams konnten eine Woche zu früh als
  eliminiert gelten.
- Im Recap von Woche 15 konnte ein ausgeschiedenes Team mit gleicher Bilanz noch als "nicht rechnerisch raus" gelten.
