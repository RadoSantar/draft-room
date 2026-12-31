# 31.12.2026: News-Seite, Vorschlag 57

Von Andi gutgeheissen am 31.12. Eigene Route im Menü, Kachel und Link «Alle News» auf der Startseite, offline lesbar, Teilen als Zeitungsartikel.

- `news.html` + `news.js` bauen aus den bestehenden Texten 128 Artikel: Spieltag, Spielbericht, Transfers, Vorschau.
  Filter nach Rubrik, Team und Woche.
- **Feste Adresse** pro Artikel: `news.html#2026-w16-spieltag`, `-transfers`, `-vorschau`, `-spiel-8-9` (Team-IDs wie in
  `game-recaps.json`). Das Jahr ist Teil der Adresse. `SEASON` in news.js ist fest, bis das Saison-Archiv (Vorschlag 52) steht.
- **Verweise**: `[[2026-w09-spiel-7-8|Linktext]]` im Text wird zum Link; unbekannte Adressen bleiben normaler Text.
  Zusätzlich wird «Woche 9» automatisch verlinkt, wenn genau ein Duell der genannten Teams in dieser Woche stattfand.
  Seit dem Nachtrag unten setzt Claude die Verweise in neuen Texten selbst.
- **Bilder** (`news-bilder.js`): 28 selbst gezeichnete SVG-Motive, Farben je Team, dazu Tageszeit,
  Sonne oder Schnee. `motifs()` in news.js grenzt nach Inhalt ein, `choosePictures()` nimmt das am längsten nicht gezeigte. Keine Fotos
  oder Logos. Team-Logos (PR 33) auf Helmen, Trikots und Fahnen aus `news-motive.js`; ändert sich ein Logo, dort nachführen.
- Seit Paket B (PR 31): Schlagzeilen aus `headline`, Absätze und Zahl des Spiels über `recapHtml()`/`articleHtml()` aus shared.js.
- Geprüft mit Playwright bei 360 und 390 Pixeln. Nicht geprüft: echtes Handy, echtes Teilen-Menü.

## Nachtrag: Verweise in neuen Texten

- `scripts/article-refs.mjs`: Claude bekommt zu jedem neuen Text eine Liste passender älterer Artikel mit nachgerechneten Fakten
  (`refsForGame/Week/Column/Season`) und schreibt `[[REF1|Linktext]]`. `applyRefs()` setzt daraus die feste Adresse ein.
- Höchstens 1 Verweis im Spielbericht, 2 in Überblick, Vorschau und Transfer-Kolumne, 3 im Team-Rückblick, 5 im Saison-Rückblick.
  Kurze Transfer-Analysen und Krönungen bekommen keine. Alte Texte bleiben, wie sie sind.
- Der Faktencheck liest nur den Linktext. Die alten Schlagzeilen gelten nicht als Fakten. Falsche Woche oder nackte Nummer geht
  zurück an Claude. Unbekannte Nummer, doppeltes Ziel, fremdes Team im Satz oder zu viele Verweise: normaler Text statt Link.
- Anzeige: `articleHtml()` in shared.js macht überall Links auf die News-Seite, `plainRefs()` liefert nur den Text (Suche, Teaser).
- Geprüft mit nachgestellten Antworten und den echten Daten, Anzeige bei 390 Pixeln. Nicht geprüft: echter Sync mit Claude.
  Nach dem 5.1.2027 gegenlesen, ob der Linktext zum Ziel passt und die Zahlen von damals stimmen.

## Nachtrag: Rubrik «Saison»

- Nach dem Finale zeigt die News-Seite `data/season-recap.json`: den grossen Rückblick (`news.html#2026-saison`) und einen Artikel pro
  Team (`news.html#2026-saison-team-7`, Team-ID). Sie stehen über allen Wochen, die Rubrik erscheint erst, wenn es sie gibt.
- Team-Artikel zeigen darunter «Alle Stationen» mit Links auf die Spielberichte. Feld `motif` pro Team bestimmt das Bild und
  blendet den Hinweis ein, dass die Fankurve erfunden ist (Saisonreisen, eigener Thread).
- Intern haben sie Woche 18 (`AFTER` in news-artikel.js). Geprüft mit nachgestellten Texten bei 360 Pixeln, echte gibt es erst am 5.1.2027.

## Nachtrag: Team der Woche und Bilder beim Teilen

- Pro abgeschlossene Woche ein Beitrag `news.html#2026-w16-team-der-woche`, zu finden auch im Filter «Spieltag». Schlagzeile und Text
  rechnet `elfArticle()` in news-artikel.js aus `weekly-lineups.json`, ohne Claude. Das Bild zeigt die elf Trikots in Teamfarben (Motiv `elf`).
- Tabelle und Teilen-Bild kommen aus lineups.js (`weekTeam`, `weekTeamHtml`), Spielplan und News benutzen dasselbe.
- `articlePicture()` in share.js nimmt das Bild des Artikels ins geteilte Zeitungsbild.

## Nachtrag: Bild auch beim Teilen ausserhalb der News-Seite

- Schlagzeilen auf der Startseite, Texte im Spielplan (Spielbericht, Spieltag, Vorschau, Team der Woche, Saison) und die
  Transfer-Kolumne haben beim Teilen dasselbe Bild wie der Artikel auf der News-Seite. Auf den Seiten selbst steht kein Bild.
- Artikel und Bildwahl liegen dafür in `news-artikel.js` (`PlaybookArtikel.load()`, `byUrl()`), news.js zeigt nur noch an. share.js lädt
  die Datei erst beim ersten Teilen. Klappt das nicht oder dauert es über 8 Sekunden, geht es ohne Bild weiter.
- Neue Teilen-Adressen mit eigenem Artikel in `PIC_URL` (share.js) und `byUrl()` ergänzen. Einzelne Transfers haben keinen Artikel und kein Bild.
