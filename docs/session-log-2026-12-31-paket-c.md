# 31.12.2026: Paket C, Aufräumen am Handy (Vorschläge 7, 8, 26, 27, 54)

Von Andi zum Bauen freigegeben am 31.12.

- **Schrift (7)**: Kleine Beschriftungen nutzen nicht mehr `--hash`, sondern `--label` (auf hellem Grund) und `--label-dark` bzw.
  `--neg-dark` (auf `--turf`), alle in theme.css aus den Farben des Team-Designs gemischt. Schrift ist mindestens 12px, einzige
  Ausnahme sind die kleinen Pfeile im Ranking-Verlauf. `--hash` bleibt für Flächen und Linien. In der Tabelle steht «PA / Diff» darum in der schmaleren Serifenschrift.
- **Football-Knopf (8)**: `initFabHiding()` in shared.js setzt `body.is-reading` beim Runterscrollen. Unter 900px Breite verschwinden dann
  Football und Pfeil nach oben. Beim Hochscrollen, ganz oben, ganz unten, im offenen Menü und mit Tastatur-Fokus sind sie da.
- **Startseite (26)**: Kacheln statt zwölf Karten. Auf Andis Wunsch stellt sich jeder die Startseite im Profil selbst zusammen: Blöcke,
  Schlagzeilen und Kacheln ein- und ausschalten und ordnen (ziehen, Pfeile oder Tastatur). Alles steht in `HOME_LISTS` in shared.js, dort auch
  der Standard. Andi nannte fünf Kacheln (Mein Team, Spielplan, Regeln & Guide, Hall of Fame, Profil), die sechste (Transfermarkt) ist Claudes Wahl.
  Gespeichert nur auf dem Gerät: `draftroom-home-blocks`, `-news`, `-tiles`, dazu weiter `draftroom-home-hidden`. Alte Einstellungen gelten weiter.
- **Transfermarkt (27)**: `initTxFilter()` in power-rankings.html, Auswahl nach Team und Art. Gescheiterte Claims und abgelehnte Trades sind
  zuerst ausgeblendet. Bis 40 Treffer stehen die Wochen gleich offen. Ein Link auf einen ausgeblendeten Eintrag (Suche, Team-Seite) zeigt alles.
- **Vorschaubilder (54)**: jede Seite hat `og:`-Angaben und ein Bild aus `vorschau/`. Das alte `og-image.png` (mit Draft-Datum 2026) ist weg.
  Grenze: Rankings und Transfermarkt sind eine Datei und teilen sich ein Bild, ebenso alle Artikel in news.html. Absichtlich ohne `og:url`,
  sonst verlieren geteilte Links auf Teams ihren Zusatz. Neue Seite: og-Block kopieren. Ändert sich ein Bild, neuen Dateinamen nehmen, WhatsApp merkt sich alte.
- Geprüft mit Playwright bei 320, 360 und 390 Pixeln, dazu Kontrast in sechs Team-Designs und neue Überlappungen gegenüber main.
  Nicht geprüft: echtes Handy, echte Vorschau in WhatsApp (geht erst live).
