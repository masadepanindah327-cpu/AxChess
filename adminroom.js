// Room khusus admin: kelola turnamen dan pengumuman, coba fitur. Semua aksi tulis diperiksa lagi di server.
import { isAdmin, adminRpc } from './auth.js';
import { list, tahap } from './tournaments.js';
import { play, confetti } from './fx.js';
import { piece, createBoard } from './board.js';
import { Chess } from './vendor/chess.js';
import { PERANGKAT, device } from './device.js';
import { BIDAK, setPieces } from './themes.js';
import { GELAR, lencana } from './gelar.js';
import { terapkanMusim, muatMusimServer, kembangApi } from './musim.js';
import { bukaPesta, hitungDetik, tahunSambut } from './tahunbaru.js';
import { tanggalRamadhan } from './ramadhan.js';
import { tambahKoin, dompet, bukaSemua } from './koin.js';

const ANGKA = { akun_google: 'Akun Google', akun_tamu: 'Akun tamu', game_total: 'Total game', game_24jam: 'Game 24 jam', sedang_main: 'Sedang main', ruang_tunggu: 'Ruang menunggu', diblokir: 'Diblokir', laporan: 'Laporan' };
const MUSIM = [['auto', 'Ikut tanggal'], ['natal', 'Natal'], ['baru', 'Tahun Baru'], ['ramadhan', 'Ramadhan'], ['mati', 'Tanpa tema']];

