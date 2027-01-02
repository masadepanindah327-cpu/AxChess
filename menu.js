// Semua menu di satu layar, bisa dicari. [alamat, nama, keterangan, kata kunci tambahan]
const MENU = [
  ['Toko dan hadiah', [
    ['#/hadiah', 'Toko VIP dan papan', 'Beli bingkai, efek, dan papan', 'shop border vip paket koin beli pohon'],
    ['#/misi', 'Misi, roda, dan event', 'Ambil koin harian', 'hadiah xp streak roda'],
    ['#/profil', 'Profil', 'Nama, avatar, bingkai, akun', 'login google bio edit id']]],
  ['Main', [
    ['#/bot', 'Lawan bot', '500 lawan', 'komputer elo'],
    ['#/online', 'Mabar online', 'Pakai kode ruang', 'teman room kode'],
    ['#/main', 'Main berdua', 'Satu HP', 'offline'],
    ['#/mode', 'Mode seru', 'Aturan baru', 'tiga skak bukit gelap acak'],
    ['#/petualangan', 'Petualangan', 'Lawan bos', 'bintang'],
    ['#/turnamen', 'Turnamen', 'Hadiah dari admin', 'piala']]],
  ['Latihan', [
    ['#/puzzle', 'Puzzle', 'Puzzle harian', 'taktik mat'],
    ['#/analisis', 'Analisis', 'Ulas game terakhir', 'ulasan review'],
    ['#/pembukaan', 'Pembukaan', 'Semua gambit', 'opening gambit'],
    ['#/belajar', 'Belajar', 'Cara jalan bidak', 'pemula aturan'],
    ['#/akhir', 'Skakmat', 'Latihan akhir game', 'endgame'],
    ['#/koordinat', 'Koordinat', 'Hafal nama petak', ''],
    ['#/editor', 'Editor papan', 'Susun posisi', 'fen']]],
  ['Lainnya', [
    ['#/setelan', 'Setelan', 'Tema, bidak, suara, musik, latar', 'papan musik efek ukuran kentang'],
    ['#/teman', 'Teman', 'Cari dan tantang', 'friend'],
    ['#/riwayat', 'Riwayat', 'Putar ulang game', 'rekaman'],
    ['#/peringkat', 'Peringkat', 'Elo tertinggi', 'leaderboard'],
    ['#/statistik', 'Statistik saya', 'Persen menang dan pembukaan', 'rekor data'],
    ['#/cadangan', 'Cadangan data', 'Pindah HP tanpa kehilangan koin', 'backup pulihkan restore simpan']]],
];

export function menu({ $ }) {
  $('#view').innerHTML = `<h1>Menu</h1><input id="cari-menu" type="search" placeholder="Cari: vip, border, musik..." aria-label="Cari menu" autocomplete="off">
    <div id="daftar-menu">${MENU.map(([judul, isi]) => `<section><h2>${judul}</h2>${isi.map(([href, nama, ket, kata]) => `<a class="card" href="${href}" data-kata="${`${nama} ${ket} ${kata}`.toLowerCase()}"><span><b>${nama}</b><small>${ket}</small></span></a>`).join('')}</section>`).join('')}</div>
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
