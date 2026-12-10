/*
 * ManaGYM sul telefono – service worker. Tiene solo il "guscio" (pagina di avvio, manifest, icone)
 * per aprire l'app anche senza rete. Il codice dell'app (pacchetto) e i dati NON passano di qui:
 * li gestisce il file di avvio come sul computer, quindi gli aggiornamenti arrivano col pacchetto.
 * Le chiamate allo script Google (altro dominio) non vengono toccate.
 */
var CACHE = 'managym-guscio-1';
var GUSCIO = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(GUSCIO); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('managym-guscio-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // la pagina: prima la rete (se c'è una versione nuova del guscio la prende), senza rete quella salvata
  if (req.mode === 'navigate') {
    ev.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', copy); }); }
      return r;
    }).catch(function () { return caches.match('index.html').then(function (r) { return r || caches.match('./'); }); }));
    return;
  }
  // icone e manifest: quelli salvati, altrimenti dalla rete
  ev.respondWith(caches.match(req, { ignoreSearch: true }).then(function (r) { return r || fetch(req); }));
});
