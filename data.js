export const LESSONS = [
  ['p', 'Pion', 'Maju satu petak, boleh dua dari posisi awal. Makan secara menyerong. Sampai di ujung, pion berubah jadi bidak lain.', '4k3/8/8/8/8/3p4/4P3/4K3 w - - 0 1', 'e2'],
  ['n', 'Kuda', 'Bergerak bentuk huruf L dan boleh melompati bidak lain.', '4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', 'd4'],
  ['b', 'Gajah', 'Bergerak menyerong sejauh jalannya kosong.', '4k3/8/8/8/3B4/8/8/4K3 w - - 0 1', 'd4'],
  ['r', 'Benteng', 'Bergerak lurus mendatar atau tegak.', '4k3/8/8/8/3R4/8/8/4K3 w - - 0 1', 'd4'],
  ['q', 'Menteri', 'Gabungan benteng dan gajah: lurus dan menyerong.', '4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1', 'd4'],
  ['k', 'Raja', 'Satu petak ke segala arah. Rokade: raja geser dua petak ke arah benteng kalau keduanya belum pernah bergerak.', '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1'],
];

const DEPAN = 'Adi Bima Citra Dewi Eka Fajar Gita Hadi Indah Joko Kirana Lestari Made Nanda Oki Putri Raka Sari Tegar Umi Vino Wulan Yoga Zahra Agus Bayu Cahya Dimas Elsa Farhan Galih Hana Ilham Intan Kevin Laras Mega Nabil Nisa Panji Rani Rizky Salsa Satria Tari Wahyu Yudha Bunga Arif Dian'.split(' ');
const BELAKANG = 'Pratama Wijaya Saputra Lubis Siregar Nugraha Maharani Santoso Hidayat Permana'.split(' ');
// 25 tingkat (100 sampai 2500), 20 lawan per tingkat.
export const bots = elo => Array.from({ length: 20 }, (_, i) => {
  const n = (elo / 100 - 1) * 20 + i;
  return `${DEPAN[n % 50]} ${BELAKANG[Math.floor(n / 50)]}`;
});
