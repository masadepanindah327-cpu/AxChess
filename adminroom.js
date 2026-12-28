// Room khusus admin: kelola turnamen dan pengumuman, coba fitur. Semua aksi tulis diperiksa lagi di server.
import { isAdmin, adminRpc } from './auth.js';
import { list, tahap } from './tournaments.js';
import { play, confetti } from './fx.js';
import { piece } from './board.js';
import { PERANGKAT, device } from './device.js';
import { BIDAK, setPieces } from './themes.js';
import { GELAR, lencana } from './gelar.js';
import { terapkanMusim, muatMusimServer, kembangApi } from './musim.js';
import { tambahKoin, dompet } from './koin.js';

const ANGKA = { akun_google: 'Akun Google', akun_tamu: 'Akun tamu', game_total: 'Total game', game_24jam: 'Game 24 jam', sedang_main: 'Sedang main', ruang_tunggu: 'Ruang menunggu', diblokir: 'Diblokir', laporan: 'Laporan' };
const MUSIM = [['auto', 'Ikut tanggal'], ['natal', 'Natal'], ['baru', 'Tahun Baru'], ['mati', 'Tanpa tema']];

const UJI = ['move', 'capture', 'check', 'castle', 'promote', 'start', 'win', 'lose', 'draw', 'tick', 'correct', 'wrong', 'streak', 'illegal'];
const BARU = ['Tema Natal dan Tahun Baru', 'Tanding ulang, reaksi, riwayat game, tautan putar ulang', 'Peringkat, grafik Elo, pohon streak, toko, nonton turnamen', 'Lencana gelar, maskot loading, tampilan baru', 'Teman: cari, tambah, dan tantang', 'Mabar pakai kode ruang', 'Seret bidak di komputer diperbaiki, ketik langkah, ukuran papan', 'Konfirmasi langkah, mode fokus, getar, salin PGN', 'Turnamen buatan admin dengan hadiah', 'Set bidak, warna papan, dan warna aplikasi baru', 'Tampilan khusus per perangkat', '5.000 puzzle Lichess per hari'];
const local = value => { const d = new Date(value - value.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

export function adminRoom({ $, settings, applySettings }) {
  let alive = true;
  $('#view').innerHTML = '<h1>Room admin</h1><p class="status" role="status">Memeriksa hak admin...</p>';
  isAdmin().then(ok => {
    if (!alive) return;
    if (!ok) { $('.status').textContent = ok === null ? 'Belum bisa memeriksa. Cek internet lalu buka lagi.' : 'Ruangan ini khusus admin.'; return; }
    build();
  });

  function build() {
    $('#view').innerHTML = `<h1>Room admin</h1><p class="status" role="status"></p>
      <details open><summary>Statistik server</summary><dl class="stats" id="angka"></dl><div class="row"><button id="hitung">Segarkan</button></div></details>
      <details><summary>Tema musiman</summary>
        <label class="field">Untuk semua orang <select id="musim-semua">${MUSIM.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <label class="field">Coba di HP ini saja <select id="musim-uji"><option value="">Ikut server</option>${MUSIM.slice(1).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <div class="row"><button id="api">Kembang api</button></div></details>
      <details><summary>Koin (perangkat ini)</summary><p id="koin-admin"></p><div class="row"><button id="koin-tambah">Tambah 500 koin</button></div></details>
      <details open><summary>Buat turnamen</summary>
        <label class="field">Nama <input id="t-name" maxlength="60" placeholder="Piala AxChess"></label>
        <label class="field">Hadiah <input id="t-prize" maxlength="200" placeholder="Gelar AxFM"></label>
        <label class="field">Jam per pemain <select id="t-min"><option value="3">3 menit</option><option value="5" selected>5 menit</option><option value="10">10 menit</option></select></label>
        <label class="field">Mulai <input id="t-start" type="datetime-local"></label>
        <label class="field">Selesai <input id="t-end" type="datetime-local"></label>
        <div class="row"><button id="t-make">Buat turnamen</button></div>
        <ul id="t-list" class="plain"></ul></details>
      <details><summary>Pengumuman di beranda</summary>
        <textarea id="notice" maxlength="300" rows="3" aria-label="Isi pengumuman"></textarea>
        <div class="row"><button id="announce">Tayangkan</button><button id="unannounce">Hapus pengumuman</button></div></details>
      <details><summary>Tes suara dan efek</summary>
        <div class="grid">${UJI.map(n => `<button data-sound="${n}">${n}</button>`).join('')}</div>
        <div class="row"><button id="party">Konfeti</button><button id="dialog">Dialog menang</button></div></details>
      <details><summary>Tes set bidak</summary>${BIDAK.map(([v, t]) => `<button class="set-try" data-set="${v}">${t}</button>`).join(' ')}
        <div class="preview set">${['wk', 'wq', 'wr', 'bn', 'bb', 'bp'].map((p, i) => `<span class="sq ${i % 2 ? 'dark' : ''}">${piece({ color: p[0], type: p[1] })}</span>`).join('')}</div></details>
      <details><summary>Lencana gelar</summary><p>${Object.keys(GELAR).map(lencana).join(' ')}</p></details>
      <details><summary>Tes tampilan perangkat</summary>
        <label class="field">Menyamar sebagai <select id="fake"><option value="">Asli</option>${Object.entries(PERANGKAT).map(([v, [t]]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <p class="muted">Sekarang: ${PERANGKAT[device()][0]}. Hanya berlaku di HP ini.</p></details>
      <details><summary>Update terbaru</summary><ul>${BARU.map(x => `<li>${x}</li>`).join('')}</ul>
        <div class="row"><button id="wipe">Bersihkan cache dan muat ulang</button></div></details>`;
    const say = text => { $('.status').textContent = text; window.scrollTo(0, 0); };
    const run = async (fn, args, done) => {
      try { await adminRpc(fn, args); say('Selesai.'); done?.(); }
      catch (e) { say(e.message); }
    };
    const tournaments = async () => {
      const rows = await list();
      if (!alive) return;
      $('#t-list').replaceChildren(...rows.map(t => {
        const li = document.createElement('li');
        li.innerHTML = '<span></span><div class="row"><button class="end">Akhiri</button><button class="del">Hapus</button></div>';
        li.querySelector('span').textContent = `${t.name} | ${tahap(t)} | ${t.prize}`;
        li.querySelector('.end').hidden = tahap(t) !== 'jalan';
        li.querySelector('.end').onclick = () => { if (confirm(`Akhiri ${t.name} sekarang?`)) run('admin_turnamen_akhiri', { tid: t.id }, tournaments); };
        li.querySelector('.del').onclick = () => { if (confirm(`Hapus ${t.name}? Klasemennya hilang dan tidak bisa dikembalikan.`)) run('admin_turnamen_hapus', { tid: t.id }, tournaments); };
        return li;
      }));
    };
    $('#t-start').value = local(new Date());
    $('#t-end').value = local(new Date(Date.now() + 3600000));
    $('#t-make').onclick = () => {
      const nama = $('#t-name').value.trim(), hadiah = $('#t-prize').value.trim(), mulai = new Date($('#t-start').value), selesai = new Date($('#t-end').value);
      if (nama.length < 3 || !hadiah) return say('Isi nama (minimal 3 huruf) dan hadiah.');
      if (!(selesai > mulai)) return say('Waktu selesai harus setelah waktu mulai.');
      run('admin_turnamen_buat', { nama, hadiah, menit: Number($('#t-min').value), mulai: mulai.toISOString(), selesai: selesai.toISOString() }, tournaments);
    };
    $('#announce').onclick = () => run('admin_umumkan', { pesan: $('#notice').value.trim() });
    $('#unannounce').onclick = () => run('admin_umumkan', { pesan: '' }, () => { $('#notice').value = ''; });
    document.querySelectorAll('[data-sound]').forEach(b => { b.onclick = () => play(b.dataset.sound, { ...settings, sound: true }); });
    document.querySelectorAll('.set-try').forEach(b => { b.onclick = () => { settings.bidak = b.dataset.set; setPieces(settings.bidak); applySettings(); }; });
    $('#party').onclick = () => confetti({ ...settings, hp: 'sedang' });
    $('#dialog').onclick = () => { const d = document.querySelector('#over'); d.dataset.result = 'menang'; d.querySelector('h2').textContent = 'Menang!'; d.querySelector('p').textContent = 'Ini hanya tes.'; d.querySelector('#over-again').hidden = true; d.querySelector('#over-review').onclick = () => d.close(); d.showModal(); };
    try { $('#fake').value = localStorage.getItem('ax-uji-device') || ''; } catch { /* diblokir */ }
    $('#fake').onchange = e => { try { e.target.value ? localStorage.setItem('ax-uji-device', e.target.value) : localStorage.removeItem('ax-uji-device'); } catch { /* diblokir */ } applySettings(); };
    $('#wipe').onclick = async () => { for (const key of await caches.keys()) await caches.delete(key); location.reload(); };
    tournaments().catch(e => say(e.message));
    const statistik = async () => {
      const angka = await adminRpc('admin_statistik', {});
      if (!alive) return;
      $('#angka').replaceChildren(...Object.entries(ANGKA).map(([k, t]) => {
        const box = document.createElement('div');
        box.append(Object.assign(document.createElement('dt'), { textContent: t }), Object.assign(document.createElement('dd'), { textContent: angka[k] }));
        return box;
      }));
    };
    $('#hitung').onclick = () => statistik().catch(e => say(e.message));
    statistik().catch(e => say(e.message));
    $('#musim-semua').value = (() => { try { return localStorage.getItem('ax-musim-server') || 'auto'; } catch { return 'auto'; } })();
    $('#musim-semua').onchange = e => run('admin_musim', { nama: e.target.value }, muatMusimServer);
    try { $('#musim-uji').value = localStorage.getItem('ax-uji-musim') || ''; } catch { /* diblokir */ }
    $('#musim-uji').onchange = e => { try { e.target.value ? localStorage.setItem('ax-uji-musim', e.target.value) : localStorage.removeItem('ax-uji-musim'); } catch { /* diblokir */ } terapkanMusim(); };
    $('#api').onclick = () => { for (let i = 0; i < 4; i++) setTimeout(kembangApi, i * 250); };
    const saldo = () => { $('#koin-admin').textContent = `Saldo ${dompet().koin} koin`; };
    $('#koin-tambah').onclick = () => { tambahKoin(500); saldo(); };
    saldo();
  }
  return () => { alive = false; };
}
