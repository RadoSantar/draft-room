# 1.1.2027: Transfermarkt übersichtlicher

Auf Andis Wunsch, alles in power-rankings.html (Ansicht `?view=transfers`):

- Weg sind der Hinweis auf «Recent Activity» bei ESPN und der Satz zu den Netto-Punkten unter beiden Wertungen. «So wird gerechnet» steht am Seitenende.
- Trade-Krone und Waiver-Wertung sind zwei Knöpfe nebeneinander, es ist immer nur eine offen. Nach der Krönung zeigt der Knopf
  in einer zweiten Zeile das Siegerteam. Stand und Anzahl Einträge stehen auf Andis Wunsch nicht in den Knöpfen. Der Krönungstext steht dann zusammen mit der Tabelle im aufgeklappten Teil statt immer offen auf der Seite.
- Die Wochen stehen in drei Spalten, ab 700 px Breite in sechs. Der Inhalt öffnet sich unter der Zeile des angetippten Knopfs (`.tx-grid` mit
  `grid-auto-flow: dense`), offen ist immer nur eine Woche. `togglePick()` hält den Knopf dabei am Ort.
- Gefilterte Listen bis 40 Einträge stehen wie bisher offen da, mit Wochentitel statt Knopf (`.is-list`).
- Links auf einzelne Transfers und Kolumnen (`#tx-item-…`, `#tx-col-…`) öffnen ihre Woche über `showLinked()`.
