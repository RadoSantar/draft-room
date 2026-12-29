// Fantasy Playbook – minimaler Service Worker, nur damit der Browser die Seite als App installierbar anbietet.
// Cacht bewusst nichts (Liga-Daten aktualisieren sich laufend) – jede Anfrage geht direkt ans Netzwerk.
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ self.clients.claim(); });
self.addEventListener('fetch', function(e){ e.respondWith(fetch(e.request)); });

// Benachrichtigungen (siehe push.js). Der Inhalt kommt fertig formuliert von scripts/send-push.mjs.
self.addEventListener('push', function(e){
  var msg = {};
  try { msg = e.data.json(); } catch(err){}
  e.waitUntil(self.registration.showNotification(msg.title || 'Fantasy Playbook', {
    body: msg.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: msg.tag,
    lang: 'de-CH',
    data: { url: msg.url || 'start.html' }
  }));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || 'start.html', self.registration.scope);
  e.waitUntil(self.clients.openWindow(url.href));
});
