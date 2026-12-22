# Session-Log 22.12.2026: Recap Woche 15 mit Playoff-Rennen

- `data/week-recaps.json`, Woche 15: Schlagzeile und Text von Hand neu geschrieben (Wunsch von Andi). Thema: wer die
  Playoffs erreicht hat und wie knapp es wurde. Die Schlagzeile ist zugleich der Aufmacher auf `start.html`.
- Der Dienstags-Sync überschreibt den Text nicht: `generateWeekRecap()` überspringt Wochen, die schon einen Recap haben.
- Nachgerechnet aus `data/scoreboard.json`: NFC #2 Apukalypse Now vor Hopp Schwiiz (beide 7-8, H2H 1-1,
  Points For 2267 zu 2232). Bei einem Sieg von Tackleberry Finn gegen Buhaaner wäre Hopp Schwiiz mit 3-1 im
  Dreiervergleich weitergekommen. Bei einem Sieg gegen Hopp Schwiiz wären die Saints of Anarchy dank Points For weiter.
- Aufgefallen, nicht geändert: Die Vorschau auf Woche 16 erwähnt die Halbfinals nicht und spricht noch von der
  regulären Saison. `playoff-picture.json` führt Hopp Schwiiz nach Woche 15 noch als "chasing" und Apukalypse Now
  als nicht "clinched".
