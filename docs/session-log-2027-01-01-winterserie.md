# Winterserie (Nummer 42), 1. Januar 2027

Von Januar bis August erscheint einmal im Monat ein Text aus den Daten der Saison 2026. Text 1: «26 Spiele und ein leerer Stuhl», ab 12. Januar 2027. Dazu als Zusatztext «394 Spiele im Lazarett», ab 26. Januar 2027 (Andis OK, 2.1.2027).

## So funktioniert es
- Texte stehen in `data/winter-series.json`: `id` (Teil der Adresse), `season`, `from` (ab dann sichtbar), `title`, `text`, `motif` (Bild aus `news-bilder.js`), `pair` (zwei Teams für Helme und Farben). Zwischentitel mit `### `, Verweise als `[[2026-w09-spiel-3-6|Linktext]]`.
- `loadWinterSeries()` in `shared.js` liefert nur Texte, deren Datum erreicht ist, den neusten zuerst. Ein neuer Text braucht also nur einen Eintrag in der Datei. Weil die Seite öffentlich ist, kann man einen Text in der Datei schon vorher lesen.
- News-Seite: eigener Abschnitt zuoberst und Reiter «Winter», Adresse `news.html#2026-winter-26-spiele`. Der neuste Text ist die grosse Karte, ältere sind kleine Zeilen.
- Startseite: in der Zwischensaison der neuste Text als erste Schlagzeile, im Profil ausblendbar (`winter` in `HOME_LISTS`). Dazu Suche und Offline-Liste in `sw.js`.

## Offen
- Wird PR 56 (Saisonwechsel) live gestellt, muss `winter-series` in `scripts/new-season.mjs` zu den bekannten Dateien (`empty`, mit `{ "texts": [] }`). Ohne das bleibt die Datei beim Wechsel stehen und das Skript warnt.
- Texte 2 bis 9 folgen, danach eine Vorschau auf die Saison 2027 nach dem Draft.
