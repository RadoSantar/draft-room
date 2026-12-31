# Saisonwechsel

Die Seite zeigt immer eine laufende Saison. Der Wechsel legt sie ins Archiv (`data/archiv/2026/`) und beginnt die neue leer.
Er läuft nie von selbst. Bis dahin bleibt alles stehen, auch nach dem Finale.

## Wann
Nach dem Draft der neuen Saison und vor dem ersten Dienstag, an dem Woche 1 ausgewertet wird. Ideal: Tag nach dem Draft.
Nicht an einem Dienstag und nicht, während ein Sync läuft. Den Pull Request am selben Tag mergen.

## Vorher
1. In `season-config.js` den Block für die neue Saison anlegen: 17 Wochen laut NFL-Spielplan, `finalKickoff`, `offseasonFrom`,
   `drafted`, `draft: null`, Conferences mit den genauen Teamnamen. Das geht jederzeit und ändert auf der Seite noch nichts.
   Der Termin des nächsten Drafts gehört dagegen in `draft` der laufenden Saison, sobald er feststeht.
2. Die Liga muss bei ESPN für das neue Jahr aktiviert sein, mit derselben Liga-ID (`LEAGUE_ID` in `scripts/espn-client.mjs`).

## Wechseln
1. Branch vom aktuellen `main`, dann `node scripts/new-season.mjs 2027 --check`. Das prüft nur.
2. `node scripts/new-season.mjs 2027`. Es kopiert alle Saisondateien ins Archiv, vergleicht sie Byte für Byte, übernimmt Meister und
   Endstand in `league-history.json`, leert die laufenden Dateien und stellt `CURRENT` um.
3. Seite lokal ansehen, mergen (Andis OK) und **sofort** den Workflow «ESPN Sync» starten. Er füllt Tabelle, Kader und Spielplan.
4. Kommt vor dem Merge noch ein Transaktions-Sync dazwischen und gibt es Konflikte in `data/`: Branch verwerfen, neu von `main`, Skript nochmals laufen lassen.

## Von Hand neu anlegen
- `power-rankings-history.json`: die Schnappschüsse «Nach dem Draft» und «Vor dem 1. Spieltag»
- `team-content.json`, später `season-stories.json` und `wrapped-story.json`
- `running-gags.json` behält die Gags, die Wochen sind zurückgesetzt

## Sicherungen
- Der Sync einer neuen Saison bricht ab, wenn die alte nicht archiviert ist (`checkSeasonChange()` in `espn-client.mjs`).
- Die tägliche Kontrolle meldet ab dem 25. August, wenn der Wechsel noch aussteht.
- Steht eine unbekannte Datei in `data/`, wird sie archiviert, aber nicht geleert, und das Skript warnt.

## Alte Saisons auf der Seite
- `?saison=2026` auf Spielplan, Power Rankings/Transfermarkt, News, Team, Vergleich, Wrapped, Hall of Fame und Suche. Die Jahreswahl
  erscheint von selbst, sobald es zwei Jahre gibt. News-Artikel tragen das Jahr in der Adresse und funktionieren unverändert.
- Alte Links ohne Jahr (`schedule.html#week-recap-5`) führen ins Archiv, solange es diese Woche in der neuen Saison noch nicht gibt.
  Danach zeigen sie auf die neue Saison. Neu geteilte Links tragen das Jahr.
- Neue Seiten: Daten immer über `PlaybookConfig.file(name)` laden, Links in JavaScript über `PlaybookConfig.link(url)`.
