/* Network first, so updates and fresh events show immediately; cache is the offline fallback. */
var CACHE = 'datenight-v3';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', 'index.html', 'css/styles.css', 'js/config.js', 'js/data.js', 'js/data-more.js', 'js/data-unique.js', 'js/photos.js', 'data/queries.json', 'js/places.js', 'js/store.js', 'js/live.js', 'js/app.js', 'data/events.json', 'data/photos.json']); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('datenight-') === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  var key = url.origin + url.pathname;
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
    return res;
  }).catch(function () { return caches.match(key); }));
});
