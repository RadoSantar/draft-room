# Zwischensaison auf der Startseite (31.12.2026, Nummer 41)

Gilt ab `SEASON_EVENTS.offseasonFrom` (12.1.2027, Wunsch von Andi: eine Woche nach dem Finale), sofern das Finale entschieden ist
(`PlaybookSeason.isOver(bracket)`), bis das Bracket der neuen Saison leer ist. Nichts von Hand umzuschalten,
nur das Datum jede Saison ersetzen. In der Woche davor stehen Meister-Karte, Deine Saison, «Letztes Duell», Turnierbaum mit Resultaten und
die normalen Schlagzeilen (Spiel, Transfers, Saison-Rückblick) da.

- «Diese Woche» mit dem alten Duell verschwindet. `setOffseason()` in `start.html` setzt `data-offseason` am `<html>` und merkt es
  sich in `localStorage` (`draftroom-offseason`), damit der Block beim nächsten Besuch nicht kurz aufblitzt.
- Statt des Turnierbaums steht der Endstand 1 bis 10 mit dem Pick im nächsten Draft. Erst wenn alle fünf Spiele der Woche 17
  entschieden sind, vorher bleibt der Turnierbaum.
- Draft-Kachel: eigener Pick und die zwei nächsten, «Der Termin folgt.», solange `SEASON_EVENTS.draft` leer ist. Mit Termin läuft der Countdown.
- Meister-Karte: Knopf zum Saison-Rückblick, sobald er geschrieben ist.
- Schlagzeilen: statt der letzten Transfer-Kolumne die Reise des Meisters, nie mehr eine alte Vorschau. Weiterhin genau drei.
- Lieblingsrivale: «Saison 2026» statt «diese Saison». Beschriftungen im Profil angepasst (`HOME_LISTS` in `shared.js`).

Geprüft mit simulierter Woche 17 und den echten Texten aus `season-stories.json`, 320 und 390 Pixel, mit und ohne Team, mit Draft-Termin,
mit offenem Platzierungsspiel und mit leerem Bracket der neuen Saison.

## Offen
- Nach dem Sync vom 5.1.2027 mit den echten Resultaten anschauen.
- Draft-Termin in `SEASON_EVENTS` eintragen, sobald er feststeht.
