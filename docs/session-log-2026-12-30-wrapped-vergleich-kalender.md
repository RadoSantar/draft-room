# Session-Log 30.12.2026: Wrapped, Vergleich, perfekte Aufstellung, Kalender

Aus Andis zweiter Ideenliste: A, B, C, I, J, L, M. Mit Andis Freigabe am 30.12. live (PR 20).

- **Saison-Wrapped** (`wrapped.html`, `wrapped.js`): Karten je Team als Canvas 1080×1350. Dieselbe
  Zeichnung wird angezeigt und geteilt. Fehlt eine Angabe in den Daten, fällt die Karte weg. Vor dem
  Finale heisst es «Zwischenstand», danach kommen Endplatz und Awards dazu.
- **Als Bild teilen** für Tabelle (Conference oder Liga, je nach offener Ansicht) und Awards:
  `share.js` zeichnet neu auch Tabellen (`groups`/`cols`) und Listen (`items`). Eine Seite meldet
  ihre Daten mit `PlaybookShare.register(name, fn)` an, der Knopf kommt aus `buttonHtml(name, …)`.
- **Perfekte Aufstellung** (Spielplan, unter «Was wäre wenn?»): `lineups.js` `perfectSeason()`.
  Regel von Andi: pro Woche nur das Kader dieser Woche (`weekly-lineups.json`), nie das letzte
  Kader auf alle Wochen. Gegen eine unabhängige Optimumsrechnung geprüft, Wochen 1–16.
- **Team der Woche** (in jeder gespielten Woche): `best()` ohne Team, also über alle Kader der Woche.
- **Team-Vergleich** (`vergleich.html?a=…&b=…`): Duelle, Saisonwerte, Punkte je Position.
- **Kalender** (`kalender.html`, `calendar.js`, `scripts/build-calendar.mjs`): Knopf je Termin
  (Android/Computer: Google Kalender, iPhone: Kalender-Datei) und Abo über `data/liga.ics`. Die Datei
  entsteht im ESPN-Sync neu. Google nimmt Abos per Link nur am Computer an, nicht in der App.
  Nach einer Änderung an `WEEK_DATES` oder `SEASON_EVENTS`: `node scripts/build-calendar.mjs`.
- **Als App**: Anleitung im Profil, dazu ein wegklickbarer Hinweis auf der Startseite (nur Handy,
  nur im Browser). Schritte nach Apple- und Google-Hilfe.

Geprüft: Playwright 320/390/1100, mit und ohne Team, simuliertes Saisonende und simulierter
Draft-Termin. Nicht geprüft: Teilen-Menü, Installieren und Kalender-Abo auf echten Handys.

**Nachtrag 30.12.2026 (Andi):** Der Kalender-Knopf auf der Countdown-Kachel brauchte zu viel Platz.
Neu ist die ganze Kachel antippbar (kleines Kalender-Symbol neben dem Titel) und fragt in einem
Pop-up «In Kalender eintragen?».

**Nachtrag 30.12.2026 (Andi): Bankpunkte.** Wrapped zeigte nur die Liga-Phase (Tackleberry Finn 435.5),
die Bank-Krone alle gespielten Wochen (485.0). Wrapped nutzt jetzt dieselbe Saisonsumme
(`season-stats.json`, `benchGapTotal`). Diese Summe liess bisher Wochen unter 3 Punkten Unterschied
weg; sie ist neu exakt (`minGap = 0` im Sync) und für die Wochen 1–16 aus `weekly-lineups.json`
nachgerechnet. Der Titel ändert sich nicht. Die Tabelle «Perfekte Aufstellung» bleibt bei der Liga-Phase.

**Nachtrag 30.12.2026 (Andi): Anleitungen für Android und iPhone.** Jede Anleitung auf der Seite deckt
beide Systeme ab, mit Umschalter: `DraftRoomShared.osGuideHtml(androidHtml, iphoneHtml)` in shared.js,
Stil `.os-guide` in theme.css. Das eigene Gerät ist vorgewählt. Genutzt im Profil («Als App») und beim
Kalender-Abo. Neue Anleitungen immer damit bauen. Wortlaut nach Apple- und Google-Hilfe.

## Nachtrag: Wrapped erst nach dem letzten Spieltag (30.12.2026)
- Andi: Wrapped soll erst nach dem letzten Spieltag sichtbar sein. Menü, Startseite und Team-Seite zeigen es erst, wenn das Finale in `data/playoff-bracket.json` einen Sieger hat (`data-after-season` in `shared.js`). Direkt aufgerufen zeigt `wrapped.html` bis dahin einen Hinweis. In der neuen Saison verschwindet es von selbst.

