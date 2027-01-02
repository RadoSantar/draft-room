# Changelog

Automatisch gepflegt: jeder inhaltliche Push auf `main` hängt hier automatisch seine Commit-Message an (siehe `.github/workflows/changelog.yml`). Reine Daten-Sync-Commits (`espn-sync-bot`) werden bewusst ausgeklammert, damit hier nur inhaltliche Änderungen stehen.

Für die ausführlichere, im Zusammenhang erklärte Doku (was wurde gebaut, warum, wo im Code) siehe die `docs/session-log-*.md`-Dateien – die werden nicht automatisch generiert, sondern von Claude nach jeder inhaltlichen Änderung von Hand nachgezogen (nicht nur an ausgewählten Punkten), damit bei Kontextverlust möglichst wenig Information verloren geht.

Einträge ab hier kommen automatisch dazu.

## 2026-09-15 – `7f9b714` Automatischer Changelog als zusätzliches Backup

Neuer Workflow (changelog.yml) hängt bei jedem inhaltlichen Push auf
main automatisch die Commit-Message an docs/CHANGELOG.md an – rein
mechanisch aus git log, ohne KI-Zusammenfassung. Reine Daten-Sync-
Commits werden über paths-ignore ausgeklammert, damit der Changelog
nicht von wöchentlichen ESPN-Syncs zugemüllt wird; ein Guard gegen
Doppel-Einträge und einen Selbst-Trigger-Loop ist auch drin.

Ergänzt (ersetzt nicht) die ausführlicheren docs/session-log-*.md-
Dateien: der Changelog ist die lückenlose, garantiert aktuelle
Rohliste; die Session-Logs bleiben die verständnis-basierte
Zusammenfassung, die ich von Hand an sinnvollen Punkten aktualisiere.

## 2026-09-15 – `d10ac3f` Standings: Conference-Ansicht statt Liga-Ansicht als Default

Die Liga-weite Tabelle war der Default-Tab, Conference-Aufteilung nur
per Klick erreichbar - umgedreht, da die Conference-Einteilung für die
Liga die relevantere Sicht ist. render Standings() respektiert jetzt
den aktuell aktiven Tab statt hart die Liga-Ansicht einzublenden.

## 2026-09-15 – `c8d9d06` Transaktionen: neuste zuerst statt chronologisch aufsteigend

Innerhalb einer Woche standen die Transaktionen bisher in Einfüge-
Reihenfolge (älteste zuerst), da neue Einträge einfach ans Array
angehängt werden. Jetzt nach Datum absteigend sortiert.

Sortiert über das Datumsfeld (de-CH-String, T.M.JJJJ), nicht über die
id: ein erster Versuch, die id (die bei echten Sync-Einträgen mit
Date.now() endet) für die Sortierung zu nutzen, scheiterte an älteren
Platzhalter-Transaktionen mit anderer id-Form (z.B. "fa-12353e34" –
Number() interpretiert das als Exponentialschreibweise 12353e34, eine
riesige Zahl, die fälschlich als "neuste" sortiert hätte). Mit echten
Daten gegen diese Falle getestet, bevor gepusht wurde.

## 2026-09-15 – `2d1acf1` Startseite: Interaktive-Tools-Sektion als klar klickbare Kachel-Karten

Bisher stand pro Tool nur ein unterstrichenes Link-Wort am Zeilenanfang,
gefolgt von normalem Fliesstext ("Punkterechner – Stats eintragen...")
– auf Touchscreens nicht erkennbar als klickbar, und der tatsächliche
Tap-Bereich war winzig (nur das erste Wort).

Ersetzt durch ein Kachel-Grid (analog zum bestehenden Kapitel-
Übersichts-Grid direkt darüber): jede Karte ist komplett anklickbar
(Titel + Beschreibung + ein durchgehend sichtbarer amberfarbener
Pfeil-Button), nicht nur hover-abhängig, damit es auch ohne Maus/Hover
sofort als Button erkennbar ist. "Team-Design" (kein echter Link) aus
der Liste raus, jetzt als eigener Hinweistext unter dem Grid statt als
falscher Kachel-Eintrag.

Mit Playwright bei 390px (Handy) und 1200px (Desktop) getestet, inkl.
Klick-Test dass die ganze Kachel (auch der Beschreibungstext, nicht nur
der Titel) den Link auslöst.

## 2026-09-15 – `c842b1b` Neues Feature: wöchentlicher Gesamt-Recap im Boulevard-Stil

Zusätzlich zu den bestehenden Einzel-Spiel-Recaps schreibt Claude jetzt
pro abgeschlossener Woche einen separaten Überblick über den gesamten
Spieltag - Schlagzeile + Fliesstext, der die 3-4 interessantesten
Geschichten der Woche (Upsets, Standout-Leistungen, Kollapse, Bank-
Patzer, Team-Storylines) zu einem Erzählbogen verwebt statt jedes Spiel
einzeln abzuklappern. Neuer System-Prompt mit explizitem Boulevard-
Zeitungs-Ton, angelehnt an den bestehenden Recap-Stil aber bewusst
reisserischer im Kopf (Schlagzeile) und cross-game statt pro Spiel.

- generate-recaps.mjs: callClaude() nimmt jetzt systemPrompt/maxTokens
  als Parameter (vorher hart auf den Einzel-Recap-Prompt/600 Tokens
  verdrahtet), damit Einzel- und Wochen-Recap denselben API-Call-Code
  teilen können. Neue buildWeekPrompt() baut aus allen Spielen der
  Woche einen kompakten Fakten-Digest (Endstand + Upset-Info + 2
  stärkste Fakten pro Spiel aus derselben collectFacts()-Quelle wie
  die Einzel-Recaps). generateWeekRecap() parst die Antwort an der
  Leerzeile in Schlagzeile/Text.
- sync-espn.mjs: ruft generateWeekRecap() im bestehenden Recap-Block
  auf und schreibt das Ergebnis idempotent (ein Eintrag pro Woche) nach
  data/week-recaps.json.
- schedule.html: neuer Anzeige-Block pro Woche, visuell klar getrennt
  von den einzelnen Spiel-Recap-Buttons (dunkle Karte mit Amber-Rand,
  Schlagzeile in Display-Font). Mit Playwright bei 390px und 1200px
  getestet.

data/week-recaps.json startet leer, wird beim nächsten Sync-Lauf nach
Woche 1 befüllt.

## 2026-09-15 – `36e4c6f` Gesamt-Recap auf schedule.html jetzt einklappbar

War bisher als reine Text-Karte immer voll ausgeklappt sichtbar -
gleiche Behandlung wie die Einzel-Spiel-Recaps: <details>/<summary>
mit Tag + Schlagzeile immer sichtbar (das ist der Hook zum Aufklappen),
Fliesstext klappt per Klick auf/zu, rotierender Pfeil-Indikator wie
beim Einzel-Recap-Button. Mit Playwright bei 390px und 1200px getestet,
inkl. Klick-Test für Auf-/Zuklappen.

## 2026-09-15 – `268a425` Header: Sync-Auswahl + Tool-Nav auf dem Handy hinter Menü-Button eingeklappt

Auf schmalen Screens brauchte der Header bisher 4 Zeilen (Titel, Team-
Sync-Auswahl, dann die Nav-Pills umgebrochen auf 2 weitere Zeilen) -
bei sticky Header dauerhaft sichtbarer Platzverlust beim Scrollen
durch lange Listen (Spielplan, Draft Board etc.). Betrifft draft-
board.html, my-team.html, power-rankings.html und schedule.html
(index.html hat mit dem Kapitel-Menü bereits eine eigene kompakte
Lösung und war nicht betroffen).

Neuer Hamburger-Button (id="navToggle") direkt neben dem Titel: auf
≤640px sind Sync-Auswahl und Tool-Nav standardmässig eingeklappt
(header bleibt eine einzige kompakte Zeile), Klick auf den Button
klappt beides in einem Rutsch auf. Auf breiteren Screens ist der
Button unsichtbar und beide Blöcke wie bisher immer sichtbar - keine
Verhaltensänderung am Desktop.

- theme.css: neue .nav-toggle-Styles + Collapse-Regeln für
  .header-sync-wrap/.tool-nav unter header.topbar.nav-open, zentral
  für alle Seiten statt pro Seite dupliziert.
- shared.js: neue initHeaderNav() verdrahtet den Button (Klick
  schaltet die Klasse "nav-open" auf <header>), exportiert über
  window.DraftRoomShared wie initThemePicker/initSyncBar.
- Die 4 betroffenen Seiten: Toggle-Button-Markup ergänzt, initHeaderNav()
  aufgerufen.

Mit Playwright auf allen 4 Seiten bei 390px (Toggle sichtbar,
Sync/Nav initial eingeklappt, nach Klick aufgeklappt) und 1200px
(Toggle unsichtbar, alles wie gehabt sichtbar) getestet.

## 2026-09-15 – `bf7b509` Cache-Busting für theme.css/shared.js + Kapitel-Header-Umbruch auf der Startseite gefixt

1. Cache-Busting (?v=20260915 an theme.css/shared.js in allen 5 Seiten):
   Nach dem letzten Header-Umbau hat der Nutzer das Update auf dem Handy
   nicht gesehen - höchstwahrscheinlich eine alte gecachte Kopie von
   theme.css/shared.js im Browser, da beide bisher ohne Versionierung
   eingebunden waren. Kommentar in beiden Dateien ergänzt: bei künftigen
   inhaltlichen Änderungen das v= in ALLEN Seiten mit hochzählen.

2. Startseite: Kapitel-Anzeige im Header sprang bei langen Namen um
   (z.B. "Draft-Ablauf") auf eine eigene Zeile, weil chapter-nav dann
   nicht mehr neben dem Titel in die Zeile passte. Root Cause beim
   Debuggen zweimal verschoben:
   - Erster Versuch (flex:1 auf chapter-nav) liess es stattdessen IMMER
     umbrechen (flex-grow verändert die Wrap-Entscheidung selbst).
   - Eigentliche Ursache: .title-group hatte keinen white-space:nowrap
     auf dem Titel-Text - unter Shrink-Druck konnte "Fantasy Playbook"
     selbst intern umbrechen (min-content einer wrappenden Textzeile ist
     nur das längste Wort), was die ganze Header-Zeile aufblähte.
   Fix: neuer .header-top-row-Wrapper um Titel+Kapitel-Anzeige (am
   Desktop per display:contents transparent, unverändertes Verhalten),
   am Handy ein eigener nowrap-Flex-Block mit fixer Breite - der Name
   wird bei Platzmangel mit "…" abgeschnitten statt umzubrechen, der
   Titel bleibt garantiert einzeilig (white-space:nowrap).

3. Beim Debuggen von (2) einen echten Bug aus dem letzten Header-Umbau
   gefunden: die Collapse-Regel in theme.css (header.topbar
   .header-sync-wrap{display:none}) war zu breit gefasst und traf auch
   die Startseite, die aber gar keinen .nav-toggle-Button hat - die
   Team-Sync-Auswahl war dort auf dem Handy dauerhaft unsichtbar, ohne
   Weg sie aufzuklappen. Gefixt mit :has(.nav-toggle), damit die
   Collapse-Regel nur die 4 Seiten mit echtem Toggle-Button trifft.

Alle 5 Seiten mit Playwright bei 390px getestet (alle Kapitel-Namen,
inkl. der beiden längsten "Draft-Ablauf"/"Draft-Tipps": Header bleibt
einzeilig, Sync-Auswahl wieder sichtbar) und bei 1200px (Desktop
unverändert, kein Abschneiden).

## 2026-09-15 – `e9c8e0c` Neues Feature: Wochen-Vorschau vor dem ersten Spiel des Spieltags

Analog zum bestehenden Wochen-Recap (Gesamt-Rückblick nach dem
Spieltag), aber nach vorne gerichtet: ein Ausblick im selben Boulevard-
Stil auf die KOMMENDE, noch nicht gespielte Woche - was steht auf dem
Spiel, welche Serien/Playoff-Implikationen/Revanchen sind relevant.

Timing: der Sync läuft laut Cron nur dienstags (siehe espn-sync.yml),
die kommende Woche startet üblicherweise donnerstags - die Vorschau
für Woche N+1 wird also in genau dem Dienstags-Lauf generiert, der
auch den Recap für die gerade abgeschlossene Woche N schreibt, und ist
damit automatisch rechtzeitig vor dem Anpfiff fertig. Läuft unabhängig
vom Recap-Block, weil sie schon vor Woche 1 sinnvoll ist.

Technisch:
- scripts/sync-espn.mjs: neue buildPreviewMoments() baut für ein noch
  nicht gespieltes Spiel einen Fakten-Satz nur aus dem, was schon vor
  dem Anpfiff feststeht (Bilanz, Serie, Tabellenplatz, Playoff-Kontext,
  Erwartungswert, frühere Duelle) - wiederverwendet dafür
  findStreakFact/findConferenceStandingFact/findPlayoffRaceFact/
  findExpectationFact/findRematchFact, die alle ohnehin nur Team-IDs
  und Bilanz/Historie brauchen, keine Scores DIESES Spiels. Neuer
  Block in main() (unabhängig vom lastCompletedWeek>0-Block): findet
  die kommende Woche über scoreboard.json (das dank ESPNs API schon
  alle 15 Wochen inkl. noch ungespielter Paarungen enthält), prüft ob
  sie wirklich noch nicht begonnen hat (alle Spiele UNDECIDED), und
  schreibt data/week-previews.json fort.
- scripts/generate-recaps.mjs: neue collectPreviewFacts()/
  buildWeekPreviewPrompt()/generateWeekPreview() + eigener
  WEEK_PREVIEW_SYSTEM_PROMPT (Konjunktiv/Futur statt Rückblick, explizit
  keine erfundenen Ergebnisse). pickFactsForGame() nimmt jetzt einen
  optionalen factCollector-Parameter, damit Vorschau und Recap dieselbe
  Kategorie-Deckelung/Zufallsauswahl-Logik teilen können.
- schedule.html: neuer "🔮 Vorschau auf die Woche"-Block, gleiche
  einklappbare Kartenoptik wie der Gesamt-Recap-Block, erscheint am
  Kopf der jeweils kommenden Woche. Mit Playwright bei 390px und
  1200px getestet (zu/aufgeklappt).

Mit gemockter API getestet: Prompt-Aufbau, Schlagzeile+Text-Parsing
und Fakten-Auswahl funktionieren wie erwartet. data/week-previews.json
startet leer, wird ab dem nächsten Dienstags-Lauf befüllt.

## 2026-09-15 – `cc553c1` Spielplan: aktuelle Woche rutscht nach oben, vergangene Wochen eingeklappt

Ab Mittwoch (Tag nach dem Dienstags-Sync) wird die neue Liga-Woche zur
"aktuellen" Woche befördert und an den Anfang der Seite verschoben.
Wochen vor der aktuellen werden automatisch in <details>-Elemente
eingeklappt (neueste zuerst), damit die Seite bei fortschreitender
Saison nicht durch 15 Wochen gescrollt werden muss.

## 2026-09-15 – `b274d78` Wochen-Vorschau erst ab Mittwoch sichtbar

Die Vorschau wird zwar schon am Dienstag vom Sync generiert, soll aber
erst ab Mittwoch (Tag, an dem die Woche zur "aktuellen" wird) auf der
Seite erscheinen. Nutzt dieselbe Reveal-Datum-Logik wie das
Nach-oben-Rutschen der aktuellen Woche.

## 2026-09-15 – `e4d9ac9` Session-Log: Redundanz-Fix, neue Fakten-Kategorien, Wochen-Vorschau, Spielplan-Aufräumen

Der automatische Changelog (docs/CHANGELOG.md) hatte die Commits schon
erfasst, aber die ausführliche, von Hand gepflegte Session-Doku
(docs/session-log-*.md) war seit dem letzten Eintrag vom 2026-09-14
nicht nachgezogen worden - holt den kompletten Stand seither nach:
Bank-Thema-Redundanz-Fix, 13 neue Fakten-Kategorien + season-stats.json,
komplettes Wochen-Vorschau-Feature, Spielplan-Reordering/Einklappen,
Mittwoch-Gating für die Vorschau.

## 2026-09-15 – `660e2b1` Standings: kassierte Punkte + Punktedifferenz ergänzt

pointsAgainst steckte bereits in data/standings.json, wurde bisher nur
nicht angezeigt. Statt einer weiteren vollen Spalte (auf Mobile kein
Platz mehr) zeigt die bestehende Punkte-Spalte jetzt zweizeilig:
erzielte Punkte oben (wie bisher), kassierte Punkte + Differenz klein
darunter.

## 2026-09-15 – `2a82e7b` Session-Log: Standings-Erweiterung (kassierte Punkte/Diff) nachgetragen

## 2026-09-15 – `5c9bb75` Session-Log: neues Stats-Ökosystem (8 Kategorien) + Punkt-D-Vorbereitung nachgetragen

## 2026-09-15 – `f456b41` Session-Log: Saison 2024/2025 Liga-Historie + Stats-Verifikationsstand nachgetragen

## 2026-09-15 – `0f3b801` Punkt D: Fakten-Funktionen für die Liga-Historie (Titelverteidiger, All-Time-Rekorde, Playoff-Geschichte)

