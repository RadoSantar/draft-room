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

## Nachtrag: alle Teams geprüft, Grundregel für Texte
- Vorschau Woche 17 und alle Recaps Woche 16 für alle zehn Teams gegen die Daten geprüft. Korrigiert: "bilanzstärker" und
  "Aussenseiter" bei gleicher Bilanz, Halbfinal-Vergleich (2.5 ist nicht enger als 1.5), Goff 472.5 Punkte,
  London 15 Einsätze, aber nicht in Serie, TM06 (10-5) hat keine "lausige" Bilanz.
- `STORY_RULE` in `generate-recaps.mjs`: nichts erfinden, ausschmücken erwünscht, jeder Text anders, immer reisserisch.
  `callClaude()` hängt sie an jeden System-Prompt, gilt also für Recaps, Vorschau, Transfers, Krönungen und Saison-Rückblick.
- Abwechslung: `STORY_ANGLES` rotieren pro Text, dazu bekommen Recaps und Vorschau die Anfänge der letzten Texte mit.
- Datenfehler in den Vorlagen behoben: gleiche Bilanz ergibt keinen Favoriten (`sameRecord()`), "Eisenmann" zählt nach
  Wochen statt nach der eingefrorenen Bilanz, Saisonpunkte enthalten die aktuelle Woche, Bilanz-Storylines und
  Punkte-Meilensteine entfallen in den Playoffs.
