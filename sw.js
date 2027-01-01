/* CallFundi service worker: lets the app install and open quickly.
 * Change VERSION whenever you upload new files, so phones fetch the update. */
var VERSION = 'itafundi-v130';
var FILES = ['./', 'index.html', 'request.html', 'join.html', 'privacy.html', 'terms.html', 'partner.html', 'partner-apply.html', 'fundi.html',
  'track.html', 'job.html', 'partner.js', 'fundi.js', 'import.js', 'track.js', 'job.js', 'stats.js',
  'styles.css', 'app.js', 'kenya-locations.js', 'estates.js', 'hire.html', 'hire.js', 'equipment.js', 'connect.js', 'logo.svg', 'icon-192.png', 'manifest.json'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Network first (always fresh when online), cache when offline. Form submissions are never cached.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); return res;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
