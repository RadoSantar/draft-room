/* Fantasy Playbook – Gemeinsames der Liga: Liga-Code, Reaktionen und Abstimmungen (Supabase, supabase/liga.sql).
   Schreiben braucht den Liga-Code des eigenen Teams. Er wird einmal pro Gerät eingegeben und bleibt dort.
   Fehlt der Speicher noch, läuft die Testseite im Probebetrieb nur auf diesem Gerät, live bleibt alles ausgeblendet.
   Eingebunden vor shared.js, dessen Teilen-Knopf die Reaktionen mitbringt. */
(function(global){
  var SITE = global.location.hostname === 'radosantar.github.io' ? 'live' : 'test';
  var CODE_KEY = 'draftroom-liga-code';
  var EMOJIS = [['🔥', 'Stark'], ['😂', 'Lustig'], ['💀', 'Autsch']];

  function shared(){ return global.DraftRoomShared; }
  function esc(str){ return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---- Liga-Code: gilt nur für das Team, mit dem er eingegeben wurde ---- */
  function myCode(){
    try {
      var saved = JSON.parse(localStorage.getItem(CODE_KEY));
      return saved && saved.team === shared().getMyTeam() ? saved.code : '';
    } catch(e){ return ''; }
  }
  function setCode(team, code){
    try { if(code) localStorage.setItem(CODE_KEY, JSON.stringify({ team: team, code: code })); else localStorage.removeItem(CODE_KEY); } catch(e){}
  }

  /* ---- Probebetrieb: dieselben Funktionen wie in supabase/liga.sql, gespeichert nur auf diesem Gerät ---- */
  var DEMO_KEY = 'draftroom-liga-probe', demo = false, demoMemory = null;
  function demoData(){
    if(!demoMemory){
      try { demoMemory = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch(e){}
      demoMemory = demoMemory || { reactions: [], polls: [{
        id: 'beispiel', question: 'Wann machen wir den Draft 2027?', options: ['Fr, 27. August, 20 Uhr', 'Sa, 28. August, 17 Uhr', 'So, 29. August, 17 Uhr'], multi: true,
        closes_at: null, open: true, created_by: 'Buhaaner',
        votes: { 'Buhaaner': [0, 1], 'Run CMC': [1], 'Hopp Schwiiz': [1, 2], 'Zurich City Ravens': [2] }
      }] };
    }
    demoMemory.polls.forEach(function(p){ p.open = !p.closes_at || new Date(p.closes_at) > new Date(); });
    return demoMemory;
  }
  function demoRpc(fn, a){
    var d = demoData(), poll = d.polls.filter(function(p){ return p.id === a.p_poll; })[0], result = null;
    if(fn === 'liga_reactions_list') result = d.reactions;
    if(fn === 'liga_polls_list') result = d.polls;
    if(fn === 'liga_react'){
      d.reactions = d.reactions.filter(function(r){ return r[0] !== a.p_item || r[1] !== a.p_team; });
      if(a.p_emoji) d.reactions.push([a.p_item, a.p_team, a.p_emoji]);
    }
    if(fn === 'liga_poll_create') d.polls.unshift({ id: 'p' + Date.now(), question: a.p_question, options: a.p_options, multi: a.p_multi, closes_at: a.p_closes_at, open: true, created_by: a.p_team, votes: {} });
    if(fn === 'liga_poll_vote'){ if(a.p_choices.length) poll.votes[a.p_team] = a.p_choices; else delete poll.votes[a.p_team]; }
    if(fn === 'liga_poll_end'){
      if(Object.keys(poll.votes).some(function(t){ return t !== a.p_team; })) poll.closes_at = new Date().toISOString();
      else d.polls = d.polls.filter(function(p){ return p !== poll; });
    }
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch(e){}
    return JSON.parse(JSON.stringify(result));
  }

  /* ---- Aufrufe: read() für alle, write() mit Team und Code ---- */
  function call(fn, args){
    if(demo) return Promise.resolve(demoRpc(fn, args));
    var sync = global.DraftRoomSync;
    if(!sync || !sync.rpc) return Promise.reject(new Error('not-configured'));
    return sync.rpc(fn, args).catch(function(e){
      /* PGRST202: Funktion gibt es nicht, liga.sql ist also noch nicht ausgeführt */
      if(SITE !== 'test' || !e || e.code !== 'PGRST202') throw e;
      demo = true;
      return demoRpc(fn, args);
    });
  }
  function read(fn, args){ return call(fn, Object.assign({ p_site: SITE }, args)); }
  function isMember(){ return !!shared().getMyTeam() && (demo || !!myCode()); }
  /* Fragt bei Bedarf nach dem Code. Bricht mit Error('abgebrochen') ab, wenn niemand einen eingibt. */
  function write(fn, args){
    return (isMember() ? Promise.resolve(true) : askCode()).then(function(ok){
      if(!ok) throw new Error('abgebrochen');
      return read(fn, Object.assign({ p_team: shared().getMyTeam(), p_code: myCode() }, args));
    }).catch(function(e){
      if(/liga-code/.test(e && e.message)) setCode('', '');
      throw e;
    });
  }
  function errorText(e){
    var m = (e && e.message) || '';
    if(m === 'abgebrochen') return '';
    if(/liga-code/.test(m)) return 'Dein Liga-Code stimmt nicht mehr. Bitte nochmals versuchen und neu eingeben.';
    if(/beendet/.test(m)) return 'Diese Abstimmung ist schon beendet.';
    if(/zu viele/.test(m)) return 'Es laufen schon zu viele Abstimmungen.';
    return 'Das hat nicht geklappt. Bitte versuche es nochmals.';
  }

  /* ---- Fenster für den Liga-Code. Liefert true, sobald der Code stimmt, false bei Abbruch. ---- */
  function askCode(){
    var team = shared().getMyTeam();
    return new Promise(function(done){
      var dlg = document.createElement('dialog');
      dlg.className = 'liga-dialog';
      dlg.setAttribute('aria-labelledby', 'ligaDialogHead');
      dlg.innerHTML = '<form method="dialog"><h3 id="ligaDialogHead">' + (team ? 'Dein Liga-Code' : 'Zuerst dein Team') + '</h3>' +
        (team ? '<p>Damit niemand für andere abstimmt, gibst du einmal den Code von <b>' + esc(team) + '</b> ein. Du bekommst ihn von Andi.</p>' +
          '<label for="ligaCodeInput">Liga-Code</label><input id="ligaCodeInput" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" required>' +
          '<p class="liga-error" role="alert"></p>' : '<p>Wähle im Profil dein Team. Danach kannst du reagieren und abstimmen.</p>') +
        '<div class="liga-dialog-actions"><button type="button" class="liga-btn" data-cancel>Abbrechen</button>' +
        (team ? '<button type="submit" class="liga-btn is-main">Bestätigen</button>' : '<a class="liga-btn is-main" href="profil.html">Zum Profil</a>') + '</div></form>';
      document.body.appendChild(dlg);
      var ok = false;
      dlg.addEventListener('close', function(){ dlg.remove(); done(ok); });
      dlg.querySelector('[data-cancel]').addEventListener('click', function(){ dlg.close(); });
      dlg.querySelector('form').addEventListener('submit', function(e){
        e.preventDefault();
        var input = dlg.querySelector('input'), error = dlg.querySelector('.liga-error'), submit = dlg.querySelector('[type=submit]');
        /* Codes bestehen nur aus 0-9 und A-F, ein O ist also immer eine Null */
        var code = input.value.toUpperCase().replace(/O/g, '0').replace(/[^0-9A-F]/g, '');
        submit.disabled = true;
        error.textContent = '';
        call('liga_login', { p_team: team, p_code: code }).then(function(valid){
          if(demo) valid = true;
          if(!valid){ error.textContent = 'Dieser Code gehört nicht zu ' + team + '.'; return; }
          setCode(team, code);
          ok = true;
          dlg.close();
        }).catch(function(){ error.textContent = 'Keine Verbindung. Bitte versuche es nochmals.'; })
          .then(function(){ submit.disabled = false; });
      });
      dlg.showModal();
    });
  }

  /* ---- Reaktionen: stehen in der Zeile des Teilen-Knopfs, Schlüssel ist dessen Sprungziel ---- */
  var reactions = null; /* { item: { team: emoji } }, null solange nicht geladen */
  function itemOf(url){
    var m = String(url).match(/#((?:game-recap|week-recap|season-recap|tx-item|tx-col)-[A-Za-z0-9-]+)$/);
    return m ? (shared().SEASON_EVENTS.draftYear - 1) + '-' + m[1] : '';
  }
  function reactInner(item){
    var who = (reactions && reactions[item]) || {}, me = shared().getMyTeam();
    var names = Object.keys(who);
    return '<span class="react-btns">' + EMOJIS.map(function(e){
      var n = names.filter(function(t){ return who[t] === e[0]; }).length, on = who[me] === e[0];
      return '<button type="button" class="react-btn' + (on ? ' is-on' : '') + '" data-emoji="' + e[0] + '" aria-pressed="' + on + '" aria-label="' + e[1] + ', ' + n + '"><span aria-hidden="true">' + e[0] + '</span><span class="react-n" aria-hidden="true">' + (n || '') + '</span></button>';
    }).join('') + '</span><span class="react-who">' + names.map(function(t){ return esc(t) + ' ' + who[t]; }).join(' · ') + '</span>';
  }
  function reactionsHtml(url){
    var item = itemOf(url);
    return item ? '<span class="react" role="group" aria-label="Reaktionen" data-react-item="' + item + '"' + (reactions ? '' : ' hidden') + '>' + reactInner(item) + '</span>' : '';
  }
  function paint(item){
    document.querySelectorAll('[data-react-item' + (item ? '="' + item + '"' : '') + ']').forEach(function(el){
      var focused = el.contains(document.activeElement) && document.activeElement.dataset.emoji;
      el.innerHTML = reactInner(el.dataset.reactItem);
      el.hidden = !reactions;
      if(focused) el.querySelector('[data-emoji="' + focused + '"]').focus({ preventScroll: true });
    });
  }
  function loadReactions(){
    return read('liga_reactions_list').then(function(rows){
      reactions = {};
      rows.forEach(function(r){ (reactions[r[0]] = reactions[r[0]] || {})[r[1]] = r[2]; });
      paint();
    }).catch(function(){});
  }
  var busy = {};
  document.addEventListener('click', function(e){
    var btn = e.target.closest && e.target.closest('.react-btn');
    if(!btn) return;
    e.preventDefault();
    var box = btn.closest('[data-react-item]'), item = box.dataset.reactItem;
    if(busy[item]) return;
    busy[item] = true;
    var team = shared().getMyTeam(), who = reactions[item] = reactions[item] || {}, before = who[team];
    var next = before === btn.dataset.emoji ? null : btn.dataset.emoji;
    function show(emoji){ if(emoji) who[team] = emoji; else delete who[team]; paint(item); }
    if(isMember()) show(next); /* sofort zeigen, bei einem Fehler zurücknehmen */
    write('liga_react', { p_item: item, p_emoji: next }).then(function(){ show(next); }).catch(function(err){
      if(team) show(before);
      var text = errorText(err), line = box.querySelector('.react-who');
      if(text) line.textContent = text;
    }).then(function(){ busy[item] = false; });
  });

  /* Nur Seiten mit Teilen-Knopf zeigen Reaktionen */
  document.addEventListener('DOMContentLoaded', function(){
    if(/(^|\/)(start|schedule|power-rankings)(\.html)?$/.test(global.location.pathname) || document.querySelector('[data-react-item]')) loadReactions();
  });

  global.DraftRoomLiga = {
    SITE: SITE,
    read: read,
    write: write,
    isMember: isMember,
    isDemo: function(){ return demo; },
    askCode: askCode,
    errorText: errorText,
    reactionsHtml: reactionsHtml,
    loadReactions: loadReactions
  };
})(window);
