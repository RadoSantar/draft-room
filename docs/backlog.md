# Backlog – offene Folgeaufträge

Vom Nutzer am 8.12.2026 als Folgeaufträge notiert. Erledigte Punkte abhaken oder entfernen.

## 1. Schlagzeilen der aktuellen Woche auf der Willkommensseite (start.html)
- Anzeigen: die Schlagzeile vom Spieltag (Wochenüberblick, `data/week-recaps.json`), die von den
  Trades (Trade-/Transfer-Kolumne, `data/transaction-analyses.json` → `weeks`) und die spezifische
  Spielanalyse des ausgewählten Teams (`data/game-recaps.json`).
- Jeweils Schlagzeile samt Textinhalt aufklappbar, inklusive Link zum Standort des Textes
  (schedule.html bzw. power-rankings.html).
- Platz dafür: zwischen den Buttons „Team“/„Design“ und der Navigation (siehe Punkt 2).

## 2. Buttons „Team wählen“ / „Design wählen“ auf der Willkommensseite
- Beide Buttons nebeneinander auf dieselbe Zeile, nicht mehr so breit.
- Beschriftung nur noch „Team“ bzw. „Design“.

## 3. Consolation Bracket korrigieren (schedule.html / `data/playoff-bracket.json`)
- Ist nicht korrekt. Richtig: Platz 5 vs. 6, 7 vs. 8, 9 vs. 10.

## 4. Saison-Recap nach Saisonende
- Im Stil der Wochenrückblicke, aber über die gesamte Saison: Geschichten, Rekorde, lustige
  Anekdoten, beissende Kommentare.
- Ohne Zeichenlimit bzw. mit sehr grosszügigem Limit (deutlich mehr Inhalt als ein Wochenrückblick;
  ggf. Streaming nutzen, damit grosse max_tokens nicht in HTTP-Timeouts laufen).

## 5. Team-Recaps nach Saisonende
- Für jedes Team ein eigener Recap: die individuelle Reise durch die Saison – niederschmetternde
  Niederlagen, Aufbäumen gegen stärkere Gegner, Klatschen gegen schwächere usw.
- Bissige, witzige, mitreissende und spannende Kommentare.
- Managerin/Manager je Team beachten (siehe `MANAGER_GENDER` in `scripts/transaction-analyses.mjs`).

## 6. „Mein Team“: Track-Record vergangener Tipps komplett einklappbar
- Der Bereich mit dem Track-Record vergangener Free-Agent-Tipps auf my-team.html soll als Ganzes
  ein- und ausklappbar sein.

## Offen aus früheren Sessions
- Watchdog für den Dienstags-Sync robuster machen: GitHub startet geplante Läufe oft stark verspätet
  oder gar nicht, und der Watchdog prüft nur bis 14:23 UTC (`.github/workflows/espn-sync-watchdog.yml`).
