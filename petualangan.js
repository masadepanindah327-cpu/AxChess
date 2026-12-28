// Petualangan: kalahkan bos satu per satu, makin ke atas makin kuat.
import { piece } from './board.js';
import { tambahKoin } from './koin.js';

// elo 0 = Axac, kekuatan penuh mesin.
export const BOS = [
  ['Pak Pion', 100, 'p', 'Baru belajar, masih suka salah jalan.'],
  ['Si Kuda Kecil', 200, 'n', 'Senang lompat tanpa mikir.'],
  ['Dik Gajah', 300, 'b', 'Sukanya jalan miring.'],
  ['Bu Benteng', 400, 'r', 'Sabar di belakang tembok.'],
  ['Kapten Garpu', 500, 'n', 'Awas diserang dua sekaligus.'],
  ['Nona Pin', 650, 'b', 'Suka mengunci bidakmu.'],
  ['Juragan Rokade', 800, 'r', 'Rajanya selalu aman duluan.'],
  ['Dukun Gambit', 1000, 'p', 'Rela buang pion demi serangan.'],
  ['Panglima Skak', 1200, 'q', 'Hafal banyak pembukaan.'],
  ['Profesor Akhir', 1500, 'k', 'Jago kalau bidak tinggal sedikit.'],
  ['Ratu Badai', 1900, 'q', 'Serangannya datang dari mana saja.'],
  ['Axac', 0, 'k', 'Bos terakhir. Kekuatan penuh.'],
];

export const bintang = () => {
  let data;
  try { data = JSON.parse(localStorage.getItem('ax-peta')); } catch { /* kosong */ }
  return BOS.map((_, i) => Math.min(3, Math.max(0, Math.trunc(Number(data?.[i])) || 0)));
};

// Simpan hasil menang. Mengembalikan jumlah bintang dan koin yang baru didapat.
export function menang(level, { petunjuk, mundur }) {
  const semua = bintang(), dapat = 3 - (petunjuk ? 1 : 0) - (mundur ? 1 : 0);
  const koin = semua[level] ? 0 : level === BOS.length - 1 ? 100 : 20;
  semua[level] = Math.max(semua[level], dapat);
  try { localStorage.setItem('ax-peta', JSON.stringify(semua)); } catch { /* diblokir */ }
  if (koin) tambahKoin(koin);
  return { dapat, koin };
}

export function lawanBos(level) {
  const [name, elo] = BOS[level];
  sessionStorage.removeItem('ax-start');
  sessionStorage.removeItem('ax-fen');
  sessionStorage.setItem('ax-bot', JSON.stringify({ name, elo, color: 'w', minutes: 0, level }));
}

export function petualangan({ $ }) {
  const semua = bintang(), kini = semua.findIndex(b => !b), total = semua.reduce((a, b) => a + b, 0);
  $('#view').innerHTML = `<h1>Petualangan</h1>
    <p class="muted">Kalahkan bos untuk membuka yang berikutnya. Tanpa petunjuk dan tanpa mundur dapat 3 bintang.</p>
    <p class="status">${total} dari ${BOS.length * 3} bintang</p>
    <ol class="peta">${BOS.map(([nama, elo, bidak, teks], i) => {
    const kunci = i > 0 && !semua[i - 1] && !semua[i];
    return `<li><button type="button" data-i="${i}" class="pos${i === kini ? ' kini' : ''}" ${kunci ? 'disabled' : ''}>
        <i class="ico">${piece({ color: elo ? 'w' : 'b', type: bidak })}</i>
        <span><b>${i + 1}. ${nama}</b><small>${kunci ? 'Terkunci' : teks}</small><small>${elo ? `Elo ${elo}` : 'Kekuatan penuh'}</small></span>
        <span class="bintang" role="img" aria-label="${semua[i]} dari 3 bintang">${'★'.repeat(semua[i])}<em>${'★'.repeat(3 - semua[i])}</em></span>
      </button></li>`;
  }).join('')}</ol>`;
  $('.peta').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    lawanBos(Number(b.dataset.i));
    location.hash = '#/lawan';
  };
  // Setelah layar tersusun, gulir ke bos yang sedang dikejar.
  const gulir = setTimeout(() => { if (kini > 2) $('.pos.kini')?.scrollIntoView({ block: 'center' }); }, 50);
  return () => clearTimeout(gulir);
}
