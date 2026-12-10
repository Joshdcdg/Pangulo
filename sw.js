// Offline support: the whole game is cached on first visit, then served from the cache.
// Bump VERSION whenever any game file changes so players get the update.
const VERSION = 'pangulo-v8';
const FILES = ['./', 'index.html', 'style.css', 'maps.js', 'prov.js', 'data.js', 'engine.js', 'events.js', 'events2.js', 'ui.js', 'features.js', 'features2.js', 'features3.js', 'features4.js', 'features5.js', 'features6.js', 'features7.js', 'pwa.js',
  'manifest.webmanifest', 'fonts/fonts.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  'fonts/Archivo-latin-2.woff2', 'fonts/Archivo-latin-ext-1.woff2', 'fonts/Archivo-vietnamese-0.woff2', 'fonts/SourceSans3-latin-5.woff2', 'fonts/SourceSans3-latin-ext-4.woff2', 'fonts/SourceSans3-vietnamese-3.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Network first for pages and scripts (so updates arrive when online), cache as fallback offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
