# 2.1.2027: Live-Stand am Sonntag (Nummer 40), Entwurf

Nur ein Entwurf für die Testseite. `start.html?sonntag` und `live.html?sonntag` spielen den echten Sonntag der Woche 16 nach.

- `live-punkte.js`: Ligapunkte aus den öffentlichen ESPN-Rohdaten, dazu Projektion und Siegchance. 3219 von 3219 Spielerwerten
  der Wochen 1 bis 16 stimmen mit `data/weekly-lineups.json` überein.
- `live.js`, `live.css`: zeichnen Startseiten-Block und Live-Seite aus einem «stand», egal woher er kommt.
- `live-demo.js`, `live-demo/woche-16.json`: nur für den Entwurf, fliegen beim echten Bau raus.

## Woher die Daten kommen (am 2.1.2027 auf GitHub geprüft)
- Liga-Endpunkt ohne Anmeldung: 401. Aufstellungen gibt es also nur mit den Secrets, über GitHub Actions.
- `leaguedefaults/3?view=kona_player_info` ohne Anmeldung: erlaubt Abrufe von radosantar.github.io (CORS, auch mit
  `x-fantasy-filter`), `cache-control: max-age=5`. NFL-Spielstand (`site.api.espn.com/.../scoreboard`): CORS `*`, 8 Sekunden.
- Statistik holen: `filterStatsForTopScoringPeriodIds: { value: 17, additionalValue: ['112026<Woche>'] }`, tatsächliche Werte
  haben `statSourceId` 0, Projektionen 1.
- Noch nicht geprüft: wie schnell ESPN die Spielerwerte während eines laufenden Spiels nachführt.
- `espn-live-snapshot.yml` startete sonntags nur 3 bis 5 Mal statt alle 30 Minuten.

## Plan für den echten Bau
1. Der Browser holt Punkte und Spielstände alle 30 Sekunden selbst, solange die Seite sichtbar ist.
2. GitHub liefert die Aufstellungen: ein Lauf, der früh am Sonntag startet, alle 10 Minuten nachschaut, nur bei Änderungen
   speichert und vor Ablauf von 6 Stunden den nächsten Lauf startet (workflow_dispatch).
3. Derselbe Lauf speichert Zwischenstände und Siegchance für die Kurve. Das hilft auch Nummer 48.

## Siegchance
Stand plus Projektion für die restliche Spielzeit, Streuung aus 1757 Starter-Einsätzen. Rückschau auf 271 Zwischenstände der
Saison: gesagt 75 %, eingetreten 75 %; gesagt 85 %, eingetreten 85 %; gesagt 96 %, eingetreten 98 %. Streuung und Rückschau
beruhen auf denselben Wochen, 2027 also nachprüfen.

## Fund
ESPN zahlt Quarterbacks 1.5 Punkte pro 10 Rushing Yards. Guide, Punkterechner und Projektionen rechnen mit 1.0. Nicht geändert.

## Test mit echten Daten (Woche 17, mit Andis Go vom 2.1.2027)
- `scripts/live-aufstellungen.mjs` läuft über `.github/workflows/live-aufstellungen.yml`, sobald `live-daten/start.txt` auf diesem
  Branch geändert wird («einmal» oder «bis <UTC-Zeit>»). Er prüft alle 2 Minuten, speichert `live-daten/woche.json` bei neuen
  Aufstellungen sofort, sonst während der Spiele alle 10 Minuten, und vergleicht unsere Punkte mit den offiziellen (Log).
- `live-echt.js`: liest die Datei über raw.githubusercontent.com (auf dem Testbranch in `_headers` erlaubt), Punkte und Spielstände
  alle 30 Sekunden von ESPN. Antwortet ESPN nicht, steht der letzte gespeicherte Stand da.
- Vor einem Livegang: Adresse der Datei, Auslöser (Zeitplan auf main) und die Commits des Laufs auf diesem Branch aufräumen.
