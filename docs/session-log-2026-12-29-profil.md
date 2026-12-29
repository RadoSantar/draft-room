# Session-Log 29.12.2026 – Profil-Seite für alle Einstellungen

Andi: Einstellungen wie "Mein Team" und Design in einen eigenen Profil-Bereich verschieben, evtl. weitere integrieren.

- Neu `profil.html`: Mein Team, Design, Startansicht (neu), Bewertung (Punkteschnitt/Projektion).
  Jede Zeile hat das Auswahlfeld in derselben festen Spalte.
- Header auf allen Seiten: statt der Teamwahl steht dort das gewählte Team als Link zum Profil (`.header-profile`).
- Teamwahl und Design von der Startseite entfernt, Design aus dem Spielzug-Menü entfernt, dort neu "Profil".
- Spielplan: Knopf "Als mein Team merken" entfernt. Das alte Cloud-Feld `my_team` wird nicht mehr gelesen,
  es konnte beim Öffnen des Spielplans die Teamwahl überschreiben. Die Spalte in Supabase bleibt ungenutzt bestehen.
- `shared.js`: `initSettings()` ersetzt den kopierten Block (Theme-Picker + Sync) auf allen Seiten ausser profil.html.
- Startansicht: `draftroom-start-page` (localStorage). Ausgewertet oben in `start.html`, nur beim ersten Aufruf pro
  Sitzung. Erlaubte Ziele stehen dort und in `START_PAGES` (shared.js).
- Mein Team, Design: über Supabase geräteübergreifend. Startansicht und Bewertung: nur auf dem Gerät.
- Umschalter Projektion/Live-Punkteschnitt auf "Mein Team" bleibt als Schnellzugriff, gleicher Speicherwert.
- Cache-Busting: theme.css/shared.js auf `?v=20261229a`.

Geprüft mit Playwright bei 320, 390 und 1100 px auf allen Seiten, Supabase dabei simuliert.
