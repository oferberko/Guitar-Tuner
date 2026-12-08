const CACHE = 'tuner-v10';
const FILES = ['./', 'index.html', 'manifest.json', 'apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'img/neutral.jpg', 'img/low.jpg', 'img/high.jpg', 'img/ok.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  // Let the browser fetch icons directly (Add to Home Screen reads them)
  if (e.request.method !== 'GET' || /\.png(\?|$)|version\.json/.test(e.request.url)) return;
  // 'no-cache' makes the browser re-check with the server instead of using its HTTP cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request)));
});
