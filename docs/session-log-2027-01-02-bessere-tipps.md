# Bessere Tipps fürs eigene Team (Nummer 9, 2.1.2027)

Entwurf, live erst mit Andis OK. Nachgerechnet an den Kadern nach Woche 2 bis 15 der Saison 2026 (alte Stände von `roster.json`, `weekly-lineups.json`, `injuries.json`).

## Was falsch war

- **Receptions fehlten in jeder Projektion.** Gelesen wurde die alte ESPN-Nummer 41, in den Projektionen steht 53. Folge: WR rund 3.5, TE rund 3, RB rund 1.5 Punkte pro Spiel zu tief, auch im Draft Board und im Trade-Rechner. Behoben in `shared.js` und `scripts/scoring.mjs` (41 bleibt als Reserve). Nummer 53 ist auch in der Formel von Nummer 40 (`live-punkte.js`) drin, die dort an 3219 echten Spielerwerten geprüft wurde.
- Projektionen gelten bei ESPN für den Rest der Saison, wurden aber mit ganzen Saisonsummen verglichen. Free Agents ohne Punkte bei uns standen darum immer hinten.
- Schwächen zählten den ganzen Kader in Prozent: 83 von 137 Free-Agent-Tipps waren Defenses oder Kicker.
- Die beste Aufstellung kannte keine Bye-Wochen (104 spielfreie Starter in 140 Team-Wochen).
- Trades tauschten Bank gegen Bank, ohne Wirkung auf die Aufstellung.

## Neu (`tips-calc.js`, Anzeige in `team-tips.js`)

- Erwartete Punkte pro Spiel: Projektion pro restlichem Spiel, gemischt mit dem Schnitt (`PROJ_GAMES`). Die Form der letzten 2 bis 4 Spiele sagt schlechter voraus als der ganze Schnitt und zählt darum nicht extra.
- Defenses gelten alle gleich viel (Schnitt und Projektion hatten Korrelation 0). Kicker und Defenses werden nur vorgeschlagen, wenn nächste Woche einer fehlt.
- Beste Aufstellung ohne Bye und Ausfälle: 135.5 statt 128.1 Punkte pro Woche. Die Manager selbst kamen auf 146.0, weil sie die Meldungen bis Sonntag kennen.
- Trades: beide Aufstellungen mindestens 1 Punkt pro Woche besser, Wert über Ersatz höchstens 25 % auseinander. Real bis Saisonende: eigenes Team +1.3 (± 0.6), beide zusammen +2.2 (± 0.7) pro Woche, vorher +0.6 und +0.6. Die Gewichte stammen aus derselben Saison, 2027 kann es schlechter sein.
- Free Agents, nachgerechnet am 2.1.2027 mit den Wochenpunkten aller 582 bekanntesten Spieler (einmaliger ESPN-Abruf über GitHub, von Andi freigegeben, Skript wieder gelöscht). Massstab: Wer dem Tipp gefolgt wäre und den schwächsten Starter ersetzt hätte, Punkte pro Woche in den folgenden drei Wochen.
  - Alte Tipps (109 aus den Wochen 3 bis 14): im Schnitt 5.3 Punkte schlechter als nichts tun, 31 besser, 73 schlechter.
  - Neue Regeln nach Schnitt, Form oder Einsatz (Targets, Carries): unter 3 Punkten erwartetem Vorsprung ebenfalls schlechter als nichts tun, ab 3 Punkten um null herum (15 bis 22 Fälle). Keine Regel brachte einen gesicherten Gewinn.
  - Darum `MIN_FREE = 3`: Tipps nur noch bei deutlichem Vorsprung, sonst «Kader behalten». Alte Projektionen für Free Agents liefert ESPN nicht, deren Nutzen zeigt erst 2027.
  - In der echten Antwort steht keine einzige Projektion mit Nummer 41, aber 292 mit Nummer 53.
- Umschalter Punkteschnitt/Projektion und die Einstellung «Bewertung» im Profil sind weg.

## Noch offen

- Der Dienstags-Sync speichert und bewertet Tipps (`suggestion-history.json`) weiter nach alter Regel. Zudem vergleicht er einen Spieler mit der SUMME aller Starter der Position und nennt ein Team mit Minuspunkten «etwa gleich».
- `MISSING_CATCHES` in `team-tips.js` überbrückt die alten Projektionen in `roster.json`, bis der erste Sync mit der Korrektur `catches: true` schreibt. Danach löschen.
- Die Korrektur ändert auch Ranglisten und Texte, die auf Projektionen beruhen. Darum erst nach dem Finale-Sync vom 5.1.2027 live nehmen.

## Rushing Yards der Quarterbacks (mit Andis Go vom 2.1.2027)

- ESPN zahlt Quarterbacks 1.5 Punkte pro 10 Rushing Yards, Guide, Punkterechner und Projektionen rechneten mit 1.0. Korrigiert in `index.html`, `shared.js` und `scripts/scoring.mjs`. Beleg: Alle 140 QB-Spiele 2026 mit mindestens 10 Rushing Yards gehen mit 1.5 genau auf, mit 1.0 keines. Für RB, WR und TE bleibt es bei 1.0.
- Nicht geändert: ESPN zählt Yards nur in ganzen Schritten (je 25 Passing, je 10 Rushing und Receiving Yards), der Punkterechner zählt jedes Yard. Er kann darum um Bruchteile abweichen.
