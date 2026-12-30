# Session-Log 30.12.2026: Playoff-Rechner für 2027

Wunsch von Andi (Vorschlag K): Resultate der restlichen Spiele antippen und sehen, wer in die Playoffs kommt.

- `playoff-rechner.html`: Tabellen beider Conferences, Halbfinals, darunter die offenen Spiele. Beim Tippen bleibt eine
  Kurzfassung oben stehen. Tipps liegen nur auf dem Gerät (`draftroom-playoff-picks`, pro Saison).
- `playoff-calc.js`: Rechenteil ohne DOM. Tiebreaker wie `sortByRecord()`, Prozente wie `simulatePlayoffOdds()` in
  `scripts/sync-espn.mjs`. Beide Stellen bei Änderungen gemeinsam nachziehen.
- «Fix dabei»/«fix raus»: bis 15 offene Spiele werden alle Ausgänge durchgespielt, sonst eine vorsichtige Näherung.
- Während der Saison startet der Rechner beim aktuellen Stand, frühere Wochen sind wählbar. Nach Woche 15 dient er zum
  Nachspielen und startet nach Woche 8.
- Erreichbar über das Menü. Der Knopf unter der Tabelle im Spielplan erscheint nur, solange Spiele der Liga-Phase offen sind.
- Die Conference kommt aus `conference-standings-history.json`.

Geprüft: Mit den Daten 2026 für die Wochen 1–14 mit `computePlayoffOdds()` verglichen (Abweichung höchstens 1.5 Prozentpunkte,
Status überall gleich). Mit den echten Resultaten kommen aus jeder Ausgangslage die echten vier Playoff-Teams heraus. Browser bei 320, 390, 1100 px.
