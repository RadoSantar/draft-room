# Session-Log 30.12.2026 – Seite offline lesbar

Andi: Idee «Offline lesbar mit dem letzten Stand» umsetzen.

- `sw.js`: immer zuerst das Netz, die Kopie nur ohne Verbindung, bei Serverfehler (5xx) oder wenn 5 Sekunden nichts kommt.
  Jede Antwort aus dem Netz ersetzt die Kopie. Eine Kopie pro Datei, unabhängig von `?v=`/`?name=`.
- Nach dem Laden einer Seite holt der Service Worker höchstens alle 15 Minuten alle Seiten und Daten (`FILES`). Offline
  gehen darum auch Seiten, die auf dem Gerät noch nie offen waren. **Neue Seite oder Datei in `data/`: in `FILES` ergänzen.**
- Schriften, Supabase-Bibliothek und Team-Logos werden mitgespeichert. Live-Daten von ESPN (Free Agents, Punkterechner)
  gibt es offline nicht, dort steht die übliche Fehlermeldung.
- Hinweis unten links (`initOfflineHint` in shared.js): «Offline-Modus · Stand heute, 14:05». Der Knopf
  «Wieder online · Neu laden» erscheint erst, wenn eine echte Anfrage durchkommt: `navigator.onLine` meldete auf Andis
  Android im Flugmodus fälschlich «online».
- Design und Draft-Board: offline gemachte Änderungen werden gemerkt (`draftroom-unsaved`) und beim nächsten Laden mit
  Netz gespeichert, sonst würde der ältere Cloud-Stand sie überschreiben.
- Cache-Busting: `?v=20261230m`.

Geprüft mit Playwright (390 px): alle Seiten offline mit gleichem Inhalt wie online, Gerät hatte vorher nur die Startseite
offen. Neue Daten erscheinen mit Netz sofort. Auf Andis Android funktioniert das Offline-Lesen.