Nutzer hat bestätigt, dass 2024 die Gründungssaison war (keine älteren
Daten zu erwarten) - jetzt drei neue find*Fact()-Funktionen, die
data/league-history.json konsumieren:

- findDefendingChampionFact: Titelverteidiger-Storyline früh in der
  neuen Saison (bis Woche 6, danach hat jedes Team sein eigenes Momentum).
- findAllTimeRecordFact: diese Woche wird ein All-Time-Liga-Rekord
  (Spieler- oder Team-Wochenpunkte) aus der Hall of Fame geknackt.
- findPlayoffHistoryFact: die beiden Teams standen sich schon in einem
  früheren Playoff-Spiel gegenüber - grössere Geschichte als die
  reguläre Saison-Revanche (findRematchFact).

defendingChampion/playoffHistory sind vorschau-tauglich (brauchen keine
Spielleistung dieser Woche) und laufen deshalb auch in buildPreviewMoments;
allTimeRecord braucht den echten Spielstand und ist nur im Recap aktiv.

In generate-recaps.mjs: alle drei in collectFacts()/collectPreviewFacts()
(Fliesstext), BADGE_POOL (defendingChampion/allTimeRecord/playoffHistory-
Spitznamen), BADGE_CATEGORY_TO_FACT_CATEGORY und pickBadge() verdrahtet.

Getestet via gemocktem Claude-API-Call: alle drei Kategorien rendern
korrekt im Recap- und im Vorschau-Prompt, Cap-Mechanismus greift wie
erwartet.

## 2026-09-15 – `d7cca25` Session-Log: Punkt D vollständig abgeschlossen (Playoff-Bracket, Hall of Fame, Fakten-Funktionen) nachgetragen

## 2026-09-15 – `90c3b83` Standings: 'Kass.' zu 'PA' geändert (Nutzer-Feedback: unklare Abkürzung)

## 2026-09-16 – `d62b56b` Mein Team: Trade-/Drop-Tipps richten sich ab echten Saisonpunkten nach der Realität statt der Vorschau

Bisher basierten Positions-Stärke... nein, konkret: Bank-Sortierung,
Drop-Kandidat, Free-Agent-Ranking und Trade-Ideen liefen komplett auf
Basis der statischen Preseason-Projektion (proj) - auch noch in Woche
10, obwohl längst echte Ergebnisse vorliegen. Neue playerValue()-
Funktion in my-team.html: sobald ein Spieler mind. 2 echte Auftritte
(Start oder Bank) in dieser Saison hat, wird sein Vorschau-proj durch
eine Rest-Saison-Schätzung ersetzt (bereits erzielte Punkte + Punkte-
schnitt × geschätzt verbleibende Wochen) - bleibt auf der proj-Skala,
damit beide direkt vergleichbar sind. Real-basierte Werte sind amber
markiert (Bank-Liste, Free-Agent-Karten, Trade-Karten), damit sichtbar
bleibt, welche Zahl worauf beruht.

Dafür in sync-espn.mjs: archiveSeasonStats() trackt totalPoints/
gamesPlayed jetzt für JEDEN Auftritt (Start UND Bank), nicht mehr nur
für Starts - sonst hätte ein Spieler, der mal gebenched wurde, künstlich
niedrige Werte bekommen. findSeasonDraftValueFact() entsprechend auf
gamesPlayed statt starterWeeks als Durchschnitts-Divisor umgestellt.

Getestet per Playwright mit gemocktem season-stats.json (zwei Spieler
mit synthetischen echten Punkten, einer über-, einer unterperformt ggü.
Projektion) - Bank-Sortierung, Drop-Kandidat und Trade-Karten reagieren
korrekt, amber-Markierung sitzt an den richtigen Stellen. Aktiviert sich
live automatisch, sobald echte season-stats.json-Daten mit gamesPlayed
vorliegen (erste echte Daten kommen mit dem Woche-2-Abschluss).

## 2026-09-16 – `692b9a8` Session-Log: PA-Label + Mein-Team-Echte-Punkte-Feature (neuer Tages-Log 2026-09-16)

## 2026-09-16 – `62a871c` Session-Log: Woche-1-Backfill und Punkteschnitt-Anzeige nachgetragen

## 2026-09-16 – `df0b4a8` Mein Team: Bewertungs-Basis als expliziter Toggle statt nur automatisch

Nutzer wollte selbst wählen können, ob Berechnung/Fairness durchgehend
auf Projektion oder auf dem Live-Punkteschnitt basiert - bisher schaltete
das nur automatisch pro Spieler um (sobald genug echte Spiele vorliegen).

Neuer Toggle "Projektion" / "Live-Punkteschnitt" oben auf der Seite
(gleiche Pill-Optik wie die Conference/Liga-Tabs auf schedule.html),
Wahl persistiert in localStorage (draftroom-value-mode). playerValue()
respektiert jetzt VALUE_MODE: "proj" erzwingt für ALLE Spieler die
Projektion (auch wenn echte Daten vorliegen), "live" ist das bisherige
automatische Verhalten (echte Daten wo vorhanden, sonst Projektions-
Fallback für Spieler ohne genug Auftritte).

Wirkt jetzt konsistent überall auf der Seite, nicht nur bei Trade/Drop
wie ursprünglich: Roster-Sortierung (Starter UND Bank), Positions-
Stärke-Analyse (neue posTotalsForRoster()/computeLeagueAvgLive() als
Live-Pendant zu power-rankings.json's fest proj-basierten posTotals -
Power-Rankings-Seite selbst bewusst unverändert gelassen, eigenständige
"Kader-Stärke laut Draft"-Kennzahl), Free-Agent-Empfehlungen, Trade-
Ideen. Erklärtexte unter jeder Sektion wechseln automatisch mit dem
Modus (inkl. Korrektur: der Verweis auf "derselbe Massstab wie im
Trade-Fairness-Kalkulator" erscheint nur noch im Projektion-Modus, da
im Live-Modus nicht mehr zutreffend).

Getestet via Playwright mit gemocktem season-stats.json: Toggle-Klick
wechselt Modus, re-rendert alle Sektionen korrekt (Bank-Sortierung,
Team-Analyse-Zahlen, Trade-Copy-Text), localStorage-Persistenz über
Reload hinweg verifiziert. Ein Test-Artefakt unterwegs gefangen und
korrekt als solches identifiziert (page.route()-Interception überlebt
in dieser Playwright-Umgebung keinen page.reload() - kein Bug im
eigentlichen Code, nur beim Testaufbau selbst).

## 2026-09-16 – `62f4b8f` Session-Log: Bewertungs-Basis-Toggle nachgetragen

## 2026-09-16 – `9e2a1e3` Mein Team: Schwelle für Live-Modus auf 1 Spiel gesenkt

Nutzer bemerkte: Toggle wechselt Texte, aber keine Werte - Ursache war
keine Bug, sondern MIN_GAMES_FOR_REAL=2 bei aktuell erst 1 abgeschlossener
Woche (jeder Spieler fällt noch auf proj zurück). Nutzer wollte lieber
sofort mit den Woche-1-Daten sehen können, auch auf Kosten der höheren
Streuung eines Einzelspiels - Schwelle auf 1 gesenkt. Disclaimer-Text
entsprechend angepasst, inkl. Hinweis dass der Schnitt bei 1-2 Wochen
noch verrauscht ist und sich mit mehr Wochen stabilisiert.

Getestet: mit gemocktem 1-Wochen-Datensatz aktiviert der Live-Modus
jetzt sofort korrekt (amber, abweichende Werte ggü. Projektion).

## 2026-09-16 – `944d731` Session-Log: Toggle-Sichtbarkeit + Schwelle-auf-1-Feedback nachgetragen

## 2026-09-16 – `5ce2c0f` Mein Team: Live-Modus optimiert jetzt auch die Aufstellung selbst, nicht nur die Zahlen

Nutzer-Beobachtung: Toggle auf "Live-Punkteschnitt" änderte nur die
angezeigten Werte, aber wer Starter/Bank ist blieb unverändert - die
Aufstellung kam weiterhin unverändert aus roster.json (dort serverseitig
fest proj-optimal berechnet).

Client-seitiger Nachbau von buildOptimalLineup() aus scoring.mjs
(identische STARTER_SLOTS-Definition), aber nach playerValue() statt
starr nach proj sortiert: buildOptimalLineupByValue() + liveOptimizedTeam()
als Wrapper. Jetzt überall verwendet, wo eine roster.json-Team-Struktur
konsumiert wird (Roster-Anzeige, Free-Agent-Drop-Kandidat, Trade-Ideen -
sowohl fürs eigene Team als auch für jedes andere Team in der Schleife),
damit Aufstellung UND angezeigte Zahlen konsistent demselben Modus folgen.

Im Projektion-Modus liefert das dieselbe Aufstellung wie bisher (da
playerValue() dort ohnehin auf proj zurückfällt) - reine Verhaltensänderung
im Live-Modus: ein Bankspieler mit besserem echtem Punkteschnitt kann jetzt
tatsächlich einen bisherigen Starter verdrängen.

Getestet mit vollständig kontrolliertem Mock-Roster (auch roster.json/
power-rankings.json gemockt, nicht nur season-stats.json, da echte
proj-Werte zwischen Testläufen durch laufende Hintergrund-Syncs drifteten):
ein Bankspieler mit niedriger Projektion aber hohem Live-Boost wird im
Live-Modus korrekt zum Starter befördert, ein bisheriger Starter dafür
korrekt auf die Bank verdrängt - im Projektion-Modus bleibt die
ursprüngliche Aufstellung unverändert.

## 2026-09-16 – `9d207b8` Session-Log: Aufstellungs-Reoptimierung im Live-Modus nachgetragen

## 2026-09-16 – `e8b196b` Mein Team: Schwächste-Positionen-Ranking auf prozentuale statt absolute Abweichung umgestellt

Nutzer-Beobachtung: Free-Agent-/Trade-Vorschläge zeigten fast nur QBs,
obwohl bereits 2 im Roster stehen (kein dritter nötig, höchstens ein
Ersatz) - RB/WR-Bedarf (dort theoretisch bis zu 4 startbar) kam kaum vor.

Root Cause: die "schwächste Position" wurde nach absolutem Punkte-Diff
zum Liga-Schnitt bestimmt. QB macht in diesem Scoring-System grundsätzlich
viel mehr Rohpunkte als andere Positionen (Team-Summen ~1000 bei QB vs.
~300 bei TE/K vs. ~30 bei DST) - jede kleine relative QB-Schwäche erzeugt
dadurch einen riesigen absoluten Punkte-Rückstand, der die Auswahl fast
immer dominiert, während ein echtes RB/WR-Loch mit kleinerem absoluten
aber grösserem relativen Rückstand systematisch unterging.

Fix: renderAnalysis() berechnet jetzt zusätzlich pctDiff (Diff/Liga-Ø)
und sortiert danach statt nach dem absoluten Diff - sowohl für die
"Schwächste Position(en)"-Anzeige als auch für targetPositions in
renderFreeAgents()/buildTradeIdeas() (Auswahl, welche Positionen für
Free-Agent-/Trade-Vorschläge durchsucht werden). Tabellen-Spalte zeigt
jetzt Punkte-Diff UND Prozent nebeneinander, damit die Rangierung
nachvollziehbar bleibt. targetPositions-Anzahl von 2 auf 3 erhöht,
damit mehr Positionsvielfalt in einer Ansicht sichtbar wird.

Getestet mit vollständig kontrolliertem Mock (QB: -100 Punkte/-10%,
RB: -60 Punkte/-12%) - Tabelle zeigt beide Prozentwerte korrekt, "Schwächste
Positionen"-Text listet RB jetzt korrekt VOR QB trotz kleinerem absoluten
Rückstand, genau das vom Nutzer beschriebene Szenario aufgelöst.

## 2026-09-16 – `96fdb56` Session-Log: Prozentuale Positions-Ranking-Umstellung nachgetragen

## 2026-09-16 – `7c9dec0` Mein Team: Drop-Kandidat berücksichtigt jetzt die Position des Free-Agent-Vorschlags

Bug: Der "Drop-Kandidat"-Hinweis neben Free-Agent-Vorschlägen wählte bisher
global den schwächsten Bankspieler über alle Positionen hinweg (weakestBenchDrop),
unabhängig davon, für welche Position der Free Agent vorgeschlagen wurde.
Konkreter Fall: Stafford (QB) performt schwach -> ein QB-Free-Agent wird
vorgeschlagen -> als Drop-Kandidat erschien aber Rico Dowdle (RB), obwohl nur
1 QB startbar ist und ein RB-Drop für ein QB-Upgrade keinen Sinn ergibt.

Fix: weakestBenchDrop(team) entfernt, durch weakestAtPos(team, pos) ersetzt.
Sucht zuerst den schwächsten Bankspieler auf genau dieser Position; gibt es
dort keinen Bankspieler (typ. bei K/DST mit oft nur 1 Rostered-Spieler),
fällt die Funktion auf den aktuellen Starter dieser Position zurück und
kennzeichnet ihn als "würde ersetzt" statt fälschlich eine andere Position
vorzuschlagen. renderFreeAgents ruft weakestAtPos jetzt pro Position einzeln
innerhalb der Karten-Schleife auf statt einmal global davor.

Verifiziert per direktem Funktionstest (Playwright, window-Hook auf
weakestAtPos, da der Live-ESPN-FA-Endpoint in dieser Sandbox nicht mockbar
ist): weakestAtPos(team, 'QB') liefert jetzt korrekt "Backup QB" statt
"Rico Dowdle"; Fallback auf den Starter bei fehlender Bank-Tiefe (K-Beispiel)
funktioniert wie erwartet.

## 2026-09-16 – `bc3739b` Session-Log: Positionsgenauer Drop-Kandidat nachgetragen

Backup-Eintrag für den weakestAtPos-Fix (Commit 7c9dec0), damit bei
Kontextverlust nichts verloren geht.

## 2026-09-16 – `0babb3a` Mein Team: Verletzt-Status-Badges (Q/D/O/IR) bei Spielernamen

ESPNs injuryStatus-Feld (QUESTIONABLE/DOUBTFUL/OUT/INJURY_RESERVE/SUSPENSION/
DAY_TO_DAY) wird jetzt in sync-espn.mjs mit durchgereicht (Projektions-Fetch,
Spieler-Pool, roster.json-Kader-Mapping) und in my-team.html sowohl für
rostered Spieler (Starter/Bench, Trade-Karten, Drop-Kandidat) als auch für
Free-Agent-Vorschläge als kompakter Badge neben dem Namen angezeigt. OUT/
INJURY_RESERVE/SUSPENSION heben sich farblich stärker ab als Q/D. ACTIVE
und fehlende Werte zeigen bewusst keinen Badge.

Ziel: einen angeschlagenen Starter nicht übersehen bzw. bei FA-/Trade-
Vorschlägen sofort sehen, ob ein empfohlener Spieler gerade verletzt ist.

Verifiziert per Playwright mit gemocktem Roster (4 unterschiedliche Status-
Werte auf Starter/Bench verteilt) - alle 4 Badges erscheinen mit korrektem
Label und korrekter is-out-Einfärbung, Spieler ohne Status zeigen keinen
Badge.

## 2026-09-16 – `c9015ff` Session-Log: UX-Erweiterungen gestartet, Injury-Badges nachgetragen

Neuer Session-Log für das "mach alles"-UX-Paket, Backup-Eintrag für den
Injury-Badge-Fix (Commit 0babb3a).

## 2026-09-16 – `9401f3d` Mein Team: Skeleton-Ladezustände und Retry-Buttons bei Fehlern

Bisher zeigte die Seite beim Laden der Free-Agent-Empfehlungen nur einen
Textstatus ohne visuelles Feedback, und ein fehlgeschlagener Fetch (initiale
Liga-Daten oder Free Agents) endete in einer Sackgasse ohne Möglichkeit,
es direkt erneut zu versuchen - gerade auf dem Handy/bei wackligem Netz
spürbar.

Fix:
- Neue Skeleton-Puls-Platzhalter (.mt-skeleton) während Free-Agent-Fetches
  laufen, statt leerer Fläche.
- Retry-Button bei fehlgeschlagenem Free-Agent-Fetch, ruft renderFreeAgents
  mit denselben Argumenten erneut auf.
- Initialer Datenload (power-rankings/roster/rostered-ids/season-stats) in
  loadInitialData() gekapselt, bei Fehler ebenfalls Retry-Button statt
  Sackgasse.

Verifiziert per Playwright: erster Ladeversuch schlägt gezielt fehl (500),
Retry-Button erscheint und lädt beim Klick erfolgreich nach; nach
Team-Auswahl sind kurz Skeleton-Karten sichtbar, danach (da der Live-ESPN-
Endpoint in dieser Sandbox nicht mockbar ist) schlägt der FA-Fetch fehl und
zeigt korrekt den Retry-Button.

## 2026-09-16 – `5795a4f` Session-Log: Skeleton-Ladezustände und Retry nachgetragen

Backup-Eintrag für Commit 9401f3d.

## 2026-09-16 – `931f974` Mein Team: Neue Sektion "Deine Saison bisher" mit eigener Team-Statistik

sync-espn.mjs sammelt pro Team schon lange viele Kennzahlen (Streaks,
knappe Spiele/Blowouts, Wochen als Top-/Flopscorer der Liga, verpasste
Bank-Swaps, Überraschungssiege) in season-stats.json - bisher aber nur
als Zutat für Recap-Fakten genutzt, nirgends als eigene Übersicht pro
Team sichtbar.

