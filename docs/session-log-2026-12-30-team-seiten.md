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
  Auf Andis Wunsch sind die Links nicht unterstrichen, sondern kleine Knöpfe mit Pfeil (`.team-link` in theme.css).
- **Regeln & Guide**: Kapitel sind Aufklapp-Buttons, zu Beginn alle zu. Zwei Gruppen: «Während der Saison» und
  «Draft & Strategie». Die Buttons ersetzen das Inhaltsverzeichnis und die Tools-Karten, die Kapiteltexte sind
  unverändert. Ankerlinks öffnen das passende Kapitel (`openTarget`). Navigation verlinkt auf `index.html#guide`
  (kein Ziel im Dokument, damit nichts aufklappt; ohne Hash leitet die Seite auf start.html um).

Geprüft mit Playwright bei 320, 390 und 1100 px: alle Seiten ohne Skriptfehler und ohne seitliches Überlaufen,
alle 80 gespielten Duelle mit Summe gleich Spielstand. Einzige Lücke in den Daten: Woche 2, ein Team mit 10 Startern.
