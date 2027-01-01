# 1.1.2027: Trades 2026 vervollständigt und für die Texte 2027 bereit (Vorschlag 35)

Andi wollte keine eigene Trade-Seite. Die Trades stehen im Transfermarkt (Filter «Trades»), die Daten sollen für spätere Texte bereit sein.

- **Trade vom 8.12.2026**: Queen of Chaos erhält Darren Waller, Hopp Schwiiz erhält Juwan Johnson. ESPN liefert Gegner und Spieler nicht,
  abgeleitet aus den Aufstellungen der Wochen 13 und 14, von Andi bestätigt. Steht in `TRADE_OVERRIDES` (sync-espn.mjs) und in den Daten.
  Trade-Krone nach Woche 16 nachgerechnet: Hopp Schwiiz +35, Queen of Chaos −35. Die Analyse zum Trade schreibt der nächste Sync.
- **Texte 2027**: `scripts/last-season-trades.mjs` liest `data/archiv/<Vorjahr>/`. Spielbericht und Vorschau bekommen den einseitigsten Trade der
  beiden Gegner als möglichen Fakt (ausgelost wie alle anderen), die Analyse eines neuen Trades und die Trade-Kolumne die Vorgeschichte
  der beteiligten Teams. Ohne Archiv-Ordner (bis zum Saisonwechsel, PR 56) ändert sich an den Texten nichts.
- Gewonnen hat, wer in der letzten Abrechnung mehr Netto-Punkte hat. Bis 10 Punkte Unterschied gilt ein Trade als ausgeglichen.

## Trade-Krone und Waiver-Wertung nach Schnitt

Auf Andis Wunsch zählt der Schnitt pro Transfer statt der Gesamtbilanz, damit die Anzahl weder Vorteil noch Nachteil ist. Total und Anzahl stehen
daneben. Bei gleichem Schnitt entscheidet das Total. Eine Mindestzahl an Transfers gibt es nicht.

- `computeBalance()` in transaction-analyses.mjs sortiert und liefert `avg`, daraus entstehen die Kronen. Die Tabelle in power-rankings.html sortiert selbst gleich.
- Mitgezogen: Award «Bestes Händchen am Waiver Wire» (season.js) und die Zahlen für die Saison-Rückblicke (season-recap.mjs).
- Unverändert, weil sie einzelne Transfers zeigen: «Bester Trade», «Bester Pickup», «Bester Zugang» im Wrapped.