Neue Sektion zwischen Roster und Team-Analyse fasst diese Werte in einer
Kachel-Übersicht zusammen: aktuelle Serie, längste Serie der Saison,
knappe Spiele (Marge < 5 Punkte), Blowouts (Marge > 30 Punkte), Wochen als
Topscorer/Flopscorer der Liga, Überraschungssiege (Sieg als Aussenseiter
laut Projektion) und Bank-Punkte, die durch den besten verpassten
Starter-Swap pro Woche liegen geblieben wären. Teams ohne Daten (noch
keine Woche ausgewertet) zeigen einen Hinweistext statt einer leeren
Kachel-Fläche.

Verifiziert per Playwright: Team mit gemockten Saisonwerten zeigt alle 8
Kacheln mit korrekt berechneten/formatierten Werten; Team ohne Eintrag in
season-stats.json zeigt korrekt den Fallback-Hinweis statt leerer Kacheln.

## 2026-09-16 – `cb6965c` Session-Log: Team-Statistik-Sektion nachgetragen

Backup-Eintrag für Commit 931f974.

## 2026-09-16 – `b95ed07` Mein Team: Neue "Diese Woche"-Digest-Sektion oben auf der Seite

Bisher waren die wichtigsten Signale über die ganze Seite verteilt (Team-
Analyse, Free-Agent-Empfehlungen, Trade-Ideen) - man musste sich durchscrollen,
um sich ein Gesamtbild zu machen. Neue Sektion "Diese Woche" ganz oben
bündelt zwei Dinge:

1. Schwächste Position + Top-Free-Agent-Empfehlung dafür in einem Satz
   (FA-Empfehlung wird asynchron nachgeladen, sobald renderFreeAgents()
   fertig ist - dieselbe Berechnung, nur zusätzlich oben zusammengefasst).
2. Live-vs-Projektion-Divergenz-Alarm: unabhängig vom aktuell gewählten
   Toggle wird IMMER sowohl die proj- als auch die live-optimale Aufstellung
   berechnet (playerValue()/buildOptimalLineupByValue()/liveOptimizedTeam()
   dafür um einen optionalen modeOverride-Parameter erweitert, Default bleibt
   das globale VALUE_MODE - rückwärtskompatibel). Weicht die live-optimale
   Aufstellung ab (ein Bankspieler mit besserem echtem Punkteschnitt würde
   einen aktuellen proj-Starter verdrängen), erscheint ein Hinweis - nur
   wenn man gerade NICHT schon im Live-Modus ist, sonst zeigt die Aufstellung
   das längst von selbst.

Verifiziert per Playwright: (1) Divergenz-Alarm erscheint korrekt und nennt
den richtigen Bankspieler/Starter bei einem gezielt konstruierten Szenario
(Bankspieler mit riesigem Live-Punkteschnitt, Modus auf "proj" erzwungen).
(2) Schwächste-Position-Hinweis erscheint mit "wird geladen"-Platzhalter,
wechselt nach FA-Fetch korrekt zu "konnte nicht geladen werden" (da der
Live-ESPN-Endpoint in dieser Sandbox nicht mockbar ist - dieselbe bekannte
Einschränkung wie bei den vorherigen FA-Tests dieser Session).

## 2026-09-17 – `d415cd7` Session-Log: "Diese Woche"-Digest nachgetragen

Backup-Eintrag für Commit b95ed07, inkl. Begründung, warum der
Bye-Week-Teil der ursprünglichen Digest-Idee bewusst zurückgestellt wurde.

## 2026-09-17 – `f727393` Mein Team: Neue Sektion "Trending im Waiver Wire"

sync-espn.mjs liest jetzt vor dem Überschreiben von rostered-ids.json den
vorherigen Snapshot, diffed ihn gegen den aktuellen Kader-Stand und schreibt
das Ergebnis nach data/waiver-trends.json: welche Spieler seither liga-weit
neu geholt bzw. gedroppt wurden. Da espn-sync.yml nur dienstags läuft (5x
im 2h-Abstand), deckt der Diff zwischen dem letzten Dienstags-Lauf und dem
ersten des nächsten praktisch eine volle Woche ab - die Seite zeigt bewusst
den echten "seit"-Zeitstempel statt pauschal "diese Woche" zu behaupten.

Für gedroppte Spieler (die evtl. weder gedraftet noch aktuell rostered
sind) wurde allNeededIds um den vorherigen Snapshot erweitert, damit
playerInfo() sie weiterhin über den bestehenden Projektions-Bulk-Fetch
auflösen kann, statt als "Unbekannter Spieler" zu enden. Erster Lauf ohne
Vorgänger-Datei liefert bewusst leere added/dropped-Listen statt den
kompletten aktuellen Kader fälschlich als "neu geholt" zu melden.

my-team.html: neue Sektion zwischen Free-Agent-Empfehlungen und Trade-Ideen,
zweispaltig (Neu geholt / Neu gedroppt, je bis 8 Einträge, nach ADP
sortiert). Liga-weit und team-unabhängig, deshalb nur einmal beim initialen
Laden gefüllt statt bei jedem Team-Wechsel neu berechnet. Initiale
data/waiver-trends.json mit leerem Platzhalter-Stand angelegt (erster
echter Diff erst ab dem übernächsten Sync-Lauf verfügbar).

Verifiziert per Playwright: gemockte Trends-Daten zeigen beide Spalten
korrekt sortiert mit Name/Position/Team/ADP; leerer Anfangszustand
(lastUpdated: null) zeigt korrekt den Hinweistext statt leerer Spalten.

## 2026-09-17 – `9516f91` Session-Log: Trending im Waiver Wire nachgetragen

Backup-Eintrag für Commit f727393.

## 2026-09-17 – `0136531` Mein Team: Neue Sektion "Playoff-Chancen"

sync-espn.mjs berechnet jetzt bei jedem Lauf eine vollständige Playoff-
Hochrechnung für ALLE Teams auf einmal (data/playoff-picture.json), nach
derselben Bracket-Logik wie computePlayoffPicture() (bereits vorhanden für
Recap-Storylines): die 2 Conference-Sieger als Seed 1/2, die 2 besten
Non-Conference-Sieger nach Bilanz als Wildcard-Seeds 3/4 (Punkte als
Tiebreak). Pro Team wird der Status "in" (mit Seed und Vorsprung/Rückstand
zum ersten Verfolger), "chasing" (Rückstand in Siegen zu Platz 4) oder
"eliminated" (auch mit ausschliesslich Siegen aus den verbleibenden Spielen
nicht mehr genug) berechnet - "eliminated" exakt dieselbe simple
Näherungslogik wie im bestehenden findPlayoffRaceFact() für Recaps
(Restspiele = 15 minus zuletzt komplett gewertete Woche).

my-team.html: neue Sektion "Playoff-Chancen" zwischen "Deine Saison bisher"
und "Team-Analyse". Zeigt für das gewählte Team eine passende Kurzeinschätzung
plus eine sortierte Liste aller Teams mit Status-Tag, das eigene Team optisch
hervorgehoben. Vor Woche 8 (dieselbe Schwelle wie findPlayoffRaceFact() in
sync-espn.mjs, hier übernommen statt neu erfunden) erscheint statt der Liste
ein Hinweis, dass es noch zu früh für eine sinnvolle Einschätzung ist.

Verifiziert per Playwright: (A) Woche 5 zeigt korrekt den "zu früh"-Hinweis
ohne Liste. (B) Woche 13 mit 6 Teams in allen 3 Status-Ausprägungen (in
Seed 1-4, chasing mit 0 Siegen Rückstand als Tiebreaker-Fall, eliminated)
zeigt korrekte Sortierung, korrekten Copy-Text für den Tiebreaker-Fall und
korrekte optische Hervorhebung des eigenen Teams.

## 2026-09-17 – `ea30056` Session-Log: Playoff-Chancen nachgetragen

Backup-Eintrag für Commit 0136531.

## 2026-09-17 – `923dcf1` Mein Team: Neue Sektion "Track-Record vergangener Tipps"

sync-espn.mjs erfasst jetzt bei jedem Lauf mit neu abgeschlossener Woche pro
Team die aktuell schwächste Position (proj-basiert, wie auf my-team.html)
und den dazu besten verfügbaren Free Agent (neue fetchTopFreeAgent()-Funktion,
serverseitiger Nachbau von my-team.html's fetchFreeAgents() über denselben
öffentlichen, cookie-losen DEFAULTS_URL-Endpoint) - zusammen mit einem
Baseline-Snapshot aus season-stats.json (Punkte/Spiele des Spielers sowie
der Team-Position zu diesem Zeitpunkt) in data/suggestion-history.json
gespeichert.

Mindestens 2 Wochen später wird jeder noch unbewertete Eintrag automatisch
bewertet: Punkteschnitt des vorgeschlagenen Spielers SEIT der Empfehlung
(Differenz zum Baseline-Snapshot) vs. Punkteschnitt, den das Team an dieser
Position im selben Zeitraum tatsächlich gemacht hat (ebenfalls per Differenz
- season-stats.json führt nur kumulierte Saison-Summen, keine Wochen-
Auflösung, daher dieselbe Snapshot-Diff-Technik wie bei waiver-trends.json).
Verdict "besser"/"schlechter"/"etwa gleich" je nach prozentualer Abweichung
(>10% Schwelle in beide Richtungen). Kein neues Ergebnis, wenn der Spieler
seither noch gar nicht gespielt hat (z.B. Bye Week) - Grading verschiebt
sich automatisch auf den nächsten Lauf.

my-team.html: neue Sektion "Track-Record vergangener Tipps" am Ende,
zeigt für das gewählte Team alle vergangenen Tipps (neueste zuerst) mit
Verdict-Badge oder "wird bewertet"-Platzhalter für noch offene Einträge.

Verifiziert: Grading-Logik separat mit synthetischen Daten in Node
durchgerechnet (zu früh -> bleibt unbewertet; Spieler klar besser ->
"besser"; Spieler hat noch nicht gespielt -> bleibt unbewertet; Spieler
schlechter -> "schlechter" - alle 4 Fälle korrekt). Playwright-Test mit
gemockter Tipp-Historie über 2 Teams: Anzeige filtert korrekt nur die
Einträge des gewählten Teams, sortiert neueste zuerst, zeigt korrekte
Verdict-Klassen/Texte für bewertete und unbewertete Einträge.

## 2026-09-17 – `a9b6a0d` Session-Log: Track-Record vergangener Tipps nachgetragen, UX-Paket abgeschlossen

Backup-Eintrag für Commit 923dcf1 - letzter Punkt der "mach alles"-UX-Liste
aus diesem Arbeitspaket. Alle 7 Punkte (Injury-Badges, Skeleton/Retry,
Team-Statistik-Karte, Diese-Woche-Digest, Trending Free Agents,
Playoff-Chancen, Track-Record) sind jetzt umgesetzt und live.

## 2026-09-17 – `af468be` Mein Team: Texte durchgehend gekürzt gegen zu langes Scrollen

Nutzer-Feedback: die Hinweis-Kachel oben war ein Textblock mit ~180 Wörtern
- man musste zu lange scrollen, um zum eigentlichen Inhalt zu kommen.

Hinweis-Kachel von 8 auf 3 kurze Sätze gekürzt (Näherungs-Disclaimer,
Toggle-Erklärung, Badge-Erklärung - Rest gestrichen, war Nice-to-have-Nuance
ohne Kerninformation). Zusätzlich alle anderen Erklärtexte auf der Seite
durchgesehen und wo sinnvoll gekürzt, ohne Bedeutung zu verlieren: Intro-
Absatz, Modus-Copy (Roster/Analyse/Trades), Saison-Statistik-Copy,
Playoff-Copy (inkl. aller 3 Status-Varianten), Trending-Copy, Track-Record-
Copy, FA-Drop-Hinweise, Digest-Divergenz-Alarm, Datenquelle-Hinweis am
Seitenende. Funktionalität/Bedeutung unverändert, nur Wortzahl reduziert.

Verifiziert per Playwright: alle Copy-Felder rendern weiterhin korrekt
und deutlich kürzer, keine Funktion beschädigt.

## 2026-09-17 – `b814cd1` Session-Log: Texte gekürzt (neuer Tag)

Backup-Eintrag für Commit af468be.

## 2026-09-17 – `7d88c5d` Mein Team: Trade-Ideen jetzt auch in umgekehrter Richtung (1-für-2, 1-für-3)

TRADE_SHAPES enthielt bisher nur [1,1], [2,1], [3,1], [3,2], [2,3] - also nie
den Fall, dass DU wenige, dafür wertvollere Spieler gibst und dafür MEHRERE
vom anderen Team bekommst. bestIdeaForShape()/combinations() unterstützten
das schon immer symmetrisch, es fehlten nur die Shapes [1,2] und [1,3] in
der Liste.

Verifiziert per Playwright mit gezielt konstruiertem Szenario (mein Bank-RB
im Wert von 150 passt exakt zu den zwei Bank-RBs des anderen Teams im Wert
von 80+70=150): die Dedup-Logik (fairster Shape pro Team+Position gewinnt)
wählt jetzt korrekt den 1-für-2-Vorschlag statt eines der bisherigen
Shapes, Verdict "Sehr ausgeglichen".

## 2026-09-17 – `af8c2d0` Session-Log: Trade-Shapes in umgekehrter Richtung nachgetragen

Backup-Eintrag für Commit 7d88c5d.

## 2026-09-22 – `a73779b` Workflows: Cron-Minute von :00 verschoben + Watchdog gegen komplett übersprungene Sync-Tage

Heute (22.9.) feuerte weder der 05:00- noch der 07:00-UTC-Trigger von
espn-sync.yml, obwohl der Workflow aktiv und korrekt konfiguriert war -
laut GitHub selbst ist die volle Stunde die Zeit mit der höchsten Last für
Scheduled-Workflows, wo Läufe eher übersprungen als nur verzögert werden.

1. espn-sync.yml: alle 5 Cron-Zeiten von :00 auf :07 verschoben (reduziert
   das Kollisionsrisiko, behebt es aber nicht vollständig - GitHub gibt für
   Scheduled-Runs keine Garantie).

2. Neuer Workflow espn-sync-watchdog.yml als echtes Netz: läuft 1x pro
   Dienstag um 14:23 UTC (nach dem letzten regulären Versuch um 13:07 UTC,
   bewusst auf einer weiteren Minute abseits von :00), prüft über die
   GitHub-API ob heute schon ein erfolgreicher espn-sync-Lauf war (egal ob
   scheduled oder manuell) und stösst sonst per workflow_dispatch einen
   nach. Mehrere Trigger-Zeiten allein reichen als Netz nicht, wenn
   ausgerechnet alle an einem Tag übersprungen werden - der Watchdog prüft
   das Ergebnis statt einfach nur öfter zu versuchen.

Manueller Sync-Lauf von eben (08:03-08:05 UTC) bereits erfolgreich
durchgelaufen und verifiziert nebenbei die neue serverseitige Logik aus
der letzten Session gegen echte Liga-Daten: playoff-picture.json,
waiver-trends.json und suggestion-history.json enthalten jetzt echte
Woche-2-Einträge (u.a. Kyler Murray/Cairo Santos/Jaguars D/ST als erste
Track-Record-Empfehlungen).

## 2026-09-22 – `c1159d4` Session-Log: Sync-Workflow-Diagnose und Watchdog-Fallback (neuer Tag)

Backup-Eintrag für Commit a73779b.

## 2026-09-22 – `07b9c41` Neue Seite: Hall of Fame (pro Jahr + Allzeit-Rekorde)

Nutzer-Wunsch: "ausserdem brauchen wir noch eine hall of fame eine pro jahr
der liga und eine gesammt wir haben dazu ja schon einige daten können wir
das noch ergänzen?"

Die Daten waren tatsächlich schon lange da: data/league-history.json führt
seit der Liga-Historie-Session pro Vorjahr (2024/2025) Meister, Endstand
und ein hallOfFame-Objekt (beste Team-Saison/-Woche, beste Spieler-Woche) -
wurde bisher aber NIRGENDS angezeigt, nur intern für Recap-Fakten in
sync-espn.mjs genutzt (findDefendingChampionFact, findAllTimeRecordFact
etc.). league-history.json's eigene note hatte das "Gesamt" (All-Time)
schon vorausgesehen: "beste Team-Saison aller Zeiten ... aus den beiden
Jahreswerten oben ableitbar, aber bewusst nicht zusammengefasst
gespeichert" - genau das jetzt clientseitig nachgeholt.

Neue Seite hall-of-fame.html:
- "Allzeit-Rekorde": Meiste Titel, beste Team-Saison, beste Team-Woche,
  beste Spieler-Woche - kombiniert die fixen Vorjahres-Werte aus
  league-history.json.hallOfFame MIT dem live aus scoreboard.json/
  standings.json/season-stats.json berechneten Stand der laufenden Saison
  (2026 ist noch nicht in league-history.json, die wird erst am Saisonende
  von Hand nachgetragen - siehe deren eigene note). Laufende-Saison-Werte
  sind deutlich "live" markiert, da sie noch fallen können.
