# 31.12.2026: News-Seite, Entwurf (Vorschlag 57)

Nur Entwurf auf dem Branch, weder im Menü noch in `sw.js`, nicht live.

- `news.html` + `news.js` bauen aus den bestehenden Texten 128 Artikel: Spieltag, Spielbericht, Transfers, Vorschau.
  Filter nach Rubrik, Team und Woche.
- **Feste Adresse** pro Artikel: `news.html#2026-w16-spieltag`, `-transfers`, `-vorschau`, `-spiel-8-9` (Team-IDs wie in
  `game-recaps.json`). Das Jahr ist Teil der Adresse. `SEASON` in news.js ist fest, bis das Saison-Archiv (Vorschlag 52) steht.
- **Verweise**: `[[2026-w09-spiel-7-8|Linktext]]` im Text wird zum Link; unbekannte Adressen bleiben normaler Text.
  Zusätzlich wird «Woche 9» automatisch verlinkt, wenn genau ein Duell der genannten Teams in dieser Woche stattfand.
  Die Claude-Vorlagen kennen die Schreibweise noch nicht (passt zu Vorschlag 17).
- **Bilder** (`news-bilder.js`): 28 selbst gezeichnete SVG-Motive, Farben je Team, dazu Tageszeit,
  Sonne oder Schnee. `motifs()` in news.js grenzt nach Inhalt ein, `choosePictures()` nimmt das am längsten nicht gezeigte. Keine Fotos
  oder Logos. Team-Logos (PR 33) auf Helmen, Trikots und Fahnen aus `news-motive.js`; ändert sich ein Logo, dort nachführen.
- Seit Paket B (PR 31): Schlagzeilen aus `headline`, Absätze und Zahl des Spiels über `recapHtml()`/`articleHtml()` aus shared.js.
- Vor dem Livegang: OK von Andi, Eintrag in `MORE_LINKS` und `currentPageId()` (shared.js), `FILES` in sw.js, Teilen-Knopf.
