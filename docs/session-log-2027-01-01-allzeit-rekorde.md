# Eine Liste Allzeit-Rekorde ab dem 12. Januar 2027

Andis Wunsch: Ab dem 12.1.2027 unterscheidet die Hall of Fame nicht mehr zwischen «Allzeit-Rekorde» und «Rekorde seit 2026».

- `oneRecordList` in `hall-of-fame.html` schaltet am 12.1.2027, 00:00 Schweizer Zeit, von selbst um und bleibt danach für immer an.
  Darum steht dort ein festes Datum und nicht `offseasonFrom`, das jede Saison ersetzt wird.
- Danach stehen alle 14 Kacheln unter «Allzeit-Rekorde», alle gleich aufgebaut (Team, Details, Jahr). Überschrift und Hinweis zu 2024 und 2025 fallen weg.
- Davor sieht alles aus wie bisher. Nach dem Stichtag kann der alte Zweig samt `#hofRecordsSince` aus dem Code.
