# Session-Log 30.12.2026: Falsche Angaben in der Vorschau Woche 17

- Gemeldet von Andi: Buhaaner als "Serienmeister" (noch nie Meister) und Hopp Schwiiz mit drei Siegen in Serie (Niederlage in Woche 16).
- Serien: ESPNs `streakLength` bleibt nach Woche 15 stehen. Die Texte zählen die Serie jetzt selbst aus `scoreboard.json`,
  inkl. Wochen 16/17 (`currentStreaks()` in `sync-espn.mjs`). Die Tabelle bleibt auf dem Endstand der regulären Saison.
- Meister: Der Prompt enthielt keine Meisterliste, der Titel war frei erfunden. Alle Wochentexte bekommen sie jetzt aus
  `league-history.json` (`championsNote()`). Nach Saisonende muss dort der Meister 2026 eingetragen werden.
- Direkte Duelle: `findRematchFact()` kannte nur das letzte Duell, jetzt kommt die Bilanz aller Duelle mit.
- Von Hand korrigiert: Vorschau Woche 17, dazu in den Recaps Woche 16 die Serien von Sherlock Mahomes (4) und Tackleberry Finn (3)
  sowie Buhaaner gegen Apukalypse Now (3-0 statt 2-0).
- Auch der Saison-Rückblick (`season-recap.mjs`) bekommt die Meisterliste mitgeliefert.
