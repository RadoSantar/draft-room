// Beispieltexte für die erfundene Woche 17. Jeder trägt am Schluss den Hinweis, dass alles erfunden ist.
const HINWEIS = 'Beispieltext der Generalprobe. Die Resultate der Woche 17 sind erfunden.';
const SPIELE = [
  ['Buhaaner', 'TM06', `Die Freibeuterin entert den Thron der Liga

Als der letzte Zwischenstand vor dem Montagsspiel kam, lag TM06 vorne, und trotzdem heisst die Meisterin Buhaaner.

Es war ein Finale wie eine Seeschlacht im Nebel. Lange sah man nur die Lichter der anderen. TM06 hatte den besseren Start ins Wochenende, der Trikotdrucker lief schon warm, und irgendwo wurde vermutlich bereits ein Platz für den Champions Ring freigeräumt.

Dann kam die Breitseite. Jonah Coleman führte mit 24.5 Punkten die Mannschaft an, Quinshon Judkins legte 23.0 nach, und aus dem Rückstand wurde ein 171.5 zu 158.0. Mehr Punkte holte in dieser Woche niemand.

Bei TM06 tut vor allem ein Blick auf die Bank weh. Dort sass Jayden Daniels mit 26.0 Punkten und hatte die beste Aussicht im Stadion. Kein Starter der eigenen Mannschaft kam auf so viel. Man kann jede Woche auf dem Basar einkaufen, auspacken muss man die Ware trotzdem selbst.

Für TM06 war es nach [[2026-w09-spiel-7-8|dem Duell in Woche 9]] die zweite Niederlage gegen dieselbe Gegnerin. Buhaaner dagegen hat den ersten Titel ihrer Geschichte, und die Beute wird nicht geteilt.`],
  ['Queen of Chaos', 'Apukalypse Now', `Die Queen nimmt das Podest, der Bunker bleibt zu

Queen of Chaos holt sich Platz 3, und Apukalypse Now darf den Weltuntergang ab sofort als Dauerzustand führen.

Gesucht: die Form von Apukalypse Now, zuletzt gesehen in Woche 10.

Tatvorwurf: unerlaubtes Entfernen vom Spielgeschehen. Am Ende stand es 168.0 zu 141.5, und schon [[2026-w15-spiel-10-9|in Woche 15]] hatte die Queen dasselbe Team nach Hause geschickt.

Besondere Kennzeichen: C.J. Stroud holte 27.0 Punkte und sah dabei aus wie der letzte Gast, der noch aufräumt. Auf der anderen Seite verteilte James Cook III mit 24.0 Punkten die Arbeit auf viele Schultern.

Belohnung: eine Dose Ravioli und ein Liegestuhl im Bunker. Die Queen verzichtet, sie steht gerade auf dem Podest.`],
  ['Saints of Anarchy', 'Zurich City Ravens', `Der Drache schläft, die Paladine siegen trotzdem

Saints of Anarchy gewinnen 163.5 zu 149.0 gegen die Zurich City Ravens und beenden die Saison auf Platz 5.

Günstig abzugeben: ein Quarterback namens Matthew Stafford, 26.0 Punkte, kaum bewegt, sass die ganze Woche auf der Bank der Saints.

Zustand: tadellos. Auf dem Feld stand Baker Mayfield mit 18.0 Punkten, und der Ritterorden gewann auch so. Ja'Marr Chase holte 20.5, D'Andre Swift 20.0, da durfte der Drache liegen bleiben.

Abholung: bitte nicht durch die Ravens. Die hatten mit Bo Nix und seinen 36.5 Punkten selbst einen, der alles allein tragen wollte. Nach [[2026-w06-spiel-1-2|dem Sieg in Woche 6]] geht auch das zweite Duell in Folge an die Burgmauer.`],
  ['Hopp Schwiiz', 'Run CMC', `Run CMC sprintet an den Eidgenossen vorbei

Run CMC gewinnt 145.5 zu 137.0 gegen Hopp Schwiiz und klaut sich damit Platz 7 vom Favoriten.

Kopfrechnen: Note 2. Hopp Schwiiz hatte mit Caleb Williams und seinen 37.0 Punkten den besten Mann auf dem Feld und fand trotzdem einen Weg, das Spiel zu verlieren.

Turnen: Note 5. Run CMC brauchte keinen Helden. Ted Hurst III kam auf 20.0 Punkte, Dak Prescott auf 19.0, und der Rest lief einfach mit.

Geschichte: Note 1. Schon [[2026-w09-spiel-3-6|in Woche 9]] hatte Hopp Schwiiz gegen dieses Team verloren, damals um einen halben Punkt. Gelernt wurde daraus nichts.

Bemerkung: Die Führung wechselte im Wochenverlauf mehrmals. Am Schluss wechselte sie in die falsche Richtung, hätte, wäre, könnte.`],
  ['Tackleberry Finn', 'Sherlock Mahomes', `Der Fall ist gelöst, Sherlock Mahomes wird Letzte

Tackleberry Finn gewinnt 128.5 zu 119.0, und für die Detektivin bleibt nur der letzte Platz.

Mit grosser Erleichterung nehmen wir Abschied von der Niederlagenserie der Finns. Sie wurde drei Spiele alt und war zuletzt recht anhänglich.

Brock Purdy trug sie mit 28.5 Punkten zu Grabe, T.J. Hockenson warf 14.5 Schaufeln hinterher. Sherlock Mahomes suchte mit Jared Goff und 25.0 Punkten bis zuletzt nach einem Gegenbeweis, fand aber keinen.

Nach [[2026-w04-spiel-4-5|dem Duell in Woche 4]] und jenem in Woche 11 ist es die nächste Pleite gegen denselben Gegner. Von Blumen bitten wir abzusehen. Die Finns nehmen lieber trockene Socken.`]
];
const WOCHE = `Buhaaner ist Meisterin, TM06 verzweifelt an der eigenen Bank

Der Champions Ring hat eine neue Besitzerin. Buhaaner gewinnt das Finale 171.5 zu 158.0 gegen TM06 und holt den ersten Titel ihrer Geschichte. Am Montag lag noch TM06 vorne, am Dienstag nur noch Konfetti herum.

Dahinter sichert sich Queen of Chaos mit 168.0 zu 141.5 gegen Apukalypse Now den dritten Platz. Für den Bunker ist es die nächste Niederlage in einer langen Reihe, der Weltuntergang kennt keine Winterpause.

In den Platzierungsspielen gewinnen die Saints of Anarchy 163.5 zu 149.0 gegen die Zurich City Ravens. Run CMC überrascht Hopp Schwiiz mit 145.5 zu 137.0, und Tackleberry Finn schickt Sherlock Mahomes mit 128.5 zu 119.0 auf den letzten Platz. Die Detektivin war mit 119.0 Punkten auch Lowscorerin der Woche.

Vier von fünf Spielen waren vor dem letzten Abend noch offen. Wer da früh ins Bett ging, hat die halbe Liga verpasst. Das war die Saison, der Letzte macht im Fanshop das Licht aus.`;
const KOLUMNE = `Kassensturz: Die Ravens sind Trade-Könige

Die Läden sind zu, die Kasse wird gezählt. Den besten Trade der Saison machten die Zurich City Ravens gleich in Woche 1, und zwar gegen TM06. Zurich City Ravens holten sich damit die Trade-Krone und haben danach nie wieder getauscht. Klüger kann man einen Markt nicht verlassen.

TM06 steht am anderen Ende der Rechnung. Kein Team hat öfter getauscht, und kein Team hat dabei mehr Punkte hergegeben. Der Basar hat bis zuletzt geöffnet, nur die Kundschaft hat gelacht.`;
const KRONE = `Ein Trade, eine Krone

Zurich City Ravens haben in dieser Saison genau einmal getauscht, und dieser eine Trade hat gereicht. Besser war im Schnitt pro Trade niemand.`;
const WAIVER_KRONE = (name) => `Der Waiver Wire hat einen Sieger

${name} holte sich die besten Schnäppchen der Liga und damit die Waiver-Krone.

Gewertet wird der Schnitt pro Transfer, nicht das Total. Wer einfach alles einsammelt, was frei ist, gewinnt hier also nichts.`;

// Was die Attrappe dem Sync antwortet. Bewusst ohne Zahlen, sonst streicht die Faktenprüfung sie. nachbearbeiten.mjs setzt
// danach die Texte von oben ein.
export function schreibe(prompt, system) {
  if (/^Woche 17[:.]/.test(prompt) || /Trade-König|Waiver-König/.test(system.slice(0, 1500))) return 'Platzhalter\n\nWird nach dem Lauf ersetzt.';
  return 'Beispieltext der Generalprobe. Am 5. Januar steht hier die Abrechnung zum Saisonende mit den echten Punkten.';
}
const teile = (t) => { const i = t.indexOf('\n\n'); return { headline: t.slice(0, i), recap: t.slice(i + 2) + '\n\n' + HINWEIS }; };
export const spielText = (home) => teile(SPIELE.find((s) => s[0] === home)[2]);
export const wochenText = teile(WOCHE), kolumne = teile(KOLUMNE), krone = teile(KRONE);
export const waiverKrone = (name) => teile(WAIVER_KRONE(name));
