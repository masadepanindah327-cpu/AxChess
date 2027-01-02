// Statistik pribadi dan cadangan data. Semua dibaca dari penyimpanan perangkat ini.
import { Chess } from './vendor/chess.js';

// Hanya data permainan. Sesi login sengaja tidak ikut supaya berkas cadangan aman disimpan.
const KUNCI = ['ax-arsip', 'ax-koin', 'ax-profile', 'ax-settings', 'ax-gaya', 'ax-misi', 'ax-peta', 'ax-rating', 'ax-daily', 'ax-koor', 'ax-rush', 'ax-nyawa', 'ax-mode-elo', 'ax-tier', 'ax-botclock', 'ax-id', 'ax-vip', 'ax-resolusi', 'ax-lanjut'];
const ambil = k => { try { return localStorage.getItem(k); } catch { return null; } };

export function hitung(arsip) {
  const s = { total: arsip.length, menang: 0, kalah: 0, remis: 0, beruntun: 0, terbaik: 0, langkah: 0, awal: [] };
  const awal = new Map();
  let jalan = 0, masihSekarang = true;
  for (const r of arsip) { // terbaru dulu
    if (['menang', 'kalah', 'remis'].includes(r.hasil)) s[r.hasil]++;
    jalan = r.hasil === 'menang' ? jalan + 1 : 0;
    s.terbaik = Math.max(s.terbaik, jalan);
    if (masihSekarang && r.hasil === 'menang') s.beruntun++; else masihSekarang = false;
    try {
      const g = new Chess();
      g.loadPgn(String(r.pgn));
      const h = g.history();
      s.langkah += Math.ceil(h.length / 2);
      if (h.length > 1) { const k = `1. ${h[0]} ${h[1]}`; awal.set(k, (awal.get(k) || 0) + 1); }
    } catch { /* catatan rusak */ }
  }
  s.awal = [...awal].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return s;
}

export function statistik({ $ }) {
  let arsip = [];
  try { const x = JSON.parse(ambil('ax-arsip')); if (Array.isArray(x)) arsip = x.filter(Boolean); } catch { /* kosong */ }
  const s = hitung(arsip);
  if (!s.total) { $('#view').innerHTML = '<h1>Statistik saya</h1><p class="muted">Belum ada data. Selesaikan satu game lawan bot dulu.</p><a class="card" href="#/bot"><span><b>Pilih lawan</b></span></a>'; return; }
  const kotak = list => `<dl class="stats">${list.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  $('#view').innerHTML = `<h1>Statistik saya</h1><p class="muted">Dari ${s.total} game lawan bot terakhir di perangkat ini (paling banyak 100).</p>
    ${kotak([['Menang', s.menang], ['Kalah', s.kalah], ['Remis', s.remis], ['Persen menang', `${Math.round(s.menang / s.total * 100)}%`]])}
    ${kotak([['Menang beruntun', s.beruntun], ['Beruntun terbaik', s.terbaik], ['Rata-rata langkah', Math.round(s.langkah / s.total)]])}
    <h2>Pembukaan paling sering</h2><ol id="awal"></ol>`;
  $('#awal').append(...s.awal.map(([k, n]) => Object.assign(document.createElement('li'), { textContent: `${k} (${n} game)` })));
}

export function buatCadangan() {
  const data = {};
  for (const k of KUNCI) { const v = ambil(k); if (v !== null) data[k] = v; }
  return JSON.stringify({ app: 'AxChess', versi: 1, dibuat: new Date().toISOString(), data });
}

// Mengembalikan jumlah data yang dipulihkan. Melempar error kalau berkasnya bukan cadangan AxChess.
export function pulihkan(teks) {
  if (teks.length > 3e6) throw new Error('Berkas terlalu besar.');
  let isi;
  try { isi = JSON.parse(teks); } catch { throw new Error('Berkas tidak bisa dibaca.'); }
  if (isi?.app !== 'AxChess' || !isi.data || typeof isi.data !== 'object') throw new Error('Ini bukan cadangan AxChess.');
  const sah = KUNCI.filter(k => typeof isi.data[k] === 'string');
  for (const k of sah) { try { JSON.parse(isi.data[k]); } catch { if (k !== 'ax-resolusi') throw new Error('Isi cadangan rusak.'); } }
  if (!sah.length) throw new Error('Cadangan kosong.');
  for (const k of sah) localStorage.setItem(k, isi.data[k]);
  return sah.length;
}

export function cadangan({ $ }) {
  $('#view').innerHTML = `<h1>Cadangan data</h1>
    <p class="muted">Koin, paket VIP, riwayat, misi, dan setelan tersimpan di perangkat ini saja. Unduh cadangannya sebelum ganti HP atau hapus data browser. Login akun tidak ikut.</p>
    <div class="row"><button type="button" id="unduh">Unduh cadangan</button></div>
    <label class="field">Pulihkan dari berkas <input type="file" id="berkas" accept=".json,application/json"></label>
    <p class="status" role="status"></p>`;
  $('#unduh').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buatCadangan()], { type: 'application/json' }));
    a.download = `axchess-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('.status').textContent = 'Berkas cadangan diunduh. Simpan di tempat aman.';
  };
  $('#berkas').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = '';
    if (!confirm('Data di perangkat ini akan diganti isi cadangan. Lanjut?')) return;
    try {
      if (f.size > 3e6) throw new Error('Berkas terlalu besar.');
      pulihkan(await f.text());
      location.reload();
    } catch (err) { $('.status').textContent = err.message; }
  };
}
