/* Fantasy Playbook – Benachrichtigungen aufs Handy (Web Push). Ein- und ausgeschaltet auf profil.html,
   Anzeige in sw.js, Versand durch scripts/send-push.mjs, Speicher siehe supabase/push.sql.
   PUBLIC_KEY gehört zum GitHub-Secret PUSH_PRIVATE_KEY; wird eines getauscht, muss das andere mit. */
(function(global){
  var PUBLIC_KEY = 'BCnlj_xl8nJnMRXto7S3OrDdq1N7MimNL2woojgie4P_6xew-rACEyE4x5VAgY363YHr0U2ED7AtKu2KxA3ywtg';
  var TOPICS_KEY = 'draftroom-push-topics';
  var STAMP_KEY = 'draftroom-push-stamp';
  var REFRESH_MS = 3 * 24 * 3600 * 1000;

  function isIos(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  /* 'ok', 'denied' (im Browser gesperrt), 'ios-install' (iPhone erst als App installieren) oder 'unsupported' */
  function status(){
    var can = 'serviceWorker' in navigator && 'PushManager' in global && 'Notification' in global;
    if(!can) return isIos() ? 'ios-install' : 'unsupported';
    if(!global.DraftRoomSync || !global.DraftRoomSync.rpc || !global.DraftRoomSync.isConfigured()) return 'unsupported';
    return Notification.permission === 'denied' ? 'denied' : 'ok';
  }
  function storedTopics(){
    try { return JSON.parse(localStorage.getItem(TOPICS_KEY)) || []; } catch(e){ return []; }
  }
  function getTopics(){
    return status() === 'ok' && Notification.permission === 'granted' ? storedTopics() : [];
  }
  function store(topics, stamp){
    try {
      if(topics.length){
        localStorage.setItem(TOPICS_KEY, JSON.stringify(topics));
        localStorage.setItem(STAMP_KEY, JSON.stringify(stamp));
      } else {
        localStorage.removeItem(TOPICS_KEY);
        localStorage.removeItem(STAMP_KEY);
      }
    } catch(e){}
  }
  function keyBytes(){
    var raw = atob(PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, function(c){ return c.charCodeAt(0); });
  }
  function team(){ return global.DraftRoomSync.getName(); }

  async function register(topics){
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if(!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes() });
    var keys = sub.toJSON().keys;
    await global.DraftRoomSync.rpc('push_subscribe', {
      p_endpoint: sub.endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_team: team(), p_topics: topics,
      p_site: global.location.hostname === 'radosantar.github.io' ? 'live' : 'test'
    });
    store(topics, { team: team(), at: Date.now() });
  }

  /* Muss direkt aus einem Antippen heraus aufgerufen werden, sonst zeigt der Browser die Erlaubnis-Frage
     nicht. Wirft 'not-granted', wenn sie abgelehnt oder weggetippt wird. */
  async function setTopics(topics){
    if(topics.length){
      var isNew = !getTopics().length;
      if(await Notification.requestPermission() !== 'granted') throw new Error('not-granted');
      await register(topics);
      if(isNew){
        var reg = await navigator.serviceWorker.ready;
        await reg.showNotification('Benachrichtigungen sind an', {
          body: 'So sieht es aus, wenn es etwas Neues gibt.', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'welcome'
        });
      }
      return;
    }
    var sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if(sub){
      await global.DraftRoomSync.rpc('push_unsubscribe', { p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
    store([]);
  }

  /* Hält die Anmeldung aktuell: anderes Team gewählt, oder der Browser hat die Adresse erneuert. */
  async function refresh(){
    var topics = getTopics();
    if(!topics.length) return;
    var stamp = {};
    try { stamp = JSON.parse(localStorage.getItem(STAMP_KEY)) || {}; } catch(e){}
    if(stamp.team === team() && Date.now() - stamp.at < REFRESH_MS) return;
    await register(topics);
  }

  global.DraftRoomPush = { status: status, getTopics: getTopics, setTopics: setTopics, refresh: refresh };
})(window);
