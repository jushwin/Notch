// Notch offline support: keeps the app shell on the phone so it opens in the gym without signal.
// Bump VERSION whenever index.html changes so phones pick up the new version.
var VERSION = 'notch-v34';
// Exercise pictures live in their own cache so an app update doesn't make the phone download them again.
// Bump IMGC only when a picture is replaced under the same file name.
var IMGC = 'notch-img-1';
var SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== IMGC; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  // Pages: try the network first so updates arrive, fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put('/index.html', copy); }); return res;
    }).catch(function () { return caches.match('/index.html'); }));
    return;
  }
  // Everything else (pictures, icons, fonts): saved copy first, then the network, saving what it fetches.
  var store = new URL(req.url).pathname.indexOf('/img/') === 0 ? IMGC : VERSION;
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok || res.type === 'opaque') { var copy = res.clone(); caches.open(store).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
