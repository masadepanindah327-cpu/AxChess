// Main tanpa internet: ambil dari jaringan dulu, cache sebagai cadangan.
const CACHE = 'axchess-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'vendor/chess.js', 'assets/pieces.svg', 'assets/logo.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
