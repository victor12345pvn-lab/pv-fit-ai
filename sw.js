/* PV FIT AI — service worker: abre offline e atualiza sozinho quando há internet. */
const CACHE = 'pvfit-v13';
const ASSETS = ['./', './index.html', './config.js', './manifest.webmanifest', './css/app.v13.css', './js/data.v13.js', './js/engine.v13.js', './js/ui.v13.js', './js/store.v13.js', './js/app.v13.js', './js/health.v13.js', './js/app2.v13.js', './js/extra.v13.js', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './js/vendor/supabase-2.120.0.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) { if ('focus' in c) { c.navigate && c.navigate(url).catch(() => {}); return c.focus(); } } return self.clients.openWindow ? self.clients.openWindow(url) : null; }));
});