## Nachtrag: Wrapped als Story (30.12.2026)
- Andi: Story wie bei Spotify oder Steam, ausgeschmückt mit Anekdoten und frechen Spitzen, mehr Karten.
- `wrapped.html`: Titelbild mit Startknopf, Übersicht aller Karten, Story im Vollbild (`openStory`): läuft von selbst, Tippen oder Wischen blättert, Halten oder Knopf hält an. Bei «Bewegung reduzieren» läuft nichts von selbst.
- `wrapped.js`: 24 bis 25 Karten je Team (vorher 11). `draw(..., t)` zeichnet die Einblendung, ohne `t` das fertige Bild zum Teilen.
- `data/wrapped-story.json`: von Hand geschrieben, je Team Saison-Typ, drei Kapitel, Kommentare und zwei Schlusstexte (Woche 17 gewonnen oder verloren). Jeder Kommentar trägt den Schlüssel, zu dem er passt (Woche, Spieler, Rang). Ändern sich die Zahlen, erscheint stattdessen ein neutraler Satz aus `SPARE`.
- Zahlen in den Texten per Skript gegen Aufstellungen, Resultate und Transfers geprüft. Woche 17 mit beiden Ausgängen simuliert.
- Neue Saison: `YEAR` in `wrapped.html` und `season` in der Datei anpassen und die Texte neu schreiben. Ohne passende Datei bleiben die berechneten Karten.
- Übergänge (Andi: abwechslungsreicher): `MOVES` in `wrapped.js` legt je Karte Übergang und Texteinblendung fest, passend zum Thema (Niederlage zerreisst die vorige Karte, Football zieht die beste Woche herein, Kapitel werden getippt). Zurück schiebt immer gleich.

## Nachtrag: Wrapped erweitert (31.12.2026)
- Andi: spannende Zahlen, Vergleiche, kleine Honorierungen, witzige Anekdoten, gebrochene Rekorde, mehr Freude zum Abschluss und am Ende ein Hinweis auf die Saisonreise in den News.
- Neue Karten: Team der Woche, Raketen (Auftritte ab 30 Punkten), knappster Sieg, Lieblingsgegner, treuester Begleiter, Höhenmeter (1 Punkt = 1 m, Gipfel in `PEAKS`), Kurioses, Rekorde des Teams, Rekorde der Liga, Liga-Geschichte, Medaillenspiegel, Schlusswort, Saisonreise. Die Karte «Transfer zum Vergessen» ist weg. Nach Kapitel 3 kommt nur noch Erfreuliches.
- Rekorde: `records()` vergleicht die Saison mit den Bestmarken früherer Jahre in `data/league-history.json` (`hallOfFame`), Wochen der Reihe nach. Spieler zählen nur als Starter, Team-Saison nur die Liga-Phase.
- Medaillenspiegel: `honours()` rechnet Ranglisten über alle Teams, gezeigt werden höchstens fünf Plätze 1 bis 3.
- Saisonreise: Karte und Knopf erscheinen erst, wenn `data/season-recap.json` für das Team einen Text hat. Der Artikel selbst (`news.html#2026-saison-team-<ID>`) ist seit PR 35 live vorbereitet.
- Texte: neue Spitznamen (Freibeuterin statt Dampfwalze), Saints als Paladinorden ohne Kirche. Gipfelhöhen nachgeschlagen (swissactivities.com, deine-berge.de).
- Noch offen: nach dem Sync vom 5.1.2027 die Schlusskarten mit echten Resultaten gegenlesen.
- Gekürzt (Andi: 34 bis 37 Karten sind zu viele, 15 bis 20 gewünscht): 19 Karten je Team. Siege, Niederlagen und Gegner stehen auf «Deine Duelle», Draft und Transfers auf «Deine Griffe», Awards im Medaillenspiegel, Dank und Saisonreise auf der letzten Karte. Weg sind schlechteste Woche, Prunkstück, Baustelle, Glück/Pech und Liga-Geschichte samt Texten (in Commit febe730 noch vorhanden).
- Die Liga hat keinen Pokal, sondern einen Champions Ring (Andi, 31.12.2026). Nur die Texte sagen Champions Ring, Symbole bleiben auf Andis Wunsch beim Pokal (`TITLE_ICON` in `wrapped.js`).

## Nachtrag: Wrapped und Saisonreise auf der Startseite (31.12.2026)
- Andi fragte, ob beides auf der Startseite angepriesen wird. Bisher nur ein Knopf in der Meister-Karte (Wrapped) und eine Schlagzeile (Saisonreise).
- Neu nach dem Finale: Block «Deine Saison» direkt unter der Meister-Karte mit zwei grossen Karten fürs gewählte Team, dieselben Karten auf Team-Seite und «Mein Team» (`seasonCardsHtml` in `shared.js`, Stil in `theme.css`).
- Der Block steht als `season` in `HOME_LISTS`. `first: true` stellt ihn auch bei eigener Reihenfolge zuoberst, bis man ihn selbst verschiebt.
- Ist er eingeschaltet, zeigt die Schlagzeile weiter das letzte Spiel, sonst die Saisonreise.
