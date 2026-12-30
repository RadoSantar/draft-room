# Session-Log 30.12.2026: Aufstellungen, Team-Seiten, Regeln & Guide als Kapitel

Auftrag von Andi: Punkte 8, 10 und 11 der Ideenliste bauen, zuerst nur auf der Testseite.

- **Aufstellungen** (`lineups.js`, neu): `PlaybookLineups.fill(el, woche, teamA, teamB)` zeigt beide Teams Position für
  Position mit Punkten, Bank eingeklappt. Daten werden erst beim Öffnen geladen (`weekly-lineups.json`). Der Slot ist
  nicht gespeichert: Pro Position stehen die punktbesten Starter auf den festen Plätzen, der Rest im FLEX.
  Spielernamen kommen aus Draft, Kadern und den Transfer-Texten. Im Spielplan neben «Recap lesen»,
  Direktlink `schedule.html#lineup-WOCHE-HEIMID-GASTID`. Stand jeweils nach dem Dienstags-Sync.
- **Team-Seiten** (`team.html`, neu): `?team=NAME`, ohne Parameter eine Liste aller Teams. Bilanz, Duelle gegen das
  eigene Team (laufende Saison), Resultate mit Aufstellungen, Kader, Transfers, Titel und frühere Saisons.
  `shared.teamLinkHtml(name)` macht aus einem aktuellen Teamnamen einen Link; Teams früherer Saisons bleiben Text.
  Auf Andis Wunsch sind die Links nicht unterstrichen, sondern kleine Knöpfe ohne Pfeil (`.team-link` in theme.css).
- **Regeln & Guide**: Kapitel sind Aufklapp-Buttons, zu Beginn alle zu. Zwei Gruppen: «Während der Saison» und
  «Draft & Strategie». Die Buttons ersetzen das Inhaltsverzeichnis und die Tools-Karten, die Kapiteltexte sind
  unverändert. Ankerlinks öffnen das passende Kapitel (`openTarget`). Navigation verlinkt auf `index.html#guide`
  (kein Ziel im Dokument, damit nichts aufklappt; ohne Hash leitet die Seite auf start.html um).
- **Knöpfe im Spielplan** (Andis Rückmeldung): «Recap lesen» und «Aufstellungen» bleiben beim Antippen stehen. Der
  Inhalt liegt in `.game-panel` unter der Knopfzeile und wird über das `toggle`-Ereignis gezeigt, höchstens eines offen.
  Auf- und Zuklappen ist animiert (`slidePanel`), beim Wechsel blenden die Felder ineinander über (`crossFade`).
- **Teilen als Zeitungsartikel** (`share.js`, neu; ersetzt den reinen Text aus PR 15): Der Artikel wird auf ein Canvas
  gesetzt (Zeitungskopf, Schlagzeile, zwei Spalten), als Vorschau gezeigt und als PNG mit Titel und Link geteilt. Ohne
  Datei-Teilen gibt es «Bild speichern» und «Link kopieren». Sehr lange Texte enden nach einem ganzen Satz.
  Blocksatz ohne Löcher: `justify` wählt die Umbrüche für den ganzen Absatz, Silbentrennung aus `vendor/`
  (npm-Paket hyphen 1.14.1, ISC, Muster de-1996, lädt erst beim Teilen), Zeilen dürfen bis 4 % breiter laufen.

Geprüft mit Playwright bei 320, 390 und 1100 px: alle Seiten ohne Skriptfehler und ohne seitliches Überlaufen,
alle 80 gespielten Duelle mit Summe gleich Spielstand. Einzige Lücke in den Daten: Woche 2, ein Team mit 10 Startern.
