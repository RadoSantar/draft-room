# Draft-Seite und Seite «Tabelle» (D24, D25 der Design-Prüfung, 2.1.2027)

- **draft.html** (neu): drei Reiter. «Reihenfolge» (früher draft-reihenfolge.html), «Board» (früher draft-board.html, dazu die beliebtesten
  Picks aus dem Guide), «Rückschau» (früher in power-rankings.html, mit Draft Recap aller Teams, sortiert nach erstem Pick).
  Ohne Angabe in der Adresse öffnet während der Saison die Rückschau, ab `SEASON_EVENTS.offseasonFrom` die Reihenfolge, am Draft-Tag das Board.
- **tabelle.html** (neu): Standings, Playoffs, Saisonverlauf, Was wäre wenn, Perfekte Aufstellung (früher schedule.html), Power Rankings,
  Verlauf, Strength of Schedule (früher power-rankings.html).
- **schedule.html** zeigt nur noch Spiele, Recaps und den Saison-Rückblick. **power-rankings.html** ist nur noch der Transfermarkt
  (`?view=transfers`), der Name bleibt wegen geteilter Links.
- **Alte Links** leiten weiter: draft-board.html, draft-reihenfolge.html, power-rankings.html (auch `#team-N`, `#draft-…`),
  schedule.html`#standings`/`#playoffs`/`#perfekte-aufstellung` usw., index.html`#beliebte-picks`. Die gespeicherte Startansicht
  «Power Rankings» öffnet die Tabelle.
- `scheduleStrength()` in shared.js rechnet Strength of Schedule aus `SCHEDULE`. Die festen Listen `TEAM_CONF` und `TEAM_OPPONENTS` sind weg
  (gleiche Werte, nachgerechnet).
- Menü: «Tabelle» ersetzt «Power Rankings» (id bleibt `rankings`), «Draft» ersetzt Draft-Reihenfolge und Draft Board.
- **PR 56 (Saison-Archiv)** ändert Code, der umgezogen ist: `PlaybookConfig.file()` in tabelle.html und draft.html nachziehen, `isTransfersView()`
  gibt es nicht mehr, `byDate()` in draft.html auf `beforeDraft`/`drafted` umstellen.
- **Positionstabelle im Draft Recap korrigiert**: Der Liga-Schnitt war fest eingetragen (ganze Saison, Stand Draft), die Teamwerte sinken aber jede
  Woche, weil ESPN nur den Rest der Saison projiziert. `leagueAverage()` rechnet den Schnitt jetzt aus denselben Daten.