- "Pro Jahr": eine Karte pro abgeschlossener Saison (neueste zuerst) mit
  Podium, Endtabelle und den jahresspezifischen Rekorden, plus eine
  "läuft"-Karte für die aktuelle Saison ganz oben (Zwischenstand statt
  Meister). Playoff-Ergebnisse (falls vorhanden, z.B. 2025) in einem
  aufklappbaren Detail-Block, um die Seite nicht unnötig zu verlängern.

Nav-Link auf allen 5 bestehenden Seiten ergänzt (Header-tool-nav bzw.
index.html's Mobile-Menü + Tool-Karten-Grid).

Verifiziert per Playwright: Allzeit-Rekorde wählen korrekt zwischen
historischem und Live-Wert (Live gewinnt nur, wenn tatsächlich höher -
im Test z.B. bei Team-Woche/Spieler-Woche, während die historische
Team-Saison 2025 weiterhin vorne liegt). Season-Karten erscheinen in
korrekter Reihenfolge (2026 live, 2025, 2024), Playoff-Details nur bei
Jahren mit vorhandenen Bracket-Daten. Mobile-Screenshot (420px) zur
visuellen Kontrolle geprüft.

## 2026-09-22 – `599c75f` Session-Log: Wochenüberblick-Fix und Hall-of-Fame-Seite nachgetragen

Backup-Einträge für Commit 630dd7c (Wochenüberblick deckt jetzt alle
Spiele ab) und 07b9c41 (neue Hall-of-Fame-Seite).

## 2026-09-22 – `0cf6bf1` Sync: Sanity-Check am Ende + sofortiger Retry nach jedem fehlgeschlagenen Lauf

Nutzer-Wunsch: ein Check nach jedem einzelnen Sync-Lauf (nicht nur einmal
täglich) reduziert die Wartezeit bis zur Reaktion, UND ein inhaltlicher
Sanity-Check am Ende des Sync-Skripts lohnt sich zusätzlich.

1. scripts/sync-espn.mjs: neue runSanityChecks(), ganz am Schluss von
   main() aufgerufen, NACHDEM alle data/*.json-Dateien geschrieben wurden.
   Prüft grobe Plausibilität (erwartete Team-Zahl 10 in standings/power-
   rankings/roster, jedes Team hat einen Kader mit Startern, scoreboard hat
   Wochen) und wirft bei einer Verletzung - dadurch beendet main().catch()
   weiter unten den Prozess mit Exit-Code 1. Bisher hätte eine ESPN-API-
   Störung, die eine teilweise/leere Antwort ohne Exception liefert,
   stillschweigend kaputte Daten committet (Job wäre grün geblieben).
   Verifiziert: aktuelle echte data/*.json-Dateien erfüllen alle Checks
   (10 Teams überall, alle Kader haben Starter, 15 Scoreboard-Wochen).

2. .github/workflows/espn-sync-watchdog.yml: neuer fast-retry-Job, per
   workflow_run-Trigger (feuert innerhalb von Sekunden nach JEDEM
   espn-sync.yml-Lauf, nicht erst beim Tages-Check um 14:23 UTC). Bei einem
   fehlgeschlagenen Lauf (conclusion != 'success', z.B. durch den neuen
   Sanity-Check ausgelöst) wird sofort ein Retry angestossen. Reagiert
   bewusst NUR auf scheduled Läufe (github.event.workflow_run.event ==
   'schedule'), nicht auf workflow_dispatch - sonst würde ein
   fehlschlagender Retry sich selbst erneut triggern (Endlosschleife).
   Der bestehende Tages-Check (jetzt daily-check-Job) bleibt unverändert
   als zweites Netz für den anderen Fehlerfall: dass GAR KEIN Lauf feuert
   (dafür gibt's kein workflow_run-Event zum Reagieren).

## 2026-09-22 – `9e2c2f3` Session-Log: Sanity-Check und Fast-Retry nachgetragen

Backup-Eintrag für Commit 0cf6bf1.

## 2026-09-22 – `bd43df9` Hall of Fame: Ewige Tabelle, Saison-Highlights, Rivalitäten

Nutzer wollte alle vorgeschlagenen Kategorien ausser "Trade-Aktivität über
die Jahre" umgesetzt haben:

1. scripts/sync-espn.mjs: board-Einträge in power-rankings.json bekommen
   jetzt ein id-Feld (Spieler-ID) - bisher nur r/rp/ov/pos/name/team/proj/
   adp, fehlte für eine zuverlässige Verknüpfung mit season-stats.json's
   players[id] (Namensabgleich wäre fehleranfällig gewesen). Rein additiv,
   bricht keine bestehenden Konsumenten (power-rankings.html/draft-board.html
   lesen nur die schon vorhandenen Felder aus).

2. hall-of-fame.html, drei neue Sektionen zwischen Allzeit-Rekorden und
   Pro Jahr:

   - "Ewige Tabelle": Karriere-Bilanz jedes Teams über alle Saisons
     (2024/2025 aus league-history.json + laufende Saison live aus
     standings.json), sortiert nach Titeln dann Sieg-Quote. ⭐-Badge für
     Gründungsmitglieder (dabei seit leagueFounded). Punkte bewusst NICHT
     aufsummiert (2024/2025 haben pointsFor=null, siehe bestehende note in
     league-history.json - eine Teilsumme wäre irreführend). Callout
     "Immer nah dran" für das Team mit den meisten Playoff-Teilnahmen ohne
     Titel.
   - "Diese Saison im Rampenlicht": 8 live berechnete Kennzahlen der
     laufenden Saison - längste Sieges-/Niederlagenserie, grösster
     Blowout/knappster Sieg (aus scoreboard.json-Einzelspielen, präziser
     als die reinen Zähler in season-stats.json), meiste Überraschungssiege,
     "Bank-König" (meiste liegen gelassene Bankpunkte), bester Draft-Value-
     Pick und grösster Draft-Flop (Runde vs. tatsächliche Punkte/Punkteschnitt,
     via das neue board[].id mit season-stats.json's players verknüpft).
     Bewusst als "diese Saison"-Highlights gerahmt, nicht als "aller
     Zeiten" - 2024/2025 haben diese granularen Daten nicht, werden erst ab
     jetzt getrackt.
   - "Rivalitäten": Team-Paare, die sich diese Saison schon zweimal
     gegenüberstanden (Doppel-Duelle im Spielplan), mit beiden
     Spielergebnissen. Nur für die laufende Saison - alte Spielpläne sind
     nicht gespeichert, nur Endstände.

Verifiziert per Playwright mit gemockten Daten über alle drei Sektionen:
Ewige Tabelle sortiert korrekt (Titel zuerst, dann Sieg-Quote), Gründungs-
Badge korrekt nur bei 2024er-Teams, "Immer nah dran"-Callout wählt korrekt
das Team mit den meisten titel-losen Playoff-Teilnahmen. Alle 8 Saison-
Highlights zeigen plausible Werte aus den Mock-Daten. Rivalitäten erkennt
korrekt beide konstruierten Doppel-Duelle mit richtiger Spiel-für-Spiel-
Aufschlüsselung. Mobile-Screenshot (420px) zur visuellen Kontrolle geprüft.

## 2026-09-22 – `f1e48d2` Session-Log: Hall-of-Fame-Erweiterung nachgetragen

Backup-Eintrag für Commit bd43df9.

## 2026-09-22 – `d7e2b42` Hall of Fame: grosse Champion-Kachel ganz oben

Nutzer-Wunsch: "zu oberst in der hall of fame als eigene kachel schön
gross soll der aktuelle champion stehen".

Neue Hero-Kachel direkt unter dem Intro-Text, ausserhalb des sonst bis
zum Laden versteckten Content-Bereichs (erscheint also sofort). Zeigt
den Champion der zuletzt ABGESCHLOSSENEN Saison (höchstes Jahr in
league-history.json.seasons - die laufende Saison 2026 hat noch keinen
Meister) gross mit Pokal-Emoji, Jahr und Endbilanz. Zeigt nichts, falls
noch keine Saison abgeschlossen ist (defensiv für den Fall einer
komplett leeren Historie).

Verifiziert per Playwright: zeigt korrekt "Amtierender Meister · Saison
2025 – Zurich City Ravens – 11-4" bei gemockten Daten mit 2024+2025.
Mobile-Screenshot (420px) bestätigt die gewünschte Grösse/Prominenz.

## 2026-09-22 – `3a0e07b` Session-Log: Champion-Hero-Kachel nachgetragen

Backup-Eintrag für Commit d7e2b42.

## 2026-09-23 – `82b8274` Session-Log: Vorschau-Fix nachgetragen (neuer Tag)

Backup-Eintrag für Commit 637cd8e, inkl. der noch nicht umgesetzten
4 vorgeschlagenen Hall-of-Fame-Kategorien als offener Punkt.

## 2026-09-23 – `489ee33` Neue Startseite start.html als mobile Navigations-Hub

Landet man künftig zuerst auf start.html: Team wählen (Sync), Design
auswählen, dann 6 grosse Buttons zu Mein Team, Spielplan, Power
Rankings, Übersicht (index.html), Hall of Fame und Draft Board -
schnellerer Einstieg auf dem Handy statt dem langen Guide als
Startpunkt. Alle Seiten-Logos und die PWA (manifest.json start_url)
verlinken jetzt hierher; index.html bleibt inhaltlich unverändert und
wird zu einem der Navigationsziele.

## 2026-09-23 – `7b90481` Session-Log: Neue Startseite start.html nachgetragen

## 2026-09-23 – `9cbf565` Startseite: Redirect-Guard für Root-URL und PWA-Neustart

Sowohl die nackte GitHub-Pages-URL als auch ein installiertes PWA-Icon
landeten weiterhin auf index.html statt start.html - bei GitHub Pages
serviert eine Verzeichnis-URL immer die Datei namens index.html, und
ein bereits installiertes Icon behält den start_url-Wert von der
Installation. Statt index.html/start.html umzubenennen (würde die fest
verdrahteten index.html#anker-Links in data/team-content.json brechen,
die nie automatisiert angefasst werden dürfen), leitet index.html jetzt
per kleinem Inline-Script beim ersten Aufruf pro Session ohne Anker auf
start.html weiter. Anker-Links (#draft-tipps etc.) und bewusste
Navigation von start.html aus zu index.html bleiben unangetastet.

## 2026-09-23 – `38c724e` Session-Log: Root-URL/PWA-Redirect-Fix + Umbau-Plan nachgetragen

## 2026-09-23 – `3ad3e1d` Session-Log: Spielplan-Bracket-Feature nachgetragen

## 2026-09-23 – `6b9a12c` Spielplan: Playoffs als dritter Standings-Tab statt eigener Sektion

Nutzer-Feedback: Playoffs sollten wie "Nach Conference"/"Liga" ein
dritter Umschalt-Tab bei den Standings sein, im selben dunklen
Tabellen-Design, der die Standings beim Umschalten ausblendet - keine
separate Sektion mit eigenem Button/Kartendesign weiter unten.

Playoffs-Tab ersetzt jetzt Standings-Tabelle/Conference-Ansicht 1:1 an
derselben Stelle. Bracket-Zeilen im selben .standings-table-Look wie
die Team-Zeilen (dunkler Turf-Hintergrund, IBM-Plex-Mono-Label, Amber-
Score/Seed-Akzente) statt der vorherigen hellen Karten-Komponente.

## 2026-09-23 – `426d3da` Session-Log: Playoffs-Tab-Korrektur nachgetragen

## 2026-09-23 – `0468279` Session-Log: Playoff-Qualifikationsregel-Korrektur nachgetragen

## 2026-09-23 – `3390ef7` Session-Log: Bracket-Kartendesign nachgetragen

## 2026-09-23 – `15dba6e` Playoffs-Tab: Kartendesign mit zwei Runden nebeneinander, Finale hervorgehoben

Nutzer-Feedback (mit ESPN-Screenshot als Vorbild): Bracket-Anordnung als
zwei Runden-Spalten nebeneinander gefällt besser als die bisherigen
dünnen Einzeiler, und das Finale soll als "Fantasy Super Bowl" optisch
hervorstechen.

Jedes Match ist jetzt eine eigene Karte mit den zwei Team-Zeilen
übereinander (Seed-Badge, Name, Score sobald entschieden), Runde 1 und
Runde 2/Finale als eigene Spalten nebeneinander (Grid, bricht auf
schmalen Screens auf eine Spalte um). Noch unbekannte Runde-2-Gegner
zeigen eine gedimmte "TBD"-Zeile mit dem Platzhaltertext (z.B. "Sieger
Halbfinale A"). Die Finale-Karte bekommt einen dicken Amber-Rahmen,
Schlagschatten und ein "🏆 Fantasy Super Bowl"-Banner, um sich klar von
den übrigen Matches abzuheben. Weiterhin dieselbe dunkle Turf/Chalk/
Amber-Optik wie Standings und Spielplan-Zeilen, nur als Karten statt
Tabellenzeilen.

## 2026-09-23 – `52075bf` Playoffs-Tab: Projektions-Hinweistext entfernt

Nutzer-Feedback: der erklärende Absatz unter dem Bracket
("Seeds sind eine Projektion...") wird nicht gebraucht.

bracketNote-Element und die zugehörige Logik komplett entfernt.
Ladefehler zeigen sich jetzt direkt als Status-Zeile in der
Playoffs-Spalte statt in einer separaten Notiz.

## 2026-09-23 – `57badfa` Session-Log: Hinweistext-Entfernung nachgetragen

## 2026-09-23 – `33d813c` Playoffs-Tab: Spiel um Platz 3 zum Consolation Bracket, Finale steht allein

Nutzer-Feedback: "packe die Halbfinal-Verlierer zum Consolation
Bracket, so dass der Super Bowl alleine steht - sieht schöner aus und
wirkt wichtiger dann."

Das "Spiel um Platz 3" (Verlierer der Halbfinals) ist jetzt Teil der
Consolation-Bracket-Sektion statt der Finale-Spalte - die Finale-Karte
steht dort jetzt allein und bekommt dadurch mehr visuellen Raum/
Gewicht. Da die Platzierungsspiele-Spalte im Consolation Bracket jetzt
zwei unterschiedliche Pools mischt (Platz 3 aus dem Titel-Bracket,
Platz 5-10 aus dem Consolation Bracket selbst), haben alle vier Karten
dort einen kleinen Label-Tag ("Spiel um Platz 3", "Platz 5/6" etc.)
bekommen, damit die Zuordnung trotzdem eindeutig bleibt. Sektions-
Überschrift entsprechend zu "Consolation Bracket (Platz 3, 5–10)"
präzisiert.

## 2026-09-23 – `efd03c8` Session-Log: Spiel-um-Platz-3-Verschiebung nachgetragen

## 2026-09-23 – `27861a9` Playoffs-Tab: kürzere Bracket-Spalte vertikal zur längeren zentriert

Nutzer-Feedback: das Finale soll nicht oben an Halbfinale 1 kleben,
sondern schön mittig zwischen den beiden Halbfinal-Karten stehen; im
Consolation Bracket sollen die 3 Runde-1-Spiele mittig zu den 4
Platzierungsspielen rechts stehen, für ein gleichmässigeres Bild.

Jede Bracket-Spalte ist jetzt intern ein Flex-Container: Die Runden-
Beschriftung bleibt oben fix (beide Spalten-Labels bleiben auf
gleicher Höhe), darunter zentriert sich die Kartengruppe vertikal im
verbleibenden Platz. Da CSS-Grid-Zeilen standardmässig gleich hoch
gestreckt werden, übernimmt automatisch die kürzere Spalte die Höhe
der längeren und zentriert ihre Karten mittig darin - Finale mittig
zwischen den Halbfinals, die 3 Consolation-Runde-1-Spiele mittig zu
den 4 Platzierungsspielen.

## 2026-09-23 – `25a2c9d` Session-Log: Spalten-Zentrierung nachgetragen

## 2026-09-23 – `0c74382` Power Rankings: Verlauf-Texte entfernt, SOS-Text gekürzt, Draft Recap einklappbar

Auf Wunsch die beiden Erklär-Absätze über Power-Ranking-Verlauf und
Strength-of-Schedule-Verlauf entfernt (Tabellen sind selbsterklärend),
den SOS-Erklärtext gekürzt (Kernaussage bleibt: 15 Gegner, Conference-
Gegner zählt doppelt, Rang 1 = schwierigster Spielplan, live).

"📋 Draft Recap" pro Team ist jetzt ein <details>-Element (Muster wie
"Komplettes Draft Board" direkt darunter) statt statisch sichtbarem
Text - alle 10 starten eingeklappt, lassen sich einzeln unabhängig
voneinander öffnen, damit man gezielt nur das gewünschte Team liest
statt durch alle 10 Analysen scrollen zu müssen.

## 2026-09-23 – `f43f108` Session-Log: Power-Rankings-Aufräumarbeiten nachgetragen

## 2026-09-23 – `75fecba` Power Rankings: ESPN-Satz zum Draft Recap verschoben, Transaktionen & Team-Karten einklappbar

Drei Anpassungen auf Nutzer-Feedback:

1. Der Satz "Den kompletten offiziellen Draft Recap gibt's dazu direkt
   bei ESPN..." gehörte inhaltlich zum Draft-Recap-Bereich, stand aber
   oben im allgemeinen Seiten-Intro - jetzt direkt vor der Team-Karten-
   Liste platziert statt am Seitenanfang.

2. Transaktions-Wochen (.tx-week) starten jetzt alle eingeklappt (bisher
   war die neuste Woche automatisch offen) und sehen wie Touch-Buttons
   aus (Pill-Form, Kartenhintergrund, Rahmen) statt wie ein Text-Link
   mit "+"-Präfix - "Woche 1", "Woche 2" usw. als eigenständige,
   antippbare Buttons.

3. Die kompletten Team-Karten (bisher statische <section>, immer voll
   sichtbar) sind jetzt selbst <details>-Elemente: Rang-Badge, Name und
   Rang-Bewegung bleiben als Summary sichtbar, der Rest (Tagline, Stats,
   Positions-Tabelle, Saison-Ausblick, Draft Recap, Draft Board) ist
   eingeklappt und öffnet sich erst auf Klick - Pfeil-Indikator im
   selben Rotations-Muster wie die Wochen-Karten auf schedule.html.

## 2026-09-23 – `4491a3a` Session-Log: Power-Rankings-Einklapp-Iteration nachgetragen

## 2026-09-23 – `7616999` Temp: Debug-Workflow für ESPNs mTransactions2-Response-Shape

Nur zur Vorbereitung der Umstellung von Roster-Diffing auf ESPNs
echtes Transaktions-Log (siehe Session-Log) - dumpt die rohe Antwort
in die Action-Logs, schreibt/committet nichts. Wird nach der
Umstellung wieder entfernt.

## 2026-09-23 – `7f325e0` Temp: Debug-Skript um Recent-Activity-Feed und Wochen-Param erweitert

mTransactions2 zeigte fast nur Lineup-Rauschen (type ROSTER) und keine
Waiver-/Free-Agent-Einträge - testet zusätzlich kona_league_communication
(dieselbe Quelle wie ESPNs eigene "Recent Activity"-Seite) sowie einen
expliziten scoringPeriodId-Parameter.

## 2026-09-23 – `e2e7772` Temp: Debug-Skript auf scoringPeriodId=3 fokussiert (kumulative Historie)

## 2026-09-23 – `dcee9d3` Temp: Debug-Skript vergleicht scoringPeriodId 1/2/3, Detail für Woche 2

## 2026-09-23 – `0954ddc` Session-Log: Transaktions-Log-Umstellung nachgetragen

## 2026-09-23 – `bfbcd58` Temp: Debug-Workflow für Trade-Status und Wochen-Grenzen

## 2026-09-23 – `f099450` Temp: Debug-Skript sucht die fehlende TRADE_PROPOSAL über alle Wochen

## 2026-09-23 – `e645118` Temp: Debug-Skript prüft Recent-Activity-Feed und Woche-0 als letzte Quellen

## 2026-09-23 – `0104aca` Changelog: fehlende TRADE_PROPOSAL-Datenlücke und Fallback-Fix dokumentiert

Session-Log um die dritte Transaktions-Iteration ergänzt: Root Cause
(ESPN liefert die ursprüngliche Proposal für manche Trades nicht
zurück), der Fallback-Fix, der Live-Verifikationsbefund (betrifft
auch die Trades aus Woche 1 und 2), sowie die Antwort auf die Frage
nach Wochen-Start/-Ende.

## 2026-09-23 – `22f5d12` Temp: Debug-Workflow prüft falsch zugeordnete Trade-Partner (Woche 2/3)

Nutzer meldet: bei beiden Trades ist jeweils nur ein Team korrekt,
das andere fehlerhaft. Dumpt Team-Namen + alle TRADE*-Rohdatensätze
für die betroffenen relatedTransactionIds, um die korrekte
Team-Zuordnungslogik zu finden.

## 2026-09-23 – `5f3bede` Changelog: falsche Gegner-Teams bei Trade-Fallback dokumentiert und behoben

Session-Log um die vierte Transaktions-Iteration ergänzt: Nutzer
bestätigte, dass TRADE_UPHOLD.teamId in allen 3 Fällen das falsche
Gegner-Team lieferte. Root Cause, der Fix (TRADE_OVERRIDES statt
TRADE_UPHOLD.teamId) und die Live-Verifikation dokumentiert.

## 2026-09-23 – `90e2018` Power Rankings: Intro- und Hinweistext gekürzt, veralteten Transaktionstext korrigiert

Intro-Absatz und die Hinweisbox unter "Power Ranking" gekürzt, Kernaussagen
bleiben erhalten. Nebenbei bemerkt: der Transaktionen-Absatz behauptete noch
"neueste Woche automatisch aufgeklappt" - stimmte seit der letzten Änderung
(alle Wochen starten eingeklappt) nicht mehr, jetzt korrigiert.

## 2026-09-23 – `8df7a5d` Changelog: Power-Rankings-Textkürzungen dokumentiert

## 2026-09-23 – `68e9261` Power Rankings: "Nach dem Draft"-Präfix aus dem Status-Kicker entfernt

War statisch hinterlegt und stimmte längst nicht mehr (Liga ist bei
Woche 3) - "Stand <Datum>" allein reicht.

## 2026-09-23 – `3a99596` Changelog: "Nach dem Draft"-Präfix-Fix dokumentiert

## 2026-09-23 – `301088a` Mein Team: redundante Team-Auswahl auf der Seite entfernt

Team wird bereits header-weit über den Sync-Selector (id=syncTeamSelect,
auch auf start.html als "Wähle dein Team") gewählt und geräteübergreifend
gespeichert. Die zusätzliche "Team analysieren"-Auswahl direkt auf
my-team.html duplizierte das unnötig. Analyse wird jetzt direkt über den
Header-Selector gesteuert: Auswahl dort zeigt/wechselt sofort die Analyse,
ohne zusätzlichen Klick auf der Seite selbst.

## 2026-09-23 – `5bcceed` Changelog: redundante Team-Auswahl auf Mein Team entfernt

## 2026-09-24 – `12b6008` Mein Team: Saison-Rückblick & Playoff-Chancen nach oben, Playoff-Kachel

"Deine Saison bisher" und "Playoff-Chancen" stehen jetzt ganz oben, vor
"Diese Woche" und "Mein Roster". Playoff-Chancen bekommt zusätzlich eine
prominente Status-Kachel (Icon + Headline, farbiger Rand je nach Status:
grün=drin, amber=in Reichweite, rot=raus) statt nur einem Textabsatz -
die bestehende Tabelle mit allen 10 Teams bleibt darunter unverändert.

## 2026-09-24 – `071282a` Changelog: Mein Team – Reihenfolge & Playoff-Kachel dokumentiert

## 2026-09-24 – `ec4c251` Start: überflüssige Texte entfernt ("Start"-Kicker, zwei Erklär-Absätze)

Kicker "Start" über der Überschrift sowie die Intro-Zeile und die
"Design auswählen"-Beschreibung entfernt - beide Abschnitte sind
selbsterklärend (Team-Select bzw. Theme-Picker direkt darunter).

## 2026-09-24 – `29f0e57` Changelog: Start-Textkürzungen dokumentiert

## 2026-09-24 – `c9e5028` Mein Team: Hinweis-Box entfernt

Erklärte Näherung/ADP, Toggle und Injury-Badges - auf Nutzer-Wunsch
entfernt, unbenutzte .note-box-CSS mit aufgeräumt.

## 2026-09-24 – `30fc0c1` Changelog: Hinweis-Box auf Mein Team entfernt dokumentiert

## 2026-09-24 – `b365f7a` Mein Team: Bewertungs-Basis-Toggle zum Roster verschoben, mobile Ausrichtung korrigiert

Toggle (Projektion/Live-Punkteschnitt) samt Erklärtext steht jetzt direkt
bei "Mein Roster" statt oben im Intro - dort wo er inhaltlich hingehört.
Ausserdem die beiden Buttons in eine eigene Flex-Reihe (.mt-mode-tabs,
flex:1 je Button) gepackt statt im selben wrappenden Flex-Container wie
das Label - auf schmalen Screens standen sie vorher gegeneinander
versetzt, jetzt liegen Label und Buttons sauber in eigenen Zeilen und
die Buttons gleich breit nebeneinander.

## 2026-09-24 – `b06e3d9` Changelog: Bewertungs-Basis-Toggle verschoben & mobile Ausrichtung dokumentiert

## 2026-09-24 – `eb75d5d` Mein Team: Erklärtext unter Bewertungs-Basis-Buttons entfernt

Beide Varianten (Live-Punkteschnitt/Projektion) entfernt, unbenutzte
.mt-mode-copy-CSS mit aufgeräumt.

## 2026-09-24 – `b47742a` Changelog: Bewertungs-Basis-Erklärtext entfernt dokumentiert

## 2026-09-24 – `f93f0a4` Stand-Kicker auf allen 3 Seiten ans Seitenende verschoben

"Stand <Datum>"-Anzeige (statusKicker) auf my-team.html, power-rankings.html
und hall-of-fame.html stand bisher ganz oben vor der Überschrift - jetzt am
Ende der Seite nach dem letzten Inhalt, mit entsprechendem Abstand nach
oben statt nach unten. Bleibt jeweils ausserhalb des versteckbaren
Content-Wrappers, damit Lade-/Fehlerzustände weiterhin sichtbar sind.

## 2026-09-24 – `54579e8` Changelog: Stand-Kicker ans Seitenende verschoben dokumentiert

## 2026-09-24 – `9da0fc1` Mein Team: Trade-Ideen einklappbar, WIP-Hinweis ergänzt

Abschnitt startet jetzt eingeklappt (<details>, rotierender Pfeil wie
.team-card auf power-rankings.html) und zeigt beim Öffnen einen Hinweis,
dass die Vorschläge noch nicht wie gewünscht funktionieren.

## 2026-09-24 – `9a07813` Changelog: Trade-Ideen einklappbar + WIP-Hinweis dokumentiert

## 2026-09-24 – `469eaaf` Mein Team: Trade-Ideen-Umschalter als Button gestaltet

Statt nur Überschrift + kleinem Pfeil jetzt ein Karten-Button
(Hintergrund/Rahmen wie die restlichen Kacheln der Seite, amber Rahmen
bei Hover/offen) - deutlich als klick-/tapbares Element erkennbar.

## 2026-09-24 – `0b22861` Changelog: Trade-Ideen-Button-Look dokumentiert

## 2026-09-24 – `ce8f3db` Mein Team: Free-Agent-Empfehlungen pro Position als Button aufklappbar

Jede Positions-Gruppe (bisher statische Überschrift) ist jetzt ein
eigener <details>-Block mit Pill-Button als Summary (inkl. Anzahl
Vorschläge, z.B. "RB (3)") - gleiches Muster wie die Wochen-Buttons
bei den Transaktionen auf power-rankings.html. Jede Position lässt
sich unabhängig öffnen/schliessen, startet eingeklappt.

## 2026-09-24 – `ba65737` Changelog: Free-Agent-Empfehlungen pro Position aufklappbar dokumentiert

## 2026-09-24 – `30f6d58` Mein Team: sanftere Animationen (Auf-/Zuklappen, Inhalts-Wechsel, Seitenaufbau)

Testweise nur auf dieser Seite, bevor wir es ggf. auf die restliche
Seite ausrollen:
- <details>-Elemente (Trade-Ideen, Free-Agent-Gruppen) klappen jetzt
  über die Höhe sanft auf/zu (Web Animations API) statt hart zu
  springen - Technik nach web.dev "expand and collapse component".
- Team-/Modus-Wechsel faded den Inhalt kurz statt hart auszutauschen.
- Dezenter Fade-in beim Laden der Seite.
- Bewertungs-Basis-Buttons und die neuen Aufklapp-Buttons bekommen
  weiche Farbübergänge statt hartem Wechsel bei Hover/Aktivierung.
- Respektiert prefers-reduced-motion (Animationen werden dann
  übersprungen, normales <details>-Verhalten bleibt erhalten).

## 2026-09-24 – `870b7ca` Changelog: Animations-Testlauf auf Mein Team dokumentiert

## 2026-09-24 – `4772606` Mein Team: "Bessere Live-Form auf der Bank"-Digest-Hinweis entfernt

Nicht mehr benötigt. Die proj-/live-Divergenzberechnung war nur für
diesen einen Digest-Eintrag da und wird mit entfernt - schwächste
Position + Free-Agent-Hinweis im "Diese Woche"-Digest bleiben
unverändert.

## 2026-09-24 – `3d13bd4` Changelog: Live-Form-Digest-Hinweis entfernt dokumentiert

## 2026-09-24 – `97bceba` Mein Team: Roster-Copy im Live-Modus gekürzt

## 2026-09-24 – `1627f4b` Changelog: Roster-Copy-Kürzung dokumentiert

## 2026-09-24 – `42094a6` Animationen seitenweit ausgerollt (1/2): Grundlage + Power Rankings

Nutzer-Feedback zum Testlauf auf my-team.html war positiv ("die
animationen finde ich gut setze sie überall um"). Gemeinsame Basis
extrahiert statt pro Seite zu duplizieren:
- initAnimatableDetails() von my-team.html nach shared.js verschoben
  (generische Klasse "js-animatable" + ".details-content"-Kind statt
  "mt-"-Präfix), my-team.html ruft jetzt shared.initAnimatableDetails()
  auf statt eine eigene Kopie zu pflegen.
- Basis-CSS (overflow:hidden für js-animatable, Seitenaufbau-Fade-in,
  wiederverwendbare .fade-in-Utility für Tab-/Filter-Wechsel) nach
  theme.css verschoben, gilt automatisch für alle Seiten.
- Cache-Busting-Version (?v=) für theme.css/shared.js in allen 7 Seiten
  hochgezählt, wie im Hinweis-Kommentar in shared.js vorgesehen.

Power Rankings als erste weitere Seite ausgerollt: team-card, trade-
update, recap-details, board-details und tx-week klappen jetzt sanft
auf/zu (verschachtelt getestet: Draft Recap innerhalb einer offenen
Team-Karte). "Liga"/"Nach Conference"-Tab-Wechsel faded jetzt sanft
statt hart umzuspringen. Weiche Hover-Übergänge für rank-tab und
tx-week-Button ergänzt.

## 2026-09-24 – `f446ac3` Animationen seitenweit ausgerollt (2/2): Spielplan

game-recap, week-recap, week-preview und vergangene Wochen (sched-week
sched-week-collapsed) klappen jetzt sanft auf/zu. Team-/Double-/Conf-
Filter faded die Wochenliste kurz statt hart umzuspringen (harte
is-filtered-out/is-week-hidden-Umschaltung bleibt für Performance -
volles Höhen-Collapse für potenziell viele gleichzeitig gefilterte
Zeilen wäre unruhiger, nicht smoother, gewesen). Standings-Tabs (Liga/
Nach Conference/Playoffs) faden beim Wechsel jetzt ebenfalls sanft,
plus weicher Hover-Übergang für die Tab-Buttons.

## 2026-09-24 – `1c45f0b` Animationen auf Hall of Fame, Startseite/Glossar und Draft Board ergänzt

Hall of Fame: Playoff-Ergebnisse (hof-playoff-details) klappen jetzt
sanft auf/zu.

index.html/start.html: Glossar-Begriffe (term-card) und Tipp-Karten
hatten bereits eine eigene, gleichwertige Höhen-Animation von früher -
unangetastet gelassen. Ergänzt: der Draft-Pick-Tracker-Tab-Wechsel
(QB/RB/WR/...) fadet den Spieler-Pool jetzt sanft ein statt hart
umzuspringen, plus weicher Hover-Übergang für die Tabs.

Draft Board: derselbe Tab-Wechsel-Fade wie bei den Draft-Picks auf der
Startseite, dazu weiche Hover-Übergänge für Positions-Tabs, Sortier-
Buttons und Status-Filter-Buttons. Der Live-Suchfilter (applyFilter,
feuert bei jedem Tastendruck) bekommt bewusst KEINE Fade-Animation -
das würde bei schnellem Tippen eher unruhig als smooth wirken.

## 2026-09-24 – `5e86c7b` Changelog: seitenweiten Animations-Rollout dokumentiert

## 2026-09-24 – `b519d0f` Sanfter Crossfade zwischen Seiten via Cross-Document View Transitions

Nutzer bestätigte den bisherigen Fade-in beim Ankommen als gut, wollte
aber auch für den eigentlichen Seitenwechsel selbst etwas Sanfteres.
Cross-Document View Transitions (@view-transition{navigation:auto} +
kurze Animationsdauer auf ::view-transition-old/new(root)) in
theme.css ergänzt - muss auf beiden beteiligten Seiten vorhanden sein,
deshalb dort statt pro Seite. Unterstützende Browser blenden alte und
neue Seite jetzt weich ineinander statt hart umzuspringen; alle
anderen ignorieren die Regel und navigieren wie bisher (progressive
enhancement). Respektiert prefers-reduced-motion.

Verifiziert per Playwright über den echten pagereveal-Event
(e.viewTransition vorhanden bei normaler Navigation, korrekt fehlend
bei reduced-motion-Emulation). Cache-Busting-Version für theme.css
entsprechend erhöht.

## 2026-09-24 – `3e8c80a` Changelog: View-Transitions-Crossfade dokumentiert

## 2026-09-25 – `096fb18` Changelog: Live-Snapshot-Frequenz-Erhöhung dokumentiert

## 2026-09-25 – `889aa25` Neuer Recap-Fakt: Wire-to-Wire (Vorsprung, der von Beginn nie eingeholt wurde)

Auf Nutzer-Wunsch aus der Live-Snapshot-Frequenz-Erhöhung: die "nie
eingeholter Vorsprung"-Story existierte bisher nur als saisonlanger
Zähler (ledWireToWire in season-personality.json), nicht als eigener
Satz im Wochen-Recap. Neue findWireToWireFact() in sync-espn.mjs
(Gegenstück zu findComebackFact() - hier kippt die Führung einfach
nie) plus Anbindung in generate-recaps.mjs (Fakt-Text, Headline-Pool,
Badge-Kategorie). Braucht mindestens 2 echte Zwischenstände plus
Endstand, sonst wäre "nie zurückgelegen" nur Zufall dünner Daten.
Blowouts (≥50 Punkte, gleiches Kriterium wie der Blowout-Badge)
bewusst ausgeschlossen, damit nicht jeder Kantersieg zusätzlich als
Wire-to-Wire markiert wird - soll ein noch spannend aussehendes
Spiel markieren, das nie wirklich kippte.

## 2026-09-25 – `b4d0a44` 5 weitere Recap-Fakten aus den Live-Zwischenständen ableitbar gemacht

Auf Nutzer-Wunsch ("ja finde ich alles gut") die 5 zuvor vorgeschlagenen
Ideen umgesetzt:

- Grösster Einzelsprung (findBiggestSwingFact): welches Zeitfenster
  zwischen zwei echten Zwischenständen den Punkteabstand am stärksten
  verschoben hat - erst mit den seit letzter Änderung alle 30 Minuten
  laufenden Snapshots aussagekräftig messbar. Nur Sprünge mit ≤90 Min.
  Abstand zwischen den Messungen zählen, damit eine Lücke durch einen
  verpassten Snapshot-Lauf nicht als falscher "plötzlicher" Sprung
  durchgeht.
- Buzzer-Beater-Führungswechsel (findBuzzerBeaterFact): die Führung
  kippte erst beim allerletzten erfassten Übergang.
- Achterbahn-Niederlage: statt eines separaten, fast identisch
  klingenden Fakts wird die bestehende findLeadChangesFact()-Ausgabe
  bei ≥3 Wechseln direkt schärfer formuliert (welches Team trotz des
  Hin und Her am Ende verlor) - vermeidet zwei fast gleiche Fakten
  im selben Spiel.
- Wochen-weiter Fakt "bis zum letzten Spiel offen" (countGamesOpen-
  BeforeMonday): wie viele Matchups der Woche beim MNF-Kickoff noch
  knapp waren - fliesst als Liga-weiter Satz in den Wochenüberblick-
  Prompt ein, nicht pro Spiel.
- Persönlicher Bestwert: ist der Comeback dieses Spiels die grösste
  Aufholjagd der eigenen Saison? Neues maxComebackDeficit-Feld in
  season-personality.json (Rekordwert, kein Zähler - wird in
  archiveLiveSnapshotWeek() nur bei neuem Bestwert überschrieben),
  ergänzt bei Erfolg direkt den bestehenden comeback-Fakt statt einen
  eigenen zu erzeugen (gleicher Grund: Redundanz vermeiden).

Alle neuen Funktionen offline mit synthetischen Zwischenständen
getestet (9 Testfälle, alle korrekt), inkl. der bump()-Rekordlogik
(steigt nur, sinkt nie, auch über mehrere Wochen mit dazwischen
kleineren/keinen Comebacks hinweg).

## 2026-09-25 – `819073d` Changelog: Wire-to-Wire + 5 weitere Recap-Fakten dokumentiert

## 2026-09-25 – `4bdd6da` Temp: Debug-Workflow dumpt ESPNs rohe Team-Namensfelder

Nutzer vermutet, dass manche Teams (z.B. Saints of Anarchy bei einem
Drop) fälschlich mit einem Abbrev-artigen Platzhalter statt dem
richtigen Namen erscheinen. Prüft name/location/nickname/abbrev für
alle 10 Teams, um die Ursache zu finden.

## 2026-09-25 – `30beb16` Aufräumen: temporäres Debug-Tooling für Team-Namensfelder entfernt

## 2026-09-25 – `6bc07db` Changelog: TM1-Vermutung geprüft, Fehlalarm dokumentiert

## 2026-09-25 – `078eaf5` Temp: Debug-Workflow prüft "Unbekannter Spieler #<id>"-Fälle

Nutzer fragt, weshalb manche Transaktionen (z.B. playerId -16030,
-16029) als "Unbekannter Spieler" statt mit echtem Namen erscheinen.
Prüft, ob diese IDs überhaupt über ESPNs leaguedefaults-Endpunkt
auflösbar sind, und in welchen rohen Transaktions-Items sie auftauchen.

## 2026-09-25 – `8ac42e8` Changelog: "Unbekannter Spieler"-Fix dokumentiert (Root Cause + Live-Verifikation)

## 2026-09-25 – `f20d799` Changelog: Neuer leichter Transaktions-Sync dokumentiert

## 2026-09-25 – `d6306c8` Startseite: Überschrift "Willkommen zurück" zu "Willkommen im Fantasy Playbook"

## 2026-09-25 – `c71ab48` Changelog: Startseiten-Überschrift geändert

## 2026-09-25 – `01e47f6` Startseite: Überschrift auf "Willkommen" gekürzt, dafür grösser

## 2026-09-25 – `dc06c96` Changelog: Startseiten-Überschrift gekürzt und vergrössert

## 2026-09-25 – `2280963` Hall of Fame: interne Arbeits-Notizen und redundante Copy entfernt

Entfernt (auf Nutzer-Wunsch, nicht benötigt):
- Die zwei langen "note"-Felder in league-history.json (Saison 2024/2025)
  waren interne Rechercheh-Vermerke (z.B. Begründung für rank-Sortierung,
  Unsicherheit zu "Lord of the Rings"), wurden aber über hall-of-fame.html
  als sichtbarer .hof-note-Text auf der Seite angezeigt.
- Zwei Absatz-Untertitel ("Meister, Rekorde..." unter der H1, "Die besten
  Leistungen..." über Allzeit-Rekorde) gestrichen.
- "Ewige Tabelle"-Copy gekürzt: "(dabei seit 2024). Punkte fehlen für
  2024/2025, da ESPNs Hall of Fame diese nicht pro Team auflistet - bewusst
  nicht geraten." entfernt, Rest ("Karriere-Bilanz... Gründungsmitglied.")
  bleibt.

Per Playwright verifiziert: alle vier Texte nicht mehr im gerenderten
Body-Text, keine Konsolen-/Seiten-Fehler, kein Layout-Bruch in Allzeit-
Rekorde, Ewige Tabelle oder den Saison-Karten (2024/2025).

## 2026-09-25 – `d1ec1dd` Changelog: Hall-of-Fame-Textaufräumung dokumentiert

## 2026-09-25 – `5a0953d` Hall of Fame: Jahreszahl in Saison-Kacheln war unsichtbar (Farbbug)

Root Cause: <span class="hof-season-year display"> erbte über die globale
".display"-Regel (h1,h2,h3,.display{color:var(--turf);...}) dieselbe
dunkelgrüne Farbe wie der Kartenhintergrund selbst (.hof-season-card{
background:var(--turf);...}) - Jahreszahl stand im DOM, war aber
unsichtbar (turf-auf-turf). Fix: .hof-season-year bekommt jetzt explizit
color:var(--chalk), sichtbar wie der restliche Kartentext.

Zusätzlich: "läuft"-Badge neben der Jahreszahl der laufenden Saison
entfernt (Nutzer-Wunsch) - 2026 steht jetzt genauso da wie 2025/2024.
Der "Zwischenstand – noch kein Meister, Saison läuft."-Hinweis darunter
bleibt unverändert, macht den Live-Status weiterhin klar. Verwaiste
.hof-live-badge-CSS-Regel entfernt.

Per Playwright verifiziert: Jahreszahl (2026/2025/2024) jetzt mit Farbe
rgb(243,239,228) sichtbar in allen drei Karten, kein "läuft" mehr neben
2026, keine Konsolenfehler.

## 2026-09-25 – `94118fd` Changelog: Jahreszahl-Farbbug + läuft-Badge-Entfernung dokumentiert

## 2026-09-25 – `b928056` Power Rankings: interne Methodik-/Datenquellen-Texte entfernt

Auf Nutzer-Wunsch entfernt:
- Zweiter Teil des Intro-Satzes (Aufstellungs-/Berechnungs-Details) - erster
  Satz ("Analyse aller 10 Teams...") bleibt.
- Kompletter "Hinweis"-Kasten (Näherung/Value-Reach/Saisonausblick-Disclaimer).
- Bei Strength of Schedule: "(Conference-Gegner zählt doppelt)" und
  "- aktualisiert sich automatisch mit den Power Rankings" gestrichen, Rest
  bleibt.
- Abschliessender "Datenquelle: ESPN Fantasy API..."-Absatz am Seitenende.

Zugehörige, jetzt ungenutzte CSS-Regeln (.note-box, .note-text und deren
Link-Styles) ebenfalls entfernt.

Per Playwright verifiziert: keiner der vier Texte mehr im Body-Text, keine
Konsolen-/Seitenfehler, Layout in Transaktionen/Power-Ranking/Strength-of-
Schedule/Seitenende sauber ohne Lücken.

## 2026-09-25 – `ac721da` Changelog: Power-Rankings-Textaufräumung dokumentiert

## 2026-09-25 – `d020bb5` Power Rankings: Team-Karten unter einem gemeinsamen "Draft Recap"-Toggle

Nutzer-Wunsch: die 10 aufklappbaren Team-Karten am Seitenende sollen nicht
mehr alle offen im Fluss stehen, sondern erst hinter einem einzigen
Klapp-Element versteckt sein - aufklappen, dann gezielt die gewünschten
Teams einzeln öffnen.

#teamCards + der zugehörige ESPN-Draft-Recap-Link stecken jetzt in einem
neuen <details class="team-cards-wrap js-animatable"><summary>Draft
Recap</summary>...</details>, standardmässig zugeklappt. Styling folgt der
bestehenden +/- -Summary-Konvention (wie .tx-week/.recap-details/
.board-details), aber in der Anton-Grossschrift-Optik der h2.section-head-
Überschriften, da dieser Abschnitt zuvor gar keine eigene Überschrift
hatte. Dafür die CSS-Regel von h2.section-head auf .section-head
verallgemeinert (Tag-Einschränkung entfernt), damit die neue <summary>
dieselbe Optik übernehmen kann, ohne Styles zu duplizieren.

Bestehende JS-Logik unverändert - teamCardsEl.innerHTML wird weiterhin per
getElementById('teamCards') befüllt, initAnimatableDetails() lief schon
vorher einmal nach dem Rendern über das ganze Dokument und greift das neue
Wrapper-Details automatisch mit ab.

Per Playwright verifiziert: Wrapper standardmässig zu, Klick öffnet alle
10 Team-Summaries (noch einzeln zugeklappt), Klick auf eine einzelne
Team-Summary öffnet nur diese - keine Konsolenfehler.

## 2026-09-25 – `6b2d292` Changelog: Draft-Recap-Sammel-Toggle dokumentiert

## 2026-09-25 – `c9e0ab1` Power Rankings: "Draft Recap"-Toggle als klar erkennbaren Button gestylt

Nutzer-Feedback: der neue "Draft Recap"-Sammel-Toggle sah als reine grosse
Überschrift nicht wie ein klickbares Element aus, und die Klapp-Animation
war dadurch kaum wahrnehmbar.

Root Cause geprüft (Playwright): die Höhen-Animation lief technisch
korrekt (computed height interpoliert sauber über ~200ms von 237px auf
1435px, per Sampling bestätigt) - das eigentliche Problem war rein
optisch: die <summary> hatte keinerlei Button-Chrome (kein Hintergrund,
kein Rahmen, keine Polsterung), nur grossen Anton-Überschriften-Text mit
"+"-Präfix. Ohne sichtbare Box wirkte der wachsende Inhaltsbereich wie ein
normaler Seiten-Reflow statt wie eine gezielte Animation.

Fix: .team-cards-wrap > summary bekommt jetzt dieselbe Pill-Optik wie
.tx-week summary (Hintergrund var(--card), Rahmen var(--card-border),
abgerundete Ecken, Polsterung, Hover-/Open-Zustand mit
border-color:var(--amber) + transition) - liest sich jetzt eindeutig als
Button, bei kleinerer Schriftgrösse (19px statt 22px) passend zur
kompakteren Box.

Per Playwright verifiziert: Hover-Rahmenfarbe wechselt zu Amber, Klick
öffnet/schliesst mit sichtbarem Animation-Verlauf, keine Konsolenfehler.

## 2026-09-25 – `1473430` Changelog: Draft-Recap-Toggle-Button-Styling dokumentiert

## 2026-09-25 – `3f8c494` Tool-Nav: "Startseite"-Link ergänzt, fehlender Draft-Board-Link bei Hall of Fame nachgetragen

Nutzer-Feedback: das Menü oben rechts (mobiles Hamburger-Menü bzw. Tool-Nav)
führt auf allen 5 Tool-Seiten immer nur zurück zur "Übersicht" (index.html),
nirgends direkt zur eigentlichen Startseite (start.html) - obwohl die
kürzlich eingeführte start.html jetzt die echte Landingpage ist. Der
Logo-Klick oben links ging zwar schon länger zu start.html, aber im
eigentlichen Navigations-Menü selbst fehlte ein entsprechender Eintrag.

Auf my-team.html, draft-board.html, schedule.html, hall-of-fame.html und
power-rankings.html jeweils "<a href="start.html">Startseite</a>" als
ersten Eintrag im .tool-nav ergänzt, vor "← Übersicht".

Nebenbei aufgefallen und mitkorrigiert: hall-of-fame.html verlinkte als
einzige der 5 Seiten nicht auf "Draft Board" (alle anderen 4 Seiten
verlinken konsistent auf die jeweils anderen 4 Tool-Seiten) - ergänzt.

Per Playwright verifiziert: alle 5 Seiten zeigen "Startseite" jetzt als
ersten Menüpunkt mit href="start.html", Klick navigiert tatsächlich dorthin;
hall-of-fame.html verlinkt jetzt auf alle 4 anderen Tool-Seiten.

## 2026-09-25 – `43d97d1` Changelog: Startseite-Link im Tool-Nav dokumentiert

## 2026-09-25 – `0996c74` Tool-Nav: "←"-Pfeil bei Übersicht entfernt, jetzt wo Startseite eigener Link ist

Nutzer: "demnach braucht es den pfeil beim übersicht button nicht mehr" -
der Pfeil implizierte "zurück zum Ausgangspunkt", was jetzt "Startseite"
als eigener erster Menüpunkt übernimmt. "Übersicht" steht gleichrangig
neben den anderen Zielen.

## 2026-09-25 – `6d8bbfe` Changelog: Pfeil-Entfernung bei Übersicht-Link dokumentiert

## 2026-09-29 – `3eea343` Watchdog: Tages-Check von 1x/Dienstag auf stündlich umgestellt

Nutzer-Wunsch: nachdem heute (29.9.) erneut sowohl der 05:07- als auch der
07:07-UTC-Trigger von espn-sync.yml ausgefallen ist (GitHub überspringt
Scheduled-Runs offenbar wiederholt, nicht nur einmalig am 22.9.
beobachtet), sollte der Fallback-Check schneller reagieren als erst um
14:23 UTC am Nachmittag.

cron von '23 14 * * 2' (1x) auf '23 5-14 * * 2' (stündlich, 10x über den
Tag verteilt) geändert. Job dailycheck -> hourly-check umbenannt, Kommentare
entsprechend aktualisiert. Bleibt trotzdem günstig: prüft nur per GitHub-
API, ob heute schon ein erfolgreicher espn-sync-Lauf existiert - sobald
einer da ist, ist jeder weitere stündliche Check ein reines No-Op ohne
ESPN-/Claude-Aufruf. Verkürzt die maximale Verzögerung bei einem
komplett übersprungenen Scheduled-Tag von bisher bis zu ~9h auf
realistisch ~1h.

## 2026-09-29 – `e37a94d` Changelog: Watchdog-Stunden-Check dokumentiert

## 2026-09-29 – `bf49829` Changelog: Power-Rankings-Umstellung auf Sieg/Niederlage-Bilanz dokumentiert

## 2026-09-29 – `d1ccc6f` Fix: Sync-Bots konnten bei Push-Konflikten fremde Dateien zurückrollen

Entdeckt beim Nachtragen einer Session-Log-Doku: der Eintrag verschwand
nach dem Commit wieder. Root Cause per git log/git show gefunden und in
einem isolierten Test-Repo reproduziert/bestätigt.

Alle drei datengenerierenden Workflows (espn-sync.yml, espn-live-
snapshot.yml, sync-transactions.yml) nutzen bei einem Push-Konflikt
denselben Retry-Mechanismus: git fetch + git reset --soft origin/main +
gezieltes git add <eigene Datei> + neu committen. "--soft" verschiebt nur
den Branch-Zeiger, lässt Index und Working Tree aber unangetastet.
Landete zwischen Checkout und Retry ein fremder Commit, der eine ANDERE
Datei änderte (z.B. docs/CHANGELOG.md durch den Changelog-Bot, oder ein
Session-Log durch mich), blieb die Vor-Checkout-Version dieser Datei im
Index - der Retry-Commit rollte sie dadurch still zurück, sobald der Push
durchging.

Fix: "--soft" zu "--mixed" geändert. "--mixed" synct den Index für ALLE
Pfade auf den frischen origin/main-Stand, lässt aber den Working Tree
(und damit die frisch generierten Daten) unberührt - das gezielte
git add überschreibt danach nur noch den eigenen Pfad, alles andere
committet korrekt.

Per Testfall in einem isolierten Repo eindeutig reproduziert (mit --soft
ging eine echte Zwischenzeit-Änderung verloren) und die Fix-Variante
verifiziert (mit --mixed bleiben beide Änderungen korrekt erhalten).

Schaden: die konkret entdeckte verlorene Session-Log-Doku wurde von Hand
nachgetragen. docs/CHANGELOG.md hat vermutlich ähnliche Lücken aus
früheren Vorkommnissen - bewusst nicht rückwirkend rekonstruiert, da rein
mechanisch aus git log generiert (die vollständige Historie steht dort
unverändert). Betrifft nur Commits vor diesem Fix.

## 2026-09-29 – `dde8c57` Recaps: Liga-Name korrigiert (Swiss League statt Fantasy Playbook) + falscher Favoriten-Claim behoben

Nutzer meldete zwei Probleme:
1. Recaps bezeichnen die Liga als "Fantasy Playbook" - das ist aber der
   Name der Seite selbst, die ESPN-Liga heisst "Swiss League".
2. Der Recap zu Saints of Anarchy vs. Queen of Chaos (Woche 3) behauptete,
   Queen of Chaos sei "schon vor dem Anpfiff der Saison der haushohe
   Favorit" gewesen - stimmt nicht (Queen of Chaos stand vor der Saison
   auf Power-Ranking-Platz 6, Saints auf Platz 2).

Root Cause #1: Alle drei System-Prompts in generate-recaps.mjs (Einzel-
Recap, Wochenüberblick, Wochen-Vorschau) nannten die Liga fälschlich
"Fantasy Playbook" - auf "Swiss League" korrigiert.

Root Cause #2: Der "Chalk"-Fakt (Favorit gewinnt mit der erwarteten Marge)
bezieht sich auf die aktuelle Kaderstärke-Projektion DIESER Woche
(homeProj/awayProj, wöchentlich neu berechnet), nicht auf einen fixen
Vor-Saison-Wert. Der bisherige Fakt-Text ("vorab erwarteten Marge") liess
offen, WANN "vorab" war - Claude hat daraus eigenmächtig "vor dem Anpfiff
der Saison" gemacht, obwohl das nirgends so gegeben war. Fakt-Text
präzisiert (explizit "für DIESE Woche", "keine Aussage über die Zeit vor
der Saison") und System-Prompt um eine allgemeine Regel gegen erfundene
Zeitangaben ergänzt (analog zur bereits bestehenden "keine unbelegte
Alleinstellung"-Regel in der Wochen-Vorschau).

data/game-recaps.json: Eintrag "3-1-10" (das betroffene Spiel) gelöscht,
data/week-recaps.json: Woche-3-Eintrag gelöscht (referenzierte ebenfalls
"Fantasy Playbook Liga") - beide werden beim nächsten Sync-Lauf unter dem
korrigierten Prompt neu generiert.

## 2026-09-29 – `cbe7569` Recaps: Chalk-Fakt verschärft, erster Fix reichte nicht

Erste Iteration (letzter Commit) hat den Liga-Namen korrekt gefixt, aber
den falschen "schon vor der Saison Favorit"-Claim NICHT verhindert -
live regeneriert und geprüft: der neue Recap-Text sagte praktisch
wortgleich wieder "Queen of Chaos, schon vor der Saison als das stärkere
Ensemble gehandelt". Die allgemeine System-Prompt-Regel gegen erfundene
Zeitangaben reichte gegen die gegenläufige "sei extrem dramatisch/
übertreibe"-Anweisung offenbar nicht aus.

Zweite Iteration: der Chalk-Fakt-Text selbst verzichtet jetzt komplett
auf das Wort "Favorit" (genau das Wort, das die "seit wann Favorit"-
Fantasie triggert) und weist explizit an, es nicht zu verwenden. Statt
"Favorit gewinnt wie erwartet" jetzt reine Zahlen-Beobachtung: "die Marge
liegt nah an der rechnerischen Erwartung DIESER Woche - kein Beleg für
Vor-Saison-/Draft-Status". Mirrort damit den früher schon erfolgreichen
Ansatz bei der "einziges ungeschlagenes Team"-Vorschau-Korrektur: die
Einschränkung direkt in den Fakt selbst schreiben statt nur allgemein im
System-Prompt zu hoffen, dass sie befolgt wird.

data/game-recaps.json: Eintrag "3-1-10" nochmal gelöscht (die erste,
noch fehlerhafte Regeneration überschrieben) - wird beim nächsten
Sync-Lauf unter dem verschärften Fakt-Text neu generiert.

## 2026-09-29 – `09afcdb` Changelog: Liga-Name + falsche Vor-Saison-Favoriten-Claims dokumentiert

## 2026-09-29 – `33c61ad` Recaps: falscher "Allzeit-Rekord"-Claim behoben + zwei weitere "vor der Saison"-Bugs gefunden

Nutzer meldete: "die jetzige info im wochen recap ist aber auch nicht
korrekt 202.5 hat nicht den allzeit rekord gebrochen, der liegt seit
dieser saison bei 212.5, im text heisst es 199 was nur den rekord von
letzter saison einbezieht, dieser wurde in dieser saison aber bereits
von TM06 gebrochen."

Root Cause: findAllTimeRecordFact() verglich nur gegen den in
league-history.json handverlesenen Hall-of-Fame-Rekord (199.0, letzte
Saison) - dieser wird laut eigenem Kommentar dort nur EINMALIG von Hand
am Saisonende nachgetragen, nie während der laufenden Saison. Ein neuer
Bestwert INNERHALB dieser Saison (TM06 mit 212.5 in Woche 2, per
scoreboard.json bestätigt) tauchte im Vergleich also nie auf - Buhaaners
202.5 in Woche 3 wurde fälschlich als "neuer Allzeit-Rekord" gefeiert,
obwohl es nicht mal der beste Wert dieser Saison war.

Fix: findAllTimeRecordFact() scannt jetzt zusätzlich alle bereits
gespielten Wochen VOR dem aktuellen Spiel aus dem frischen scoreboard
(Team-Rekord) bzw. aus season-stats.json.records.topWeeklyPerformances
(Spieler-Rekord, "Mount Rushmore") und nimmt den höheren der beiden Werte
(alter Hall-of-Fame-Rekord vs. bereits diese Saison erzielter Bestwert)
als tatsächlichen aktuellen Rekord. Die Spieler-Variante hatte strukturell
dieselbe Lücke, ist bisher nur zufällig nicht falsch ausgeschlagen - aus
Konsistenzgründen gleich mitgefixt.

Beim Durchsuchen der Recaps nach demselben Grundmuster zwei weitere,
unabhängige Bugs gefunden und behoben:
- generate-recaps.mjs buildPrompt() (Haupt-Prompt-Builder für JEDEN
  Einzel-Recap, nicht nur bei einem "Chalk"-Fakt): behauptete
  unbedingt "${favorite} galt vor der Saison als das stärker aufgestellte
  Team" bei jedem Aussenseiter-Sieg bzw. bestätigten Favoriten - basierend
  auf der AKTUELLEN Wochenprojektion, nicht auf echten Vor-Saison-Daten.
  Das ist vermutlich die eigentliche Hauptquelle des ursprünglich
  gemeldeten "Queen of Chaos"-Bugs, nicht nur der Chalk-Fakt. Umformuliert
  auf "diese Woche laut Kaderstärke-Projektion".
- buildWeekPrompt() (Wochenüberblick): identisches Muster bei
  Aussenseiter-Siegen, ebenfalls korrigiert.

data/week-recaps.json: Woche-3-Eintrag gelöscht (enthielt die falsche
199.0-Behauptung), wird beim nächsten Sync-Lauf unter dem korrigierten
Code neu generiert.

## 2026-09-29 – `ba5d5ea` Changelog: Allzeit-Rekord-Fix + zwei weitere "vor der Saison"-Bugs dokumentiert

## 2026-10-06 – `232d04c` Fix: Wochenüberblick behauptete fälschlich, alle Spiele seien vor MNF noch eng gewesen

Zwei Bugs in countGamesOpenBeforeMonday(): Snapshot-Auswahl liess auch Dienstag-
Snapshots durch (Datums-Filter-Bug, in selectPreMondaySnapshot() korrigiert und mit
findMondayNightRescueFact() geteilt) und snapshot-live-scores.mjs lieferte während
laufender Wochen durchgehend 0:0-Platzhalter statt echter Punktestände (totalPoints
im mScoreboard-View ohne scoringPeriodId wird erst nach Wochenabschluss befüllt).
Live-Scores werden jetzt wie fetchWeeklyKeyMomentsByTeam() per explizitem
scoringPeriodId und Summe der Starter-appliedStatTotal berechnet. Zusätzlicher
Schutz gegen künftige 0:0-Platzhalter-Snapshots. Woche-4-Wochenüberblick zur
Neugenerierung gelöscht (alte Zwischenstände dieser Woche sind nicht mehr
rekonstruierbar, Satz entfällt für diese Woche statt eine unbelegte Zahl zu zeigen).

## 2026-10-06 – `e0789cd` Fix: Draft-Runde im Schnäppchen-Fakt mit Spielwoche verwechselbar

"Runde X" im draftValue-/seasonDraftValue-Fakt-Text meinte die Runde des
Saison-Drafts, wurde aber im generierten Fliesstext (nach Verlust des
Klammerzusatzes "gedraftet") wie eine Spielwoche lesbar ("Runde 10" bei
aktuell erst Woche 4). Auf "Draft-Runde X" umgestellt plus explizite
Anweisung direkt im Fakt. Woche-4-Wochenüberblick zur Neugenerierung gelöscht.

## 2026-10-06 – `f80e966` Fix: Wochenüberblick-Schlusssatz wiederholte zu oft dieselbe Bank-Management-Moral

WEEK_SYSTEM_PROMPT gab bisher keine Anweisung zum Thema des Schlusssatzes vor,
wodurch Claude beim freien Formulieren wiederholt auf "Bank im Griff haben" als
Moral zurückgriff (Wochen 1, 2 und 4 betroffen). Anweisung ergänzt: Schlusssatz
soll aus der stärksten Geschichte DIESER Woche kommen und das Thema variieren.
Woche-4-Wochenüberblick zur Neugenerierung gelöscht.

## 2026-10-13 – `3ba3e68` Fix: Wochenüberblick erfand Saison-Charakterisierung ohne Bilanz-Grounding

buildWeekPrompt() gab pro Spiel bisher nur Endstand/Marge/Favoriten-Status mit,
keine echte Saison-Bilanz - dadurch konnte Claude sich eine falsche Vorgeschichte
ausdenken ("eine Saison voller Kantersiege" für ein Team mit nur 1 Saisonsieg).
enrichedGames bekommen jetzt dieselben homeRecord/awayRecord-Felder wie der
Wochen-Vorschau-Pfad, buildWeekPrompt zeigt die Bilanz jetzt explizit pro Team,
WEEK_SYSTEM_PROMPT verbietet Charakterisierungen, die der Bilanz widersprechen.
Woche-5-Wochenüberblick zur Neugenerierung gelöscht.

## 2026-10-13 – `c9cee0b` Favorit in Recaps/Vorschau: Sieg-Niederlage-Bilanz statt Kaderstärke-Projektion

Favorit wird jetzt über favoriteByRecord() aus der echten Sieg-Quote bestimmt
(4-0-Team ist klar favorisiert gegen 1-3-Team), nicht mehr aus der wöchentlichen
Kaderstärke-Projektion. Bei Recaps (nach dem Spiel) wird die Bilanz dafür erst
auf den Stand VOR diesem Spiel zurückgerechnet (recordBeforeGame()), sonst würde
der Spielausgang zirkulär zum Favoritenstatus. Fällt Projektions- und Bilanz-
Favorit auseinander, wird das als reiner Nebenfakt angeboten, ausdrücklich nicht
als Favoritenstatus. Betrifft buildPrompt/buildWeekPrompt/buildWeekPreviewPrompt.
Woche-5-Recaps (Einzelspiele + Wochenüberblick) und die Woche-6-Vorschau zur
Neugenerierung gelöscht.

## 2026-10-13 – `f7db5dd` Fix: Saison-Upset-Zähler nutzte noch alte projektionsbasierte Favoriten-Logik

archiveSeasonStats() (speist den saisonlangen Aussenseiter-Siege-Zähler in
season-stats.json) hatte eine dritte, unabhängige Kopie der alten Projektions-
basierten Favoriten-Berechnung, die der vorherige Fix nicht erfasst hatte -
live beobachtet: ein nach Bilanz klar favorisiertes Team wurde als "Aussenseiter-
Sieg der Saison" gezählt. recordBeforeGame()/favoriteByRecord() aus
generate-recaps.mjs exportiert und hier wiederverwendet statt dupliziert.
Historische Zähler für Wochen 1-5 bleiben unverändert (weeksArchived-Guard),
ab Woche 6 greift die korrigierte Logik.

## 2026-10-28 – `5140832` Fix: Wochen-Vorschau nannte Tabellenführer fälschlich "ungeschlagen" bei 6-1

buildWeekPreviewPrompt() gab einen expliziten Ungeschlagen-Fakt nur für "genau 1"
oder "mehrere ungeschlagene Teams" mit - für den Fall "niemand mehr ungeschlagen"
fehlte der Gegenfakt komplett, wodurch Claude sich das Wort frei für die beiden
Tabellenführer ausgedacht hat, trotz korrekt mitgelieferter 6-1-Bilanz im selben
Satz. Dritten else-Zweig ergänzt, der das explizit dementiert. Woche-8-Vorschau
zur Neugenerierung gelöscht.

## 2026-11-12 – `31e9da7` Fix Playoff-Chancen auf echten Conference-Cutoff + Rivalitäten als Kacheln

computePlayoffPicture() nutzte für "wie viele Siege noch nötig"/"eliminated"
und für das Cushion qualifizierter Teams das globale Minimum der beiden
Conference-2.-Plätze statt des Cutoffs der EIGENEN Conference - bei
unterschiedlich starken Conferences unterschätzt das den Rückstand für Teams
in der stärkeren Conference. Neue cutoffFor()/threatFor()-Helfer, in allen
drei Verbrauchern verwendet (playoff-picture.json, findPlayoffRaceFact()
hatte dieselbe Logik unabhängig dupliziert). Mit synthetischen Testdaten
verifiziert, inkl. eines Index-Fehlers im ersten Entwurf, der vor dem
Commit noch gefunden und korrigiert wurde.

Rivalitäten auf hall-of-fame.html zeigen jetzt nur noch Matchup-Kacheln
("Team A vs. Team B"), die man aufklappt, um die Duell-Ergebnisse zu sehen -
spart Platz bei mehreren gleichzeitigen Doppel-Duellen. Per Playwright gegen
echte Live-Daten verifiziert.

## 2026-12-01 – `c941b55` Wochenüberblick: max_tokens von 2500 auf 4000 erhöhen

Woche 12 fiel aus, weil Claudes Antwort bei 2500 Tokens abgeschnitten wurde.

## 2026-12-08 – `7afc01d` Transfer-Analysen: Boulevard-Texte zu Trades, Waiver-Claims und Pickups

- Sofort-Analyse pro Transfer (Punkte bis dahin), Nachbewertungen nach
  1/3/5/10/15 Spieltagen und zum Saisonende, aufklappbar beim Eintrag
- Wöchentliche Transfer-Kolumne über alle Wechsel hinweg
- Laufende Transfer-Bilanz je Team und Krönung zum Trade-König bzw. zur
  Trade-Königin am Saisonende (Managerin/Manager je Team hinterlegt)
- K und D/ST ausgenommen; Trades nur mit bekannten Spielern je Seite
- Sofort-Analysen schon im täglichen Transaktions-Sync, alles andere im
  Dienstags-Sync; neues Aufstellungs-Archiv data/weekly-lineups.json
- transactions.json speichert neu Position und abgeworfenen Spieler;
  Spieler-IDs für die drei von Hand korrigierten Trades ergänzt

## 2026-12-08 – `3d1de01` Die 3 fehlenden Trades (Wochen 8, 11, 12) von Hand ergänzt

ESPN liefert für diese Trades weder Gegner noch Spieler; vom Nutzer aus
ESPN abgeschrieben und mit Spieler-IDs hinterlegt, damit sie korrekt
angezeigt und in den Transfer-Analysen ausgewertet werden.

## 2026-12-08 – `1f22332` Transfer-Analysen: Wochenpunkte mit Rückfall auf öffentlichen ESPN-Endpunkt

Der Liga-Endpunkt mit kona_player_info lieferte live einen 400er, die
Analysen wurden deshalb übersprungen. Jetzt zuerst kona_playercard über
die Liga, sonst der öffentliche leaguedefaults-Endpunkt. Für Wochen im
Kader gelten weiterhin die echten Boxscore-Punkte.

## 2026-12-08 – `336893d` Trade-Krone nur noch aus Trades, Waiver/Pickups als eigene Wertung

Das Rennen um die Trade-Krone zählt nur noch Trades. Waiver-Claims und
Free-Agent-Pickups bekommen eine separate Waiver-Wire-Wertung mit eigener
Krönung zum Waiver-König bzw. zur Waiver-Königin am Saisonende.

## 2026-12-08 – `280ed63` Wochen-Kolumne: Fokus auf Trades

Gab es in der Woche Trades, geht die Kolumne nur auf diese ein (plus
fällige Langzeit-Abrechnungen früherer Trades). Ohne Trades bekommt
Claude einen Rückblick auf alle bisherigen Trades und die übrigen
Transfers der Woche und wählt einen Schwerpunkt, bevorzugt den Rückblick.
Bestehende Kolumnen werden einmalig neu geschrieben (weeksVersion 2).

## 2026-12-08 – `996fb19` Transfer-Analysen greifbar formuliert, Erklärung der Rechnung, Backlog

- Claude nennt keine abstrakte Netto-Bilanz mehr, sondern erzählt, was
  die Neuzugänge brachten und was die Abgänge anderswo machten; alle
  bestehenden Texte und Kolumnen werden einmalig neu geschrieben
- Schlagzeilen müssen durch die Fakten gedeckt sein
- Aufklappbarer Kasten 'So wird gerechnet' bei den Transaktionen
- docs/backlog.md mit den notierten Folgeaufträgen

## 2026-12-08 – `43e9004` Saison-Rückblick (Liga + pro Team) nach Saisonende, robusterer Sync-Watchdog

- scripts/season-recap.mjs: sammelt Endplatzierung, Playoffs, Rekorde, Bank-Dramen,
  Top-Spieler, Transfer-Wertungen und Wochen-Chronik und lässt Claude einen langen
  Saison-Rückblick plus je einen Team-Rückblick (Managerin/Manager beachtet) schreiben.
  Läuft im Dienstags-Sync, sobald das Finale entschieden ist; fehlende Teile werden
  beim nächsten Sync nachgeholt.
- generate-recaps.mjs: lange Antworten (ab 8000 Tokens) werden gestreamt
- Spielplan: Saison-Rückblick oben, Team-Rückblicke aufklappbar; Startseite zeigt
  beides als Schlagzeilen, sobald vorhanden
- Watchdog: Dienstag 05:23 bis Mittwoch 11:53 UTC halbstündlich, Stichtag Dienstag
  05:00 UTC, kein Doppelstart bei laufendem Sync
- Backlog aktualisiert

## 2026-12-09 – `ca770f0` Standings: Spalten im festen Raster, Badges für sichere Playoff-Teilnahme und Ausscheiden

- schedule.html: Tabellenzeilen als CSS-Grid, damit Bilanz, Punkte und Streak exakt
  untereinander stehen; Badge "✓ Playoffs" bzw. "raus" unter dem Teamnamen
- sync-espn.mjs: computeClinchStatus() spielt alle Ausgänge der restlichen Regular-
  Season-Spiele durch (Top 2 je Conference, Gleichstand konservativ) und schreibt
  clinched/eliminated in playoff-picture.json

## 2026-12-09 – `685d16e` Startseite: "Willkommen Champ!" für den amtierenden Meister

Amtierend = Finalsieger dieser Saison, sobald entschieden, sonst Meister der letzten
Saison aus league-history.json.

## 2026-12-09 – `c8ef521` Merge remote-tracking branch 'origin/main' into claude/dazzling-ride-pw5i9s

## 2026-12-11 – `c12f1ee` Session-Log: Übergabe Transfer-Analysen, Startseite, Saison-Rückblick

## 2026-12-11 – `838ba84` Watchdog: Fallback-Start mit GH_REPO, Stichtag immer letzter Dienstag

## 2026-12-16 – `8d77544` Merge pull request #1 from RadoSantar/claude/project-thread-p9pefi

Tiebreaker auf Head-to-Head umstellen + Vorschau Woche 15

## 2026-12-16 – `79d3f9e` Merge pull request #2 from RadoSantar/claude/project-thread-p9pefi

H2H-Tiebreaker: ESPN-Regel für Dreier-Gleichstand

## 2026-12-18 – `db272c9` Bedienung vereinfacht: Tab-Leiste, Transfermarkt, Cockpit auf der Startseite, eine Teamwahl

- Tab-Leiste unten auf allen Seiten, Mehr-Blatt mit Rankings, Hall of Fame, Guide, Draft Board, Design
- Design-Auswahl aus den Unterseiten entfernt
- Transfermarkt als eigene Ansicht (power-rankings.html?view=transfers)
- Startseite: Duell der Woche, Playoff-Rennen bzw. Bracket
- Spielplan: Playoffs-Reiter automatisch ab Ende der Liga-Phase, Wochen-Sprungleiste
- Mein Team: Duell zuerst, Statistik nach unten
- Eine Teamwahl für alle Seiten
- Übersicht heisst Regeln & Guide, Draft-Kapitel nach hinten

## 2026-12-18 – `0e7e6bd` Session-Log: Bedienung ist live

## 2026-12-18 – `9733deb` Navigation: Spielzug-Button live (NAV_STYLE play)

## 2026-12-22 – `90c3485` Merge pull request #3 from RadoSantar/claude/project-thread-upgkyx

Recap Woche 15: Playoff-Rennen und neue Titelmeldung

## 2026-12-22 – `92400b5` Merge pull request #4 from RadoSantar/claude/project-thread-upgkyx

Seite auf Playoffs umstellen (Woche 16 und 17)

## 2026-12-22 – `563376f` Merge pull request #5 from RadoSantar/claude/project-thread-fxgpke

Playoff-Chancen in den Wochentexten (ab Saison 2027)

## 2026-12-29 – `c460818` Merge pull request #7 from RadoSantar/claude/project-thread-054r0a

Playoff-Bracket sauber ausrichten

## 2026-12-29 – `2006cd5` Merge pull request #8 from RadoSantar/claude/project-thread-cm0mj5

Profil-Seite für Team, Design und Einstellungen

## 2026-12-29 – `f2bb224` Merge pull request #9 from RadoSantar/claude/project-thread-33u4x9

Playoffs als Turnierbaum, Consolation Bracket mit Woche 17

## 2026-12-29 – `ff7f40a` Merge pull request #10 from RadoSantar/claude/project-thread-33u4x9

Bracket-Beschriftungen vereinheitlichen

## 2026-12-29 – `a61c02e` Merge pull request #6 from RadoSantar/claude/project-thread-ifsrnv

Hinweis unter der Tabelle auf den Stand kürzen

## 2026-12-30 – `cf6f78b` Merge pull request #11 from RadoSantar/claude/project-thread-4t9qzq

Startseite anpassbar, Lieblingsrivale mit direkten Duellen

## 2026-12-30 – `a43d40e` Merge pull request #13 from RadoSantar/claude/project-thread-mjwr1f

Falsche Angaben in der Vorschau korrigieren, Serien inkl. Playoffs

## 2026-12-30 – `ccba13b` Merge pull request #14 from RadoSantar/claude/project-thread-4t9qzq

Schlagzeilen: immer die drei neuesten

## 2026-12-30 – `f9944d2` Merge pull request #15 from RadoSantar/claude/project-thread-k4msea

Teilen, Suche, Saison-Awards, Draft-Rückschau und weitere Verbesserungen

## 2026-12-30 – `c17401a` Merge pull request #16 from RadoSantar/claude/project-thread-k4msea

Aufstellungen, Team-Seiten und Regeln & Guide als Kapitel

## 2026-12-30 – `0063163` Merge pull request #17 from RadoSantar/claude/project-thread-72o5gx

Seite offline lesbar mit dem letzten Stand

## 2026-12-30 – `0995e3f` Merge pull request #21 from RadoSantar/claude/project-thread-72o5gx

Offline-Hinweis: «Offline-Modus», Neuladen erst bei echter Verbindung

## 2026-12-30 – `02fa954` Merge pull request #20 from RadoSantar/claude/project-thread-k4msea

Wrapped, Team-Vergleich, perfekte Aufstellung, Team der Woche, Kalender

## 2026-12-30 – `a16c138` Merge pull request #18 from RadoSantar/claude/project-thread-bplxsq

Playoff-Rechner für 2027

## 2026-12-30 – `3ee9f38` Merge pull request #23 from RadoSantar/claude/project-thread-k4msea

Countdown-Kachel: Kalender-Frage als Pop-up

## 2026-12-30 – `a01abeb` Merge pull request #24 from RadoSantar/claude/project-thread-k4msea

Bankpunkte: Wrapped und Bank-Krone zeigen dieselbe Saisonsumme

## 2026-12-30 – `bc4eea2` Merge pull request #25 from RadoSantar/claude/project-thread-k4msea

Anleitungen für Android und iPhone mit Umschalter

## 2026-12-30 – `b67200e` Merge pull request #26 from RadoSantar/claude/project-thread-k4msea

Wrapped erst nach dem letzten Spieltag zeigen

## 2026-12-30 – `72f4bc0` Merge pull request #27 from RadoSantar/claude/project-thread-k4msea

Wrapped als Story mit eigener Geschichte je Team

## 2026-12-31 – `2c95511` Merge pull request #28 from RadoSantar/claude/project-thread-8m9n95

Menü aufgeräumt: Hall of Fame gross, Rest unter Liga und Tools

## 2026-12-31 – `22b0572` Merge pull request #29 from RadoSantar/claude/project-thread-d8e9uo

Paket A zum Saisonende: Recaps nachholen, Meister-Feier, Draft-Reihenfolge

## 2026-12-31 – `4cdecbd` Merge pull request #30 from RadoSantar/claude/project-thread-px4nol

Neues App-Icon: Wappen

## 2026-12-31 – `ee16fa4` Merge pull request #31 from RadoSantar/claude/project-thread-0264wj

Paket B: bessere Texte

## 2026-12-31 – `b829237` Merge pull request #33 from RadoSantar/claude/project-thread-941cxu

Eigene Team-Logos für alle zehn Teams

## 2026-12-31 – `d21fd4b` Merge pull request #32 from RadoSantar/claude/project-thread-0264wj

Buhaaner heisst neu «die Freibeuterin»

## 2026-12-31 – `4160869` Merge pull request #34 from RadoSantar/claude/project-thread-85xkz9

News-Seite mit allen Texten der Saison

## 2026-12-31 – `10c10ca` Merge pull request #35 from RadoSantar/claude/project-thread-85xkz9

News-Seite: Verweise, Saison-Rückblicke, Team der Woche, Bilder beim Teilen

## 2026-12-31 – `8780187` Merge pull request #36 from RadoSantar/claude/project-thread-o78329

Paket C: Aufräumen am Handy

## 2026-12-31 – `7eaa5dd` Merge pull request #39 from RadoSantar/claude/project-thread-0264wj

Champions Ring statt Pokal in den Texten

## 2026-12-31 – `5818c74` Merge pull request #38 from RadoSantar/claude/project-thread-k4msea

Wrapped: Zahlen, Rekorde, Medaillen und Saisonreise

## 2026-12-31 – `6127b1c` Merge pull request #37 from RadoSantar/claude/project-thread-2d5pxi

Saisonreisen: eine Geschichte pro Team nach dem Finale

## 2026-12-31 – `557019b` Merge pull request #40 from RadoSantar/claude/project-thread-k4msea

Startseite: Wrapped und Saisonreise nach dem Finale anpreisen

## 2026-12-31 – `e3f0215` Merge pull request #41 from RadoSantar/claude/project-thread-9stn1k

Team-Seite und «Mein Team» zusammengelegt

## 2026-12-31 – `40bb18b` Merge pull request #42 from RadoSantar/claude/project-thread-9stn1k

Hall of Fame: Award «Härtester Spielplan»

## 2026-12-31 – `b9a4975` Merge pull request #43 from RadoSantar/claude/project-thread-9stn1k

Awards pro Jahr, Rekorde seit 2026 und Saison-Archiv

## 2026-12-31 – `0ca9069` Merge pull request #44 from RadoSantar/claude/project-thread-9stn1k

Award und Rekord zum Team der Woche

## 2026-12-31 – `d539b6e` Merge pull request #45 from RadoSantar/claude/project-thread-2lgy7t

Ewige Tabelle auf dem Handy: eine Zeile pro Team

## 2026-12-31 – `fefce5b` Merge pull request #46 from RadoSantar/claude/project-thread-9stn1k

Wochen-Awards zum Sammeln

## 2026-12-31 – `d7ec567` Merge pull request #47 from RadoSantar/claude/project-thread-941cxu

Logo für Lord of the Rings

## 2026-12-31 – `5a54337` Merge pull request #48 from RadoSantar/claude/project-thread-9stn1k

Mein Team ohne Teamauswahl

## 2026-12-31 – `f899986` Merge pull request #49 from RadoSantar/claude/project-thread-85xkz9

Bild beim Teilen auch auf Startseite, Spielplan und Transfermarkt

## 2026-12-31 – `8321209` Merge pull request #51 from RadoSantar/claude/project-thread-ct5zjb

Grosser Liga-Rückblick und Reise des Meisters

## 2026-12-31 – `46c8b5c` Merge pull request #50 from RadoSantar/claude/project-thread-jp6fao

Menü ohne blaues Quadrat und ohne Scrollleiste

## 2026-12-31 – `a21176c` Merge pull request #52 from RadoSantar/claude/project-thread-hk839o

Draft-Rückschau: Was wäre möglich gewesen?

## 2026-12-31 – `8b0b126` Merge pull request #53 from RadoSantar/claude/project-thread-ixarto

Startseite: Zwischensaison nach dem Finale

## 2026-12-31 – `1402bc6` Merge pull request #54 from RadoSantar/claude/project-thread-gz36rf

Speicher wach halten und Fehlendes melden

## 2027-01-01 – `815f6b7` Merge pull request #58 from RadoSantar/claude/project-thread-od3ldu

Trades 2026: Trade vom 8.12. nachgetragen, Vorgeschichte für die Texte 2027

## 2027-01-01 – `dc98964` Merge pull request #57 from RadoSantar/claude/project-thread-00oztq

Saisonverlauf als Kurve im Spielplan

## 2027-01-01 – `0c2a199` Merge pull request #59 from RadoSantar/claude/project-thread-od3ldu

Trade-Krone und Waiver-Wertung nach Schnitt pro Transfer

## 2027-01-01 – `b73b773` Merge pull request #60 from RadoSantar/claude/project-thread-kuvnfq

Transfermarkt übersichtlicher

## 2027-01-01 – `4074081` Merge pull request #61 from RadoSantar/claude/project-thread-9stn1k

Mein Team: Tipp-Kachel oben entfernt

## 2027-01-01 – `f76563b` Merge pull request #62 from RadoSantar/claude/project-thread-63hm2u

Titelseite der Woche als Bild

## 2027-01-01 – `f561434` Merge pull request #63 from RadoSantar/claude/project-thread-kc0si4

Resultate überall wie im Spielplan anordnen

## 2027-01-01 – `5abfd5f` Merge pull request #64 from RadoSantar/claude/project-thread-otky2c

Automatische Prüfung vor jedem Livegang

## 2027-01-01 – `038643c` Merge pull request #69 from RadoSantar/claude/project-thread-rk9kkc

Hall of Fame: ab dem 12. Januar nur noch Allzeit-Rekorde

## 2027-01-01 – `a287492` Merge pull request #66 from RadoSantar/claude/project-thread-e2qh22

Schlussredaktion: Feinschliff für neue Texte

## 2027-01-01 – `0388d6b` Merge pull request #70 from RadoSantar/claude/project-thread-88336k

Winterserie: Rubrik und erster Text

## 2027-01-02 – `188ca8a` Merge pull request #72 from RadoSantar/claude/project-thread-dywdxm

Verletzte Spieler: kein Draft-Fehlgriff mehr, nicht mehr in den Kadertipps

## 2027-01-02 – `6d87a18` Merge pull request #67 from RadoSantar/claude/project-thread-gi3kzc

Vier Korrekturen vor dem Finale

## 2027-01-02 – `bacb2fd` Merge pull request #73 from RadoSantar/claude/project-thread-dywdxm

Transfer-Wertung: verletzt verpasste Spiele gutschreiben

## 2027-01-02 – `35cad08` Merge pull request #71 from RadoSantar/claude/project-thread-2rg7y6

Saints-Fans heissen die Anarchisten

## 2027-01-02 – `ff7ec9f` Merge pull request #65 from RadoSantar/claude/project-thread-bcj69i

Roster heisst Kader, Bench heisst Bank

## 2027-01-02 – `679c779` Merge pull request #74 from RadoSantar/claude/project-thread-dywdxm

Winterserie: «394 Spiele im Lazarett» ab 26. Januar

## 2027-01-02 – `6c2306e` Merge pull request #68 from RadoSantar/claude/project-thread-b22cz5

MVP der Saison und Finals-MVP

## 2027-01-02 – `61bc9d0` Merge pull request #75 from RadoSantar/claude/project-thread-gi3kzc

Zwei Korrekturen für den Saisonstart 2027

## 2027-01-02 – `fa27f0b` Merge pull request #76 from RadoSantar/claude/project-thread-xc6haq

Seite vor Google verstecken

## 2027-01-02 – `7227cb1` Merge pull request #77 from RadoSantar/claude/project-thread-0ys6a4

Manager des Monats mit Laudatio (Nummer 45)