const UJI = ['move', 'capture', 'check', 'castle', 'promote', 'start', 'win', 'lose', 'draw', 'tick', 'correct', 'wrong', 'streak', 'illegal'];
const BARU = ['Aset baru: papan kayu dan marmer, partikel, suara suasana rekaman, bendera, emoji 3D, lambang pencapaian', 'Huruf khusus: sapaan, hasil game, nama VIP, made by Axac', 'Tampilan baru: beranda, menu, toko, daftar lawan, setelan, tombol game', 'Statistik saya dan cadangan data (Menu)', 'Semua bot lebih kuat, level Dewa NNUE untuk alat admin', 'Tab Toko dan Menu, paket VIP pindah ke Toko, bingkai berbentuk, pohon disiram otomatis', 'Alat admin di Mode seru, langkah terbaik sekali, tambah jam, bot lemah', 'Tema Ramadhan: papan, latar lentera, misi puasa', 'Hitung mundur Ramadhan, hitung mundur 10 detik, angka tahun dari kembang api', 'Admin: riwayat dan reset pemain, deteksi farming, unduh CSV, tutup game macet', 'Pesta kembang api tengah malam, kado 2027, kartu ucapan', '36 papan baru, paket VIP Drip The Rich dan Berlian', '9 set bidak baru: 3D, tengkorak, kucing', 'Efek papan: jejak langkah, serpihan, gelombang skak; keamanan akun dan mabar diperketat', 'Roda harian, event Tahun Baru, pencapaian berhadiah koin', 'Profil pemain, ID, paket VIP, set bidak bertema, VIP dan templat pengumuman', 'Room admin baru: laporan, pemain, game berjalan, grafik', 'Petualangan, latihan skakmat dan koordinat', 'Suara ASMR, pemutar melayang, paket offline', 'Tema Natal dan Tahun Baru', 'Tanding ulang, reaksi, riwayat game, tautan putar ulang', 'Peringkat, grafik Elo, pohon streak, toko, nonton turnamen', 'Lencana gelar, maskot loading, tampilan baru', 'Teman: cari, tambah, dan tantang', 'Mabar pakai kode ruang', 'Seret bidak di komputer diperbaiki, ketik langkah, ukuran papan', 'Konfirmasi langkah, mode fokus, getar, salin PGN', 'Turnamen buatan admin dengan hadiah', 'Set bidak, warna papan, dan warna aplikasi baru', 'Tampilan khusus per perangkat', '5.000 puzzle Lichess per hari'];
const local = value => { const d = new Date(value - value.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

const TEMPLAT = [
  ['Natal', 'Selamat Natal! Coba set bidak Natal di Setelan.'],
  ['Tahun Baru', `Selamat Tahun Baru ${tahunSambut()}! Buka pesta kembang api di beranda.`],
  ['Ramadhan', 'Hitung mundur Ramadhan sudah tampil di beranda. Tanggalnya masih menunggu sidang isbat.'],
  ['Turnamen', 'Ada turnamen baru. Cek menu Turnamen.'],
  ['Perbaikan', 'Sedang ada perbaikan server. Mabar mungkin terputus sebentar.'],
];
const TAB = [['ringkasan', 'Ringkasan'], ['pemain', 'Pemain'], ['game', 'Game'], ['turnamen', 'Turnamen'], ['lainnya', 'Lainnya']];
const lalu = iso => {
  const menit = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  return menit < 60 ? `${menit} menit lalu` : menit < 1440 ? `${Math.round(menit / 60)} jam lalu` : `${Math.round(menit / 1440)} hari lalu`;
};
// Nama dan alasan berasal dari pemain: selalu dipasang sebagai teks, bukan HTML.
const buat = (tag, teks, kelas) => Object.assign(document.createElement(tag), { textContent: teks, className: kelas || '' });
const tombol = (teks, aksi, kelas) => Object.assign(buat('button', teks, kelas), { type: 'button', onclick: aksi });

export function adminRoom({ $, settings, applySettings, load }) {
  let alive = true;
  $('#view').innerHTML = '<h1>Room admin</h1><p class="status" role="status">Memeriksa hak admin...</p>';
  isAdmin().then(ok => {
    if (!alive) return;
    if (!ok) { $('.status').textContent = ok === null ? 'Belum bisa memeriksa. Cek internet lalu buka lagi.' : 'Ruangan ini khusus admin.'; return; }
    build();
  });

  function build() {
    $('#view').innerHTML = `<h1>Room admin</h1>
      <div class="adm-tab" role="tablist">${TAB.map(([v, t]) => `<button type="button" role="tab" data-tab="${v}">${t}<b hidden></b></button>`).join('')}</div>
      <p class="status" role="status"></p>
      <section data-isi="ringkasan"><dl class="stats" id="angka"></dl>
        <h2>14 hari terakhir</h2><div id="grafik"></div>
        <div class="row"><button id="hitung">Segarkan</button></div></section>
      <section data-isi="pemain" hidden>
        <h2>Laporan</h2><ul class="adm-list" id="laporan"></ul>
        <h2>Pemain</h2>
        <form class="search-form" id="cari-form"><input id="cari" maxlength="20" placeholder="Cari nama atau ID" aria-label="Cari nama atau ID" autocomplete="off"><button>Cari</button></form>
        <label class="field">Urutkan <select id="urut"><option value="baru">Terbaru daftar</option><option value="elo">Elo tertinggi</option><option value="blokir">Diblokir dulu</option></select></label>
        <ul class="adm-list" id="pemain"></ul>
        <details id="d-curiga"><summary>Pasangan mencurigakan</summary><p class="muted">Dua akun yang saling lawan 5 kali atau lebih dalam 7 hari. Belum tentu curang: periksa dulu riwayatnya.</p><ul class="adm-list" id="curiga"></ul></details>
        <div class="row"><button type="button" id="ekspor">Unduh daftar pemain (CSV)</button></div></section>
      <section data-isi="game" hidden><h2>Sedang dimainkan</h2><ul class="adm-list" id="jalan"></ul>
        <div class="row"><button id="jalan-segar">Segarkan</button><button id="bersih">Bersihkan ruang basi</button><button id="macet">Tutup game macet</button></div></section>
      <section data-isi="lainnya" hidden>
      <details open><summary>Tema musiman</summary>
        <label class="field">Untuk semua orang <select id="musim-semua">${MUSIM.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <label class="field">Coba di HP ini saja <select id="musim-uji"><option value="">Ikut server</option>${MUSIM.slice(1).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <div class="row"><button id="api">Kembang api</button><button id="pesta-coba">Pesta Tahun Baru</button><button id="detik-coba">Hitung mundur 10 detik</button></div></details>
      <details><summary>Tanggal Ramadhan</summary><p class="muted">Geser kalau sidang isbat menetapkan tanggal lain. Berlaku untuk semua orang.</p>
        <label class="field">1 Ramadhan <input id="rm-tgl" type="date" min="2027-01-01" max="2040-12-31"></label>
        <div class="row"><button id="rm-simpan">Simpan tanggal</button></div></details>
      <details><summary>Koin (perangkat ini)</summary><p id="koin-admin"></p><div class="row"><button id="koin-tambah">Tambah 500 koin</button><button id="buka-semua">Buka semua paket</button></div></details>
      </section>
      <section data-isi="turnamen" hidden>
      <details open><summary>Buat turnamen</summary>
        <label class="field">Nama <input id="t-name" maxlength="60" placeholder="Piala AxChess"></label>
        <label class="field">Hadiah <input id="t-prize" maxlength="200" placeholder="Gelar AxFM"></label>
        <label class="field">Jam per pemain <select id="t-min"><option value="3">3 menit</option><option value="5" selected>5 menit</option><option value="10">10 menit</option></select></label>
        <label class="field">Mulai <input id="t-start" type="datetime-local"></label>
        <label class="field">Selesai <input id="t-end" type="datetime-local"></label>
        <div class="row"><button id="t-make">Buat turnamen</button></div>
        <ul id="t-list" class="plain"></ul></details>
      <details><summary>Pengumuman di beranda</summary>
        <div class="row">${TEMPLAT.map(([t], i) => `<button type="button" data-templat="${i}">${t}</button>`).join('')}</div>
        <textarea id="notice" maxlength="300" rows="3" aria-label="Isi pengumuman"></textarea>
        <div class="row"><button id="announce">Tayangkan</button><button id="unannounce">Hapus pengumuman</button></div></details>
      </section>
      <section data-isi="lainnya" hidden>
      <details id="d-catatan"><summary>Catatan aksi admin</summary><p class="muted">Kalau ada yang bukan kamu yang lakukan, amankan akun Google kamu.</p><ul class="plain" id="catatan"></ul></details>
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
        <div class="row"><button id="wipe">Bersihkan cache dan muat ulang</button></div></details></section>`;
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
    document.querySelectorAll('[data-templat]').forEach(b => { b.onclick = () => { $('#notice').value = TEMPLAT[b.dataset.templat][1]; }; });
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
    const gagal = e => { if (alive) say(e.message); };
    const tanda = (tab, n) => { const b = $(`[data-tab="${tab}"] b`); if (!b) return; b.textContent = n; b.hidden = !n; };
    const isiDaftar = (el, baris, kosong) => el.replaceChildren(...(baris.length ? baris : [buat('li', kosong, 'muted')]));

    const grafik = async () => {
      const hari = await adminRpc('admin_grafik', {});
      if (!alive || !Array.isArray(hari)) return;
      const puncak = Math.max(1, ...hari.flatMap(h => [h.game, h.akun]));
      $('#grafik').replaceChildren(...[['game', 'Game'], ['akun', 'Akun baru']].map(([kunci, judul]) => {
        const kotak = document.createElement('div');
        kotak.className = 'grafik';
        const batang = document.createElement('div');
        batang.append(...hari.map(h => {
          const i = document.createElement('i');
          i.style.height = `${Math.max(2, h[kunci] / puncak * 100)}%`;
          i.title = `${h.hari}: ${h[kunci]}`;
          return i;
        }));
        kotak.append(buat('small', `${judul}: ${hari.reduce((t, h) => t + h[kunci], 0)}, hari ini ${hari.at(-1)?.[kunci] ?? 0}`), batang);
        return kotak;
      }));
    };

    const aksi = async (fn, args, sesudah) => {
      try { await adminRpc(fn, args); say('Selesai.'); await sesudah?.(); }
      catch (e) { gagal(e); }
    };
    const laporan = async () => {
      const rows = await adminRpc('admin_laporan', {});
      if (!alive || !Array.isArray(rows)) return;
      tanda('pemain', rows.length);
      isiDaftar($('#laporan'), rows.map(r => {
        const li = document.createElement('li'), baris = buat('div', '', 'row');
        li.append(buat('b', `${r.terlapor}${r.blocked ? ' (diblokir)' : ''}`), buat('small', `Dilaporkan ${r.pelapor}, ${lalu(r.dibuat)}`), buat('p', r.alasan));
        baris.append(
          tombol(r.blocked ? 'Buka blokir' : 'Blokir', () => { if (r.blocked || confirm(`Blokir ${r.terlapor} dari mabar?`)) aksi('admin_blokir', { nama: r.terlapor, blokir: !r.blocked }, () => Promise.all([laporan(), pemain()])); }),
          tombol('Abaikan laporan', () => aksi('admin_laporan_tutup', { nomor: r.id }, laporan)));
        li.append(baris);
        return li;
      }), 'Tidak ada laporan.');
    };

    const pemain = async () => {
      const rows = await adminRpc('admin_pemain', { urut: $('#urut').value, q: $('#cari').value.trim() });
      if (!alive || !Array.isArray(rows)) return;
      isiDaftar($('#pemain'), rows.map(p => {
        const li = document.createElement('li'), d = document.createElement('details'), s = document.createElement('summary');
        s.append(buat('b', p.username), buat('small', [`Elo ${p.elo}`, p.tamu && 'tamu', p.blocked && 'diblokir', p.laporan && `${p.laporan} laporan`].filter(Boolean).join(' · ')));
        if (p.title) s.insertAdjacentHTML('afterbegin', lencana(p.title));
        const elo = Object.assign(document.createElement('input'), { type: 'number', min: 0, max: 4000, value: p.elo });
        const gelar = document.createElement('select');
        gelar.append(...['', 'AxFM', 'AxIM', 'AxGM', 'FM', 'IM', 'GM'].map(t => new Option(t || 'Tanpa gelar', t)));
        gelar.value = p.title || '';
        const nama = Object.assign(document.createElement('input'), { type: 'text', maxLength: 20, placeholder: 'Nama baru' });
        const label = (teks, el) => { const l = buat('label', teks, 'field'); l.append(el); return l; };
        const baris = buat('div', '', 'row'), daftar = buat('ul', '', 'plain');
        baris.append(
          tombol('Simpan Elo dan gelar', () => aksi('admin_atur', { nama: p.username, elo_baru: elo.value === '' ? null : Number(elo.value), gelar: gelar.value }, pemain)),
          tombol('Ganti nama', () => { if (nama.value.trim()) aksi('admin_ganti_nama', { nama: p.username, baru: nama.value.trim() }, pemain); }),
          tombol(p.blocked ? 'Buka blokir' : 'Blokir', () => { if (p.blocked || confirm(`Blokir ${p.username} dari mabar?`)) aksi('admin_blokir', { nama: p.username, blokir: !p.blocked }, pemain); }),
          tombol('Beri VIP', () => aksi('admin_vip', { nama: p.username, aktif: true })),
          tombol('Cabut VIP', () => aksi('admin_vip', { nama: p.username, aktif: false })),
          tombol('Kosongkan bio dan hiasan', () => { if (confirm(`Kosongkan bio, avatar, dan hiasan ${p.username}?`)) aksi('admin_hapus_gaya', { nama: p.username }); }),
          tombol('Lihat profil', () => { location.hash = `#/pemain/${p.username}`; }),
          tombol('Riwayat game', () => riwayat(p.username, daftar).catch(gagal)),
          tombol('Reset Elo dan gelar', () => { if (confirm(`Reset Elo ${p.username} ke nilai awal dan cabut gelarnya? Elo lama tidak bisa dikembalikan otomatis.`)) aksi('admin_reset_pemain', { nama: p.username }, pemain); }));
        d.append(s, buat('small', `Daftar ${lalu(p.dibuat)}, ${p.main} game selesai`), label('Elo', elo), label('Gelar', gelar), label('Nama', nama), buat('small', 'FM, IM, GM hanya untuk gelar yang terbukti di FIDE.', 'muted'), baris, daftar);
        li.append(d);
        return li;
      }), 'Tidak ada pemain.');
    };

    const riwayat = async (nama, el) => {
      const rows = await adminRpc('admin_riwayat', { nama });
      if (!alive || !Array.isArray(rows)) return;
      const hasil = r => r.hasil === '1/2-1/2' ? 'remis' : (r.hasil === '1-0') === (r.warna === 'putih') ? 'menang' : 'kalah';
      isiDaftar(el, rows.map(r => buat('li', `${lalu(r.waktu)}: ${hasil(r)} sebagai ${r.warna} lawan ${r.lawan || 'akun terhapus'}, ${r.ply} langkah`)), 'Belum ada game selesai.');
    };

    const curiga = async () => {
      const rows = await adminRpc('admin_curiga', {});
      if (!alive || !Array.isArray(rows)) return;
      isiDaftar($('#curiga'), rows.map(r => {
        const li = document.createElement('li');
        li.append(buat('b', `${r.a} dan ${r.b}`), buat('small', `${r.game} game: ${r.a} menang ${r.menang_a}, ${r.b} menang ${r.menang_b}, rata-rata ${r.rata_ply} langkah`));
        return li;
      }), 'Tidak ada pasangan yang mencurigakan.');
    };

    // Nama berasal dari pemain: diberi tanda kutip, dan yang mirip rumus spreadsheet dimatikan.
    const sel = v => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const ekspor = async () => {
      const rows = await adminRpc('admin_ekspor', {});
      if (!Array.isArray(rows)) return;
      const kolom = ['username', 'elo', 'title', 'blocked', 'dibuat'];
      const csv = [kolom.join(','), ...rows.map(r => kolom.map(k => sel(r[k])).join(','))].join('\r\n');
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'axchess-pemain.csv' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say(`${rows.length} pemain diunduh.`);
    };

    const jalan = async () => {
      const rows = await adminRpc('admin_game_jalan', {});
      if (!alive || !Array.isArray(rows)) return;
      isiDaftar($('#jalan'), rows.map(g => {
        const li = document.createElement('li'), baris = buat('div', '', 'row'), papan = document.createElement('div');
        li.append(buat('b', `${g.putih || '?'} lawan ${g.hitam || '?'}`), buat('small', `${g.ply} langkah, ${g.terakhir ? lalu(g.terakhir) : 'belum jalan'}${g.turnamen ? ', turnamen' : ''}`), papan);
        baris.append(
          tombol('Lihat papan', () => {
            if (papan.firstChild) return papan.replaceChildren();
            const game = new Chess();
            try { game.loadPgn(g.pgn); } catch { /* kosong */ }
            createBoard(papan, { game, settings: { ...settings, coords: false }, canMove: () => false, onMove() {} }).render();
          }),
          tombol('Hentikan (remis)', () => { if (confirm(`Hentikan game ${g.putih} lawan ${g.hitam}? Hasilnya remis, Elo tidak berubah, dan tidak bisa dibatalkan.`)) aksi('admin_game_hentikan', { gid: g.id }, jalan); }));
        li.append(baris);
        return li;
      }), 'Tidak ada game yang berjalan.');
    };

    const buka = tab => {
      document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
      document.querySelectorAll('[data-isi]').forEach(x => { x.hidden = x.dataset.isi !== tab; });
      if (tab === 'game') jalan().catch(gagal);
      if (tab === 'pemain') { laporan().catch(gagal); pemain().catch(gagal); }
    };
    document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { $('.status').textContent = ''; buka(b.dataset.tab); }; });
    $('#cari-form').onsubmit = e => { e.preventDefault(); pemain().catch(gagal); };
    $('#urut').onchange = () => pemain().catch(gagal);
    $('#jalan-segar').onclick = () => jalan().catch(gagal);
    $('#bersih').onclick = async () => {
      if (!confirm('Hapus ruang yang sudah menunggu lawan lebih dari 1 jam?')) return;
      try { say(`${await adminRpc('admin_bersihkan', {})} ruang basi dihapus.`); } catch (e) { gagal(e); }
    };
    $('#macet').onclick = async () => {
      if (!confirm('Tutup semua game yang diam lebih dari 1 jam sebagai remis? Ini tidak bisa dibatalkan.')) return;
      try { say(`${await adminRpc('admin_tutup_macet', {})} game macet ditutup.`); await jalan(); } catch (e) { gagal(e); }
    };
    $('#d-curiga').ontoggle = e => { if (e.target.open) curiga().catch(gagal); };
    $('#ekspor').onclick = () => ekspor().catch(gagal);
    $('#buka-semua').onclick = () => { bukaSemua(); say('Semua papan dan paket VIP terbuka di HP ini.'); };
    $('#rm-tgl').value = tanggalRamadhan();
    $('#rm-simpan').onclick = () => { if ($('#rm-tgl').value) run('admin_ramadhan', { tgl: $('#rm-tgl').value }, muatMusimServer); };
    $('#d-catatan').ontoggle = async e => {
      if (!e.target.open) return;
      try {
        const rows = await adminRpc('admin_catatan', {});
        if (alive && Array.isArray(rows)) isiDaftar($('#catatan'), rows.map(r => buat('li', `${lalu(r.waktu)}: ${r.apa}`)), 'Belum ada catatan.');
      } catch (err) { gagal(err); }
    };
    $('#hitung').onclick = () => { statistik().catch(gagal); grafik().catch(gagal); };
    statistik().catch(gagal);
    grafik().catch(gagal);
    laporan().catch(gagal);
    const minta = location.hash.split('/')[2];
    buka(TAB.some(([v]) => v === minta) ? minta : 'ringkasan');
    $('#musim-semua').value = (() => { try { return localStorage.getItem('ax-musim-server') || 'auto'; } catch { return 'auto'; } })();
    $('#musim-semua').onchange = e => run('admin_musim', { nama: e.target.value }, muatMusimServer);
    try { $('#musim-uji').value = localStorage.getItem('ax-uji-musim') || ''; } catch { /* diblokir */ }
    $('#musim-uji').onchange = e => { try { e.target.value ? localStorage.setItem('ax-uji-musim', e.target.value) : localStorage.removeItem('ax-uji-musim'); } catch { /* diblokir */ } terapkanMusim(); };
    const contoh = { settings, profile: { name: 'Axac', menang: 0 }, load };
    $('#pesta-coba').onclick = () => bukaPesta(contoh, true);
    $('#detik-coba').onclick = () => hitungDetik(contoh, Date.now() + 10000, true);
    $('#api').onclick = () => { for (let i = 0; i < 4; i++) setTimeout(kembangApi, i * 250); };
    const saldo = () => { $('#koin-admin').textContent = `Saldo ${dompet().koin} koin`; };
    $('#koin-tambah').onclick = () => { tambahKoin(500); saldo(); };
    saldo();
  }
  return () => { alive = false; };
}
