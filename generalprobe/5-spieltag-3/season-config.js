/* Test Playbook – die einzige Stelle mit dem Jahr, den Terminen und den Conferences einer Saison.
   Läuft im Browser vor shared.js und in Node (scripts/espn-client.mjs, build-calendar.mjs, new-season.mjs).

   Neue Saison: unten bei SEASONS einen Block mit den Terminen anlegen, das geht jederzeit und ändert noch nichts.
   Einen Monat vor dem Draft dann «node scripts/new-season.mjs 2027». Das Skript archiviert die alte Saison und stellt CURRENT um.
   CURRENT nie von Hand ändern. Anleitung: docs/saisonwechsel.md. */
(function(global){
  var CURRENT = 2027;
  var SEASONS = {
    2027: {
      weeks: {"1":"09.09.–13.09.2027","2":"16.09.–20.09.2027","3":"23.09.–27.09.2027","4":"30.09.–04.10.2027","5":"07.10.–11.10.2027","6":"14.10.–18.10.2027","7":"21.10.–25.10.2027","8":"28.10.–01.11.2027","9":"04.11.–08.11.2027","10":"11.11.–15.11.2027","11":"18.11.–22.11.2027","12":"25.11.–29.11.2027","13":"02.12.–06.12.2027","14":"09.12.–13.12.2027","15":"16.12.–20.12.2027","16":"23.12.–27.12.2027","17":"30.12.2027–03.01.2028"},
      events: { finalKickoff: '2027-12-30T20:15:00-05:00', offseasonFrom: '2028-01-11T00:00:00+01:00', drafted: '2027-08-30T18:00:00+02:00', draft: null },
      conferences: {
        'Tackleberry Finn': 'NFC', 'Apukalypse Now': 'NFC', 'Hopp Schwiiz': 'NFC', 'Buhaaner': 'NFC', 'Saints of Anarchy': 'NFC',
        'Run CMC': 'AFC', 'Queen of Chaos': 'AFC', 'Sherlock Mahomes': 'AFC', 'TM06': 'AFC', 'Zurich City Ravens': 'AFC'
      }
    },
    2026: {
      /* Echte Termine laut offiziellem NFL-Spielplan. Liga-Woche N = NFL-Woche N. Nicht immer Do bis Mo: Woche 1
         startet 2026 an einem Mittwoch, Woche 12 wegen Thanksgiving ebenfalls. */
      weeks: {
        1: '09.09.–14.09.2026', 2: '17.09.–21.09.2026', 3: '24.09.–28.09.2026',
        4: '01.10.–05.10.2026', 5: '08.10.–12.10.2026', 6: '15.10.–19.10.2026',
        7: '22.10.–26.10.2026', 8: '29.10.–02.11.2026', 9: '05.11.–09.11.2026',
        10: '12.11.–16.11.2026', 11: '19.11.–23.11.2026', 12: '25.11.–30.11.2026',
        13: '03.12.–07.12.2026', 14: '10.12.–14.12.2026', 15: '17.12.–21.12.2026',
        16: '24.12.–28.12.2026', 17: '31.12.2026–04.01.2027'
      },
      /* Mit Zeitzone. finalKickoff: erstes NFL-Spiel der Woche 17. offseasonFrom: ab dann zeigt die Startseite die
         Zwischensaison, eine Woche nach dem Sync mit dem Finalresultat (nie vor dem Resultat).
         drafted: Draft dieser Saison. draft: Draft der nächsten Saison, null, solange der Termin nicht feststeht. */
      events: {
        finalKickoff: '2026-12-31T20:15:00-05:00',
        offseasonFrom: '2027-01-12T00:00:00+01:00',
        drafted: '2026-09-06T16:00:00+02:00',
        draft: null
      },
      /* ESPN liefert für unsere Liga keine brauchbaren Conferences. Namen genau wie bei ESPN. */
      conferences: {
        'Tackleberry Finn': 'NFC', 'Apukalypse Now': 'NFC', 'Hopp Schwiiz': 'NFC', 'Buhaaner': 'NFC', 'Saints of Anarchy': 'NFC',
        'Run CMC': 'AFC', 'Queen of Chaos': 'AFC', 'Sherlock Mahomes': 'AFC', 'TM06': 'AFC', 'Zurich City Ravens': 'AFC'
      },
      /* Fester Spielplan der Liga-Phase: [links, Conference, rechts, Conference, Art, Doppel-Duell]. Er bestimmt auf der ganzen Seite,
         welches Team links steht, auch im Archiv. ESPN führt bei rund der Hälfte der Spiele Heim und Auswärts umgekehrt.
         Fehlt schedule bei einer Saison, kommt der Spielplan aus scoreboard.json mit der Reihenfolge von ESPN. */
      schedule: [{"w":1,"ty":"max","g":[["Tackleberry Finn","NFC","Apukalypse Now","NFC","intern",false],["Hopp Schwiiz","NFC","Buhaaner","NFC","intern",false],["Run CMC","AFC","Queen of Chaos","AFC","intern",false],["Sherlock Mahomes","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":2,"ty":"mixed","g":[["Saints of Anarchy","NFC","Apukalypse Now","NFC","intern",false],["Sherlock Mahomes","AFC","Queen of Chaos","AFC","intern",false],["Tackleberry Finn","NFC","TM06","AFC","inter",false],["Hopp Schwiiz","NFC","Zurich City Ravens","AFC","inter",false],["Buhaaner","NFC","Run CMC","AFC","inter",false]]},{"w":3,"ty":"mixed","g":[["Buhaaner","NFC","Apukalypse Now","NFC","intern",false],["Run CMC","AFC","Sherlock Mahomes","AFC","intern",false],["Saints of Anarchy","NFC","Queen of Chaos","AFC","inter",false],["Tackleberry Finn","NFC","Zurich City Ravens","AFC","inter",false],["Hopp Schwiiz","NFC","TM06","AFC","inter",true]]},{"w":4,"ty":"mixed","g":[["Saints of Anarchy","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","TM06","AFC","intern",false],["Tackleberry Finn","NFC","Sherlock Mahomes","AFC","inter",true],["Buhaaner","NFC","Queen of Chaos","AFC","inter",false],["Apukalypse Now","NFC","Run CMC","AFC","inter",false]]},{"w":5,"ty":"mixed","g":[["Tackleberry Finn","NFC","Buhaaner","NFC","intern",false],["Zurich City Ravens","AFC","Run CMC","AFC","intern",false],["Saints of Anarchy","NFC","TM06","AFC","inter",false],["Hopp Schwiiz","NFC","Sherlock Mahomes","AFC","inter",false],["Apukalypse Now","NFC","Queen of Chaos","AFC","inter",true]]},{"w":6,"ty":"mixed","g":[["Tackleberry Finn","NFC","Hopp Schwiiz","NFC","intern",false],["Run CMC","AFC","Queen of Chaos","AFC","intern",false],["Saints of Anarchy","NFC","Zurich City Ravens","AFC","inter",true],["Buhaaner","NFC","Sherlock Mahomes","AFC","inter",true],["Apukalypse Now","NFC","TM06","AFC","inter",true]]},{"w":7,"ty":"mixed","g":[["Tackleberry Finn","NFC","Apukalypse Now","NFC","intern",false],["Sherlock Mahomes","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Run CMC","AFC","inter",true],["Hopp Schwiiz","NFC","Queen of Chaos","AFC","inter",true],["Buhaaner","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":8,"ty":"max","g":[["Saints of Anarchy","NFC","Buhaaner","NFC","intern",false],["Apukalypse Now","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","TM06","AFC","intern",false],["Queen of Chaos","AFC","Sherlock Mahomes","AFC","intern",false],["Tackleberry Finn","NFC","Run CMC","AFC","inter",true]]},{"w":9,"ty":"mixed","g":[["Saints of Anarchy","NFC","Tackleberry Finn","NFC","intern",false],["Zurich City Ravens","AFC","Queen of Chaos","AFC","intern",false],["Hopp Schwiiz","NFC","Run CMC","AFC","inter",false],["Buhaaner","NFC","TM06","AFC","inter",false],["Apukalypse Now","NFC","Sherlock Mahomes","AFC","inter",false]]},{"w":10,"ty":"mixed","g":[["Hopp Schwiiz","NFC","Buhaaner","NFC","intern",false],["Run CMC","AFC","TM06","AFC","intern",false],["Saints of Anarchy","NFC","Sherlock Mahomes","AFC","inter",false],["Tackleberry Finn","NFC","Queen of Chaos","AFC","inter",false],["Apukalypse Now","NFC","Zurich City Ravens","AFC","inter",false]]},{"w":11,"ty":"mixed","g":[["Hopp Schwiiz","NFC","Apukalypse Now","NFC","intern",false],["TM06","AFC","Queen of Chaos","AFC","intern",false],["Saints of Anarchy","NFC","Run CMC","AFC","inter",true],["Tackleberry Finn","NFC","Sherlock Mahomes","AFC","inter",true],["Buhaaner","NFC","Zurich City Ravens","AFC","inter",true]]},{"w":12,"ty":"mixed","g":[["Saints of Anarchy","NFC","Buhaaner","NFC","intern",false],["Zurich City Ravens","AFC","Sherlock Mahomes","AFC","intern",false],["Tackleberry Finn","NFC","Run CMC","AFC","inter",true],["Hopp Schwiiz","NFC","Queen of Chaos","AFC","inter",true],["Apukalypse Now","NFC","TM06","AFC","inter",true]]},{"w":13,"ty":"max","g":[["Saints of Anarchy","NFC","Tackleberry Finn","NFC","intern",false],["Buhaaner","NFC","Apukalypse Now","NFC","intern",false],["Zurich City Ravens","AFC","Queen of Chaos","AFC","intern",false],["Run CMC","AFC","Sherlock Mahomes","AFC","intern",false],["Hopp Schwiiz","NFC","TM06","AFC","inter",true]]},{"w":14,"ty":"max","g":[["Saints of Anarchy","NFC","Apukalypse Now","NFC","intern",false],["Tackleberry Finn","NFC","Hopp Schwiiz","NFC","intern",false],["Zurich City Ravens","AFC","Run CMC","AFC","intern",false],["TM06","AFC","Queen of Chaos","AFC","intern",false],["Buhaaner","NFC","Sherlock Mahomes","AFC","inter",true]]},{"w":15,"ty":"max","g":[["Saints of Anarchy","NFC","Hopp Schwiiz","NFC","intern",false],["Buhaaner","NFC","Tackleberry Finn","NFC","intern",false],["Zurich City Ravens","AFC","Sherlock Mahomes","AFC","intern",false],["TM06","AFC","Run CMC","AFC","intern",false],["Apukalypse Now","NFC","Queen of Chaos","AFC","inter",true]]}]
    }
  };

  Object.keys(SEASONS).forEach(function(y){ SEASONS[y].events.draftYear = Number(y) + 1; });
  /* Zwischen dem Saisonwechsel und dem Draft: Es gibt noch keine Kader und Spiele. Der nächste Draft ist der dieser
     Saison, die Reihenfolge kommt aus der Endplatzierung der letzten. */
  var now = SEASONS[CURRENT].events, beforeDraft = new Date() < new Date(now.drafted);
  if(beforeDraft){ now.draft = now.drafted; now.draftYear = CURRENT; }
  /* Neueste zuerst. Vorbereitete Blöcke für die nächste Saison zählen noch nicht. */
  var years = Object.keys(SEASONS).map(Number).filter(function(y){ return y <= CURRENT; }).sort(function(a, b){ return b - a; });

  /* ---- Alte Links bleiben lesbar: ?saison=2026 auf diesen Seiten, News-Artikel tragen das Jahr in der Adresse.
     In Menüs und Listen kommen alte Saisons nicht vor, der Rückblick darauf steht in Hall of Fame und Team-Seite. ---- */
  var PAGES = ['schedule', 'power-rankings', 'news', 'team', 'vergleich', 'wrapped', 'hall-of-fame', 'suche'];
  function isSeasonPage(path){
    var name = path.split('/').pop().replace(/\.html$/, '');
    return PAGES.indexOf(name) >= 0;
  }
  var loc = global.document && global.location, view = CURRENT;
  if(loc && isSeasonPage(loc.pathname)){
    var asked = Number((/\/news(\.html)?$/.test(loc.pathname) && (/^#(\d{4})-/.exec(loc.hash) || [])[1]) || new URLSearchParams(loc.search).get('saison'));
    if(years.indexOf(asked) >= 0) view = asked;
  }
  var archived = view !== CURRENT;

  /* Pfad einer Datei aus data/ für die angezeigte Saison (oder year). league-history und season-archive gelten für alle Jahre. */
  var SHARED_FILES = ['league-history', 'season-archive'];
  function file(name, year){
    year = year || view;
    return 'data/' + (year === CURRENT || SHARED_FILES.indexOf(name) >= 0 ? '' : 'archiv/' + year + '/') + name + '.json';
  }
  /* Setzt ?saison= in einen Link der eigenen Seite, vor die Sprungmarke. Andere Links bleiben, wie sie
     sind, auch News-Artikel, denn dort steht das Jahr schon in der Sprungmarke. */
  function withSeason(url, year){
    if(/#\d{4}-/.test(url)) return url;
    var m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(url);
    if(!m || /^[a-z]+:|^\/\//i.test(url) || !isSeasonPage(m[1])) return url;
    var q = new URLSearchParams(m[2] || '');
    if(q.has('saison')) return url;
    /* Von Hand angehängt, damit ?mein nicht zu ?mein= wird */
    return m[1] + (m[2] && m[2].length > 1 ? m[2] + '&' : '?') + 'saison=' + year + (m[3] || '');
  }
  /* Innerhalb einer alten Saison führen alle Links dort weiter */
  function link(url){ return archived ? withSeason(url, view) : url; }

  global.PlaybookConfig = {
    current: CURRENT, view: view, archived: archived, years: years, seasons: SEASONS, season: SEASONS[view],
    beforeDraft: beforeDraft, last: years[1] || null, file: file, link: link, withSeason: withSeason, sharedFiles: SHARED_FILES
  };

  if(!archived) return;
  /* data-current: Links, die bewusst zurück zur laufenden Saison führen (Menü, Hinweis oben) */
  ['pointerdown', 'click'].forEach(function(type){
    global.document.addEventListener(type, function(e){
      var a = e.target.closest && e.target.closest('a[href]');
      if(!a || a.closest('[data-current]')) return;
      var href = a.getAttribute('href');
      if(href.charAt(0) !== '#') a.setAttribute('href', link(href));
    }, true);
  });
})(typeof window !== 'undefined' ? window : globalThis);
