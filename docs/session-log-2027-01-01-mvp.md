# 1.1.2027: MVP der Saison und Finals-MVP

- Zwei neue Saison-Awards in `awards()` (season.js), Regel von Andi gewählt:
  - **MVP der Saison**: meiste gerettete Siege. Jeder Starter wird in jedem Duell durch den Durchschnitt aller Starter seiner Position in dieser Woche ersetzt. Kippt das Resultat, hat er den Sieg gerettet. Siege in Halbfinale und Finale zählen doppelt, Spiel um Platz 3 und Consolation einfach, ein gerettetes Unentschieden halb. Bei Gleichstand entscheiden die Punkte über dem Schnitt der Position.
  - **Finals-MVP**: Starter des Meisters mit den meisten Punkten im Finale, erst nach dem Finale.
- Gerechnet wird pro Spieler und Team: Nach einem Trade beginnt ein Spieler beim neuen Team von vorn. Keine neue Datendatei.
- Spieler-Awards haben zusätzlich `player` und `detail`, der MVP dazu `ranking` (Top 5). `text` enthält alles und reicht für Team-Seite und Jahreskarten. Das Saison-Archiv übernimmt die Felder unverändert.
- Anzeige: Hall of Fame (Karte mit Spielername, darunter die aufklappbare MVP-Rangliste mit Erklärung), geteiltes Bild, Team-Seite, Medaillenspiegel im Wrapped nach dem Finale.
- Vor dem Finale wird kein MVP gezeigt (Andi, 2.1.2027): `awards()` liefert ihn erst nach dem Finale. Die Hall of Fame zeigt bis dahin den Abschnitt «MVP-Rennen» mit den besten fünf (`mvpRace()`).
- Geprüft: Punkte der Starter ergeben in allen Spielen der Wochen 1 bis 16 das Teamresultat, Wertung mit einer zweiten, getrennt geschriebenen Rechnung verglichen.
