// Main tanpa internet: ambil dari jaringan dulu, cache sebagai cadangan.
const CACHE = 'axchess-v50';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'board.js', 'engine.js', 'data.js', 'fx.js', 'music.js', 'missions.js', 'extra.js', 'online.js', 'auth.js', 'privacy.html', 'terms.html', 'account.js', 'admin.js', 'puzzles.js', 'device.js', 'themes.js', 'tournaments.js', 'friends.js', 'gelar.js', 'realtime.js', 'musim.js', 'koin.js', 'arsip.js', 'peringkat.js', 'hadiah.js', 'asisten.js', 'latihan.js', 'petualangan.js', 'offline.js', 'pemutar.js', 'mode.js', 'efek.js', 'tahunbaru.js', 'gaya.js', 'profil.js', 'ramadhan.js', 'latar.js', 'sambung.js', 'menu.js', 'bingkai.js', 'datasaya.js', 'ikon.js', 'bendera.js', 'lambang.js', 'assets/fx/asap.png', 'assets/fx/bintang.png', 'assets/fx/percik.png', ...['halo', 'bagus', 'wah', 'aduh', 'gg', 'api', 'hmm', 'hore'].map(n => `assets/emoji/${n}.webp`), 'assets/huruf/chakra-petch-latin-600-normal.woff2', 'assets/huruf/chakra-petch-latin-700-normal.woff2', 'assets/huruf/pacifico-latin-400-normal.woff2', 'assets/huruf/bangers-latin-400-normal.woff2', 'assets/huruf/cinzel-latin-700-normal.woff2', 'assets/huruf/caveat-latin-700-normal.woff2', ...['move1', 'move2', 'move3', 'move4', 'capture1', 'capture2', 'capture3', 'castle', 'check', 'promote', 'start', 'win', 'lose', 'draw', 'select', 'tap', 'tick', 'correct', 'streak', 'wrong', 'illegal'].map(n => `assets/suara/${n}.mp3`), 'assets/maskot-natal.svg', 'assets/maskot-baru.svg', 'assets/maskot.svg', 'adminroom.js', 'review.js', 'openings.js', 'assets/openings.json', 'vendor/stockfish/stockfish-nnue-16-single.js', 'vendor/stockfish/stockfish-nnue-16-single.wasm', 'vendor/chess.js', 'assets/pieces.svg', 'assets/logo.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
// Buang cache versi lama supaya memori HP tidak penuh dan berkas lama tidak terpakai.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'axchess-offline' && k !== 'axchess-nnue').map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  // Jaringan mesin 40 MB tidak pernah berubah: simpan terpisah supaya tidak diunduh ulang tiap update.
  if (e.request.url.endsWith('.nnue')) return e.respondWith(caches.open('axchess-nnue').then(async c => {
    const hit = await c.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) await c.put(e.request, res.clone());
    return res;
  }));
  // Set puzzle tidak pernah berubah: ambil dari HP dulu, simpan satu set saja supaya memori hemat.
  if (e.request.url.includes('/assets/pz/')) return e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await caches.match(e.request); // termasuk paket offline
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) {
      for (const old of await c.keys()) if (old.url.includes('/assets/pz/')) await c.delete(old);
      await c.put(e.request, res.clone());
    }
    return res;
  }));
  e.respondWith(fetch(e.request).then(res => {
    // Alamat berparameter (kode login) tidak disimpan.
    if (res.status === 200 && !new URL(e.request.url).search) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    // Server sedang bermasalah: pakai salinan di HP kalau ada.
    return res.status >= 500 ? caches.match(e.request).then(hit => hit || res) : res;
  }).catch(() => caches.match(e.request)));
});
