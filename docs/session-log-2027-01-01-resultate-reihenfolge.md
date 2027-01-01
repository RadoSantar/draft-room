# 1.1.2027: Resultate stehen überall wie im Spielplan

Andi fiel auf, dass bei den Resultaten der Sieger immer links steht (Woche 15: Queen und Hopp Schwiiz gehören nach rechts).
Die Titelseite sortierte absichtlich so. News-Artikel, Startseite und Suche nahmen Heim und Auswärts von ESPN, und das ist bei
38 von 75 Spielen der Liga-Phase umgekehrt zu unserem Spielplan.

- Massgeblich ist unser Spielplan, nicht ESPN. Er liegt jetzt als `SCHEDULE` in shared.js (vorher in schedule.html).
- `planGame(woche, spiel)` in shared.js dreht ein Spiel aus scoreboard.json oder game-recaps.json auf diese Seiten. Wochen 16
  und 17 stehen nicht im festen Spielplan und behalten die Reihenfolge von ESPN, wie im Spielplan auch.
- Titelseite: Der Sieger ist weiterhin hervorgehoben, steht aber auf seiner Seite.
- Unverändert: Kurzresultate ohne Teamnamen in den News-Listen (passend zum Titel, Siegerpunkte zuerst), «Höchster/Knappster
  Sieg» in der Hall of Fame und alle Ansichten aus Sicht des eigenen Teams.
- PR 56 baut den Spielplan aus ESPN. Für 2026 muss dort `SCHEDULE` massgeblich bleiben, und es darf nur für 2026 gelten.

Geprüft mit Playwright: alle 80 gespielten Partien in Spielplan, News-Artikel und Titelseite gleich, Startseite mit drei Teams.
