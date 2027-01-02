# 2.1.2027: Manager des Monats (Nummer 45)

- Vier Mal pro Saison: September (Woche 1 bis 4), Oktober (5 bis 8), November (9 bis 12), Dezember (13 bis 17, mit Playoffs, weil alle zehn Teams weiterspielen). Regel ist Claudes Vorschlag.
- `monthAwards()` in season.js rechnet: In vier Wertungen (Siege, Punkteschnitt, Anteil der bestmöglichen Aufstellung, Steigerung gegenüber den eigenen Wochen davor) bekommt das beste Team 10 Punkte, das letzte 1. Im September fehlt die Steigerung, also höchstens 30 statt 40. Bei Gleichstand zählt der höhere Punkteschnitt. Gezählt werden nur vollständig gespielte Wochen.
- 2026: TM06 (30 von 30), Buhaaner (39 von 40), Queen of Chaos (36 von 40). Dezember steht erst nach Woche 17 fest.
- Laudatio in data/month-awards.json. September bis November von Hand geschrieben, ab Dezember schreibt sie `scripts/month-awards.mjs` am Schluss des Dienstags-Syncs und holt Fehlendes nach. Gewinnt nach einer Punktekorrektur ein anderes Team, wird neu geschrieben. Ohne Text zeigt die Seite nur die Zahlen. Die tägliche Kontrolle meldet eine fehlende Laudatio.
- Anzeige: Hall of Fame (ein Knopf pro Monat, Adresse hall-of-fame.html#manager), Team-Seite unter Awards, News (`2026-w12-manager-des-monats`, Rubrik Spieltag) mit Bild zum Teilen. Das Saison-Archiv speichert `monthAwards` samt Laudatio.
- Der neue Artikel ändert die Bildwahl der älteren Artikel nicht (`choosePictures()` in news-artikel.js).
- Geprüft: Sync-Skript mit Attrappe statt Claude und den Daten der Generalprobe (Finale gespielt), Archiv mit denselben Daten. Ungeprüft: der erste echte Text von Claude, darum die Laudatio Dezember nach dem 5.1.2027 gegenlesen.
- Nachtrag (Andis Wunsch): Der Artikel steht auf der Titelseite der Wochen 4, 8, 12 und 17 als eigener Streifen vor den Resultaten, mit Bild, Schlagzeile und den ersten Sätzen der Laudatio (`draw()` in titelseite.js). Die übrigen Wochen bleiben gleich. Woche 17 mit den Daten der Generalprobe und einem Platzhaltertext geprüft.
