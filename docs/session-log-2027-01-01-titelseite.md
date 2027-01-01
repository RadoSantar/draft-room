# 1.1.2027: Titelseite der Woche (Nummer 28)

Eine ganze Zeitungsseite pro Spieltag als ein Bild, unter `news.html#2026-w16-titelseite`. Der Knopf «Titelseite» steht auf der
News-Seite neben jeder Woche, sobald alle Spiele entschieden sind und der Rückblick zum Spieltag da ist.

- Alles in titelseite.js, gezeichnet auf ein Canvas (1080 px breit), geteilt über share.js. Es wird nichts gespeichert und
  beim Sync nichts Neues geschrieben, darum gibt es die Seite auch für alle alten Wochen.
- Aufmacher: Schlagzeile, Bild und die ersten ganzen Sätze des Spieltag-Rückblicks. Randspalten: Spieler der Woche
  (bei Gleichstand beide) und Transfer-Kolumne. Im Finale stattdessen der Champion und das Spiel um Platz 3.
- Resultate: Sieger immer links. Woche 16 und 17 nach Halbfinale/Finale, Platz 3 und Consolation Bracket getrennt.
- Kleinanzeigen: feste Vorlagen in `adsFor()`, gefüllt mit Zahlen der Woche, drei Fassungen im Wechsel. Keine KI, also nichts
  Erfundenes. Jedes Team kommt möglichst nur einmal vor.
- Nebenbei behoben (news-artikel.js): Das Bild zum Spieltag-Rückblick der Woche 17 hätte die Helme der beiden punktbesten Teams
  gezeigt statt jene der Finalisten.
- PR 56: Die Datei nimmt `PlaybookConfig.file()`, sobald es das gibt. Beim Zusammenführen `titelseite.js` in news.html behalten
  und in `?v=` die neuere Version nehmen.

Geprüft mit Playwright: alle Wochen 1 bis 16 mit echten Daten (320 und 390 px), das Finale mit erfundenen Resultaten.
Offen: nach dem Sync vom 5.1.2027 die echte Finalausgabe anschauen.
