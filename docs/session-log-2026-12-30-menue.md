# 30.12.2026: Spielzug-Menü aufgeräumt

- Hall of Fame ist eine grosse Route wie die anderen fünf Hauptseiten.
- Die übrigen Seiten stecken hinter zwei Knöpfen: «Liga» (Regeln & Guide, Teams, Team-Vergleich, Kalender, nach dem Finale Saison-Wrapped) und «Tools» (Playoff-Rechner, Draft Board). Höchstens einer ist offen.
- Die Auswahl klappt nach oben auf, weil das Menü unten verankert ist. So bleiben alle Knöpfe stehen. Nur wenn der Platz nicht reicht (sehr kleine Handys, Querformat), scrollt das Menü.
- Suche und Profil fehlen im Menü, weil beide im Kopf jeder Seite stehen (`inHeader`).
- Neue Seiten in `MORE_LINKS` (shared.js) landen ohne Angabe unter «Liga», mit `group: 'tools'` unter «Tools».
- Behoben: Die gestrichelte Laufroute machte das Menü immer 24px scrollbar, daher der Scrollbalken.
