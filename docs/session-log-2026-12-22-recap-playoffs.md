# Session-Log 22.12.2026: Recap Woche 15 mit Playoff-Rennen

- `data/week-recaps.json`, Woche 15: Schlagzeile und Text von Hand neu geschrieben (Wunsch von Andi). Thema: wer die
  Playoffs erreicht hat und wie knapp es wurde. Die Schlagzeile ist zugleich der Aufmacher auf `start.html`.
- Der Dienstags-Sync überschreibt den Text nicht: `generateWeekRecap()` überspringt Wochen, die schon einen Recap haben.
- Nachgerechnet aus `data/scoreboard.json`: NFC #2 Apukalypse Now vor Hopp Schwiiz (beide 7-8, H2H 1-1,
  Points For 2267 zu 2232). Bei einem Sieg von Tackleberry Finn gegen Buhaaner wäre Hopp Schwiiz mit 3-1 im
  Dreiervergleich weitergekommen. Bei einem Sieg gegen Hopp Schwiiz wären die Saints of Anarchy dank Points For weiter.

## Nachtrag: Umstellung auf Playoffs
- Vorschau Woche 16 (`data/week-previews.json`) von Hand auf die Halbfinals umgeschrieben.
- `playoff-picture.json`: nach Woche 15 gibt es nur noch "in" (clinched) und "eliminated", auch im Sync (`regularSeasonDone`).
- `my-team.html`: Abschnitt heisst "Playoffs" und zeigt nach Woche 15 "Playoffs erreicht" bzw. "Playoffs verpasst".
- `generate-recaps.mjs`: Recaps und Vorschauen ab Woche 16 bekommen den Playoff-Kontext (`playoffContextText()`:
  Halbfinale, Finale, Platz 3, Platzierungsspiel). Vorher kannte der Prompt ESPNs Tier LOSERS_CONSOLATION_LADDER nicht.
- `schedule.html`: Der feste Spielplan endete bei Woche 15, dadurch waren Vorschau, Spiele und Recaps der Wochen 16/17 dort
  gar nicht sichtbar. Beide Wochen kommen jetzt aus `scoreboard.json` (`addPlayoffWeeks()`), Woche 17 sobald ESPN sie ansetzt.
- Sync ab Woche 16: Bilanz und Punkte werden aus den Wochen 1-15 gezählt (`applyRegularSeasonRecords()`), damit Tabelle und
  Seeds eingefroren bleiben. `recordBeforeGame()` zieht Playoff-Spiele nicht mehr von der Bilanz ab.
