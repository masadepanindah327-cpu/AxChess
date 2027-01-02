// Semua menu di satu layar, bisa dicari. [alamat, nama, keterangan, kata kunci tambahan, ikon]
import { petak } from './ikon.js';

const MENU = [
  ['Toko dan hadiah', [
    ['#/hadiah', 'Toko', 'VIP dan papan', 'shop border vip paket koin beli pohon', 'toko'],
    ['#/misi', 'Misi', 'Roda dan event', 'hadiah xp streak koin', 'misi'],
    ['#/profil', 'Profil', 'Avatar, akun', 'login google bio edit id nama bingkai', 'profil']]],
  ['Main', [
    ['#/bot', 'Lawan bot', '500 lawan', 'komputer elo', 'bot'],
    ['#/online', 'Mabar', 'Kode ruang', 'online teman room', 'online'],
    ['#/main', 'Berdua', 'Satu HP', 'offline main', 'berdua'],
    ['#/mode', 'Mode seru', 'Aturan baru', 'tiga skak bukit gelap acak', 'mode'],
    ['#/petualangan', 'Petualangan', 'Lawan bos', 'bintang', 'petualangan'],
    ['#/turnamen', 'Turnamen', 'Dari admin', 'piala hadiah', 'turnamen']]],
  ['Latihan', [
    ['#/puzzle', 'Puzzle', 'Harian', 'taktik mat', 'puzzle'],
    ['#/analisis', 'Analisis', 'Ulas game', 'ulasan review', 'analisis'],
    ['#/pembukaan', 'Pembukaan', 'Semua gambit', 'opening', 'pembukaan'],
    ['#/belajar', 'Belajar', 'Cara jalan', 'pemula aturan', 'belajar'],
    ['#/akhir', 'Skakmat', 'Akhir game', 'endgame latihan', 'akhir'],
    ['#/koordinat', 'Koordinat', 'Nama petak', '', 'koordinat'],
    ['#/editor', 'Editor', 'Susun posisi', 'fen papan', 'editor']]],
  ['Lainnya', [
    ['#/setelan', 'Setelan', 'Tema, suara', 'papan bidak musik efek ukuran kentang latar', 'setelan'],
    ['#/teman', 'Teman', 'Cari, tantang', 'friend', 'teman'],
    ['#/riwayat', 'Riwayat', 'Putar ulang', 'rekaman', 'riwayat'],
    ['#/peringkat', 'Peringkat', 'Elo tertinggi', 'leaderboard', 'peringkat'],
    ['#/statistik', 'Statistik', 'Menang, kalah', 'rekor data pembukaan saya', 'statistik'],
    ['#/cadangan', 'Cadangan', 'Pindah HP', 'backup pulihkan restore simpan data', 'cadangan']]],
];

export function menu({ $ }) {
  $('#view').innerHTML = `<h1>Menu</h1><input id="cari-menu" type="search" placeholder="Cari: vip, border, musik..." aria-label="Cari menu" autocomplete="off">
    <div id="daftar-menu">${MENU.map(([judul, isi]) => `<section><h2>${judul}</h2><div class="pintu-grid">${isi.map(([href, nama, ket, kata, ikon]) => `<a class="pintu" href="${href}" data-kata="${`${nama} ${ket} ${kata}`.toLowerCase()}">${petak(ikon)}<b>${nama}</b><small>${ket}</small></a>`).join('')}</div></section>`).join('')}</div>
    <p class="muted" id="menu-kosong" role="status" hidden>Tidak ada menu yang cocok.</p>`;
  $('#cari-menu').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    let ada = 0;
    document.querySelectorAll('#daftar-menu section').forEach(s => {
      let isi = 0;
      s.querySelectorAll('a').forEach(a => { a.hidden = !a.dataset.kata.includes(q); if (!a.hidden) isi++; });
      s.hidden = !isi;
      ada += isi;
    });
    $('#menu-kosong').hidden = !!ada;
  };
}
