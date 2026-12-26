// Main tanpa internet: ambil dari jaringan dulu, cache sebagai cadangan.
const CACHE = 'axchess-v12';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'board.js', 'engine.js', 'data.js', 'fx.js', 'music.js', 'missions.js', 'extra.js', 'online.js', 'assets/puzzles.json', 'review.js', 'openings.js', 'assets/openings.json', 'vendor/stockfish/stockfish-nnue-16-single.js', 'vendor/stockfish/stockfish-nnue-16-single.wasm', 'vendor/chess.js', 'assets/pieces.svg', 'assets/logo.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
