/* Fantasy Playbook – Liga-Termine: eine Liste für Seite, Kalender-Knöpfe und Kalender-Abo.
   Läuft im Browser (kalender.html, start.html) und in Node (scripts/build-calendar.mjs, schreibt data/liga.ics).
   Es stehen nur Termine drin, die feststehen: die Spieltage und, sobald eingetragen, der Draft. */
(function(global){
  function pad(n){ return String(n).padStart(2, '0'); }
  /* '31.12.2026–04.01.2027' oder '17.12.–21.12.2026' als ['20261231', '20270104'] */
  function rangeDays(range){
    var p = range.split('–').map(function(x){ return x.split('.').filter(Boolean); });
    var year = p[1][2];
    return [(p[0][2] || year) + p[0][1] + p[0][0], year + p[1][1] + p[1][0]];
  }
  function nextDay(ymd){
    var d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6) + 1));
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
  }
  function stamp(d){ return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z'; }

  /* -> [{ id, title, text, days: ['JJJJMMTT', 'JJJJMMTT'] (letzter Tag inklusive) oder at: Date }] */
  function events(weekDates, seasonEvents, scoreboard){
    var games = {};
    (scoreboard || []).forEach(function(w){ games[w.week] = w.games || []; });
    var season = rangeDays(weekDates[1])[0].slice(0, 4);
    var list = Object.keys(weekDates).map(Number).sort(function(a, b){ return a - b; }).map(function(w){
      var pairs = (games[w] || []).filter(function(g){ return g.homeName && g.awayName; });
      var top = pairs.filter(function(g){ return g.playoffTier === 'WINNERS_BRACKET'; });
      var title = 'Fantasy Woche ' + w;
      if(w === 16) title += ': Halbfinals';
      if(w === 17) title = 'Fantasy-Finale' + (top.length === 1 ? ': ' + top[0].homeName + ' – ' + top[0].awayName : '');
      return { id: season + '-woche-' + w, title: title, days: rangeDays(weekDates[w]), text: pairs.map(function(g){ return g.homeName + ' – ' + g.awayName; }).join('\n') };
    });
    if(seasonEvents.draft) list.push({ id: seasonEvents.draftYear + '-draft', title: 'Fantasy-Draft ' + seasonEvents.draftYear, at: new Date(seasonEvents.draft), text: 'Draft der Swiss League' });
    return list;
  }

  /* iCalendar (RFC 5545): Sonderzeichen maskieren, Zeilen nach höchstens 75 Bytes umbrechen */
  function esc(s){ return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function fold(line){
    var out = '', bytes = 0;
    Array.from(line).forEach(function(ch){
      var c = ch.codePointAt(0), n = c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
      if(bytes + n > 74){ out += '\r\n '; bytes = 1; }
      out += ch; bytes += n;
    });
    return out;
  }
  function ics(list){
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fantasy Playbook//Swiss League//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Fantasy Swiss League', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
    list.forEach(function(e){
      lines.push('BEGIN:VEVENT', 'UID:' + e.id + '@fantasy-playbook', 'DTSTAMP:' + (e.days ? e.days[0] + 'T000000Z' : stamp(e.at)));
      if(e.days) lines.push('DTSTART;VALUE=DATE:' + e.days[0], 'DTEND;VALUE=DATE:' + nextDay(e.days[1]));
      else lines.push('DTSTART:' + stamp(e.at));
      lines.push('SUMMARY:' + esc(e.title));
      if(e.text) lines.push('DESCRIPTION:' + esc(e.text));
      lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function googleUrl(e){
    var dates = e.days ? e.days[0] + '/' + nextDay(e.days[1]) : stamp(e.at) + '/' + stamp(e.at);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + dates + '&details=' + encodeURIComponent(e.text || '');
  }
  /* Knopf je Termin: Android und Computer öffnen Google Kalender, das iPhone bekommt die Kalender-Datei */
  function buttonHtml(e, label){
    var ios = global.DraftRoomShared.deviceKind() === 'ios';
    var href = ios ? 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics([e])) : googleUrl(e);
    return '<a class="btn cal-btn" href="' + href.replace(/&/g, '&amp;') + '"' + (ios ? ' download="' + e.id + '.ics"' : ' target="_blank" rel="noopener"') + '>' + (label || 'In Kalender eintragen') + '</a>';
  }

  global.PlaybookCalendar = { events: events, ics: ics, buttonHtml: buttonHtml };
})(typeof window === 'undefined' ? globalThis : window);
