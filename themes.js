// Set bidak, warna papan, dan warna aplikasi.
export const BIDAK = [
  ['klasik', 'Klasik'], ['topi', 'Pasukan Topi'], ['neon', 'Neon'], ['permen', 'Permen'], ['piksel', 'Piksel'], ['natal', 'Natal'], ['pesta', 'Pesta Tahun Baru'], ['sultan', 'Sultan'], ['bunga', 'Bunga'], ['bara', 'Bara'], ['karang', 'Karang'], ['merida', 'Merida'], ['chessnut', 'Chessnut'], ['fantasy', 'Fantasi'], ['spatial', 'Antariksa'], ['celtic', 'Kelt'],
  ['rhosgfx', 'Kartun hangat'], ['kiwen-suwi', 'Kartun lucu'], ['totoy', 'Kartun garis'], ['papercut', 'Kertas'], ['firi', 'Kerajaan'], ['shapes', 'Bentuk'],
  ['kayu3d', 'Kayu 3D'], ['kaca3d', 'Kaca 3D'], ['giok3d', 'Giok 3D'], ['logam3d', 'Logam 3D'], ['merahbiru3d', 'Merah Biru 3D'], ['tengkorak', 'Tengkorak'], ['mata', 'Si Mata'], ['kucing', 'Kucing'], ['mpchess', 'MPChess'],
  ['drip', 'Drip The Rich'], ['berlian', 'Berlian'],
];
export const PAPAN = [['kayu', 'Kayu'], ['kayuasli', 'Kayu serat asli'], ['marmerasli', 'Marmer asli'], ['hijau', 'Hijau'], ['biru', 'Biru'], ['abu', 'Abu'], ['marmer', 'Marmer'], ['neon', 'Neon'], ['es', 'Es'], ['permen', 'Permen'], ['hutan', 'Hutan'], ['pasir', 'Pasir'], ['ungu', 'Ungu'], ['merah', 'Merah bata'], ['malam', 'Malam'], ['emas', 'Emas'],
  ['natal', 'Natal'], ['ramadhan', 'Ramadhan'], ['pesta', 'Pesta Tahun Baru'], ['sultan', 'Sultan'], ['bunga', 'Bunga'], ['bara', 'Bara'], ['karang', 'Karang'],
  ['walnut', 'Walnut'], ['maple', 'Maple'], ['zaitun', 'Zaitun'], ['mint', 'Mint'], ['toska', 'Toska'], ['langit', 'Langit'], ['denim', 'Denim'], ['lavender', 'Lavender'], ['terong', 'Terong'], ['mawar', 'Mawar'], ['bata', 'Terakota'], ['karamel', 'Karamel'], ['kopi', 'Kopi susu'], ['batu', 'Batu sungai'], ['granit', 'Granit'], ['sage', 'Sage'], ['tembaga', 'Tembaga'], ['perunggu', 'Perunggu'], ['perak', 'Perak'], ['kertas', 'Kertas'], ['retro', 'Retro'], ['senja', 'Senja'], ['lumut', 'Lumut'], ['arus', 'Arus'], ['catur-klub', 'Klub catur'], ['beludru', 'Beludru'], ['kayu3d', 'Kayu 3D'], ['kaca3d', 'Kaca 3D'], ['giok3d', 'Giok 3D'], ['logam3d', 'Logam 3D'], ['merahbiru3d', 'Merah Biru 3D'], ['tengkorak', 'Kuburan'], ['mata', 'Si Mata'], ['kucing', 'Kucing'], ['drip', 'Drip The Rich'], ['berlian', 'Berlian'],];
// Memilih set bidak ini ikut mengganti papan ke pasangannya (masih bisa diganti lagi).
export const PASANGAN = { topi: 'kayu', neon: 'neon', permen: 'permen', natal: 'natal', pesta: 'pesta', sultan: 'sultan', bunga: 'bunga', bara: 'bara', karang: 'karang',
  kayu3d: 'kayu3d', kaca3d: 'kaca3d', giok3d: 'giok3d', logam3d: 'logam3d', merahbiru3d: 'merahbiru3d', tengkorak: 'tengkorak', mata: 'mata', kucing: 'kucing', drip: 'drip', berlian: 'berlian' };
// Set bidak dan papan yang hanya terbuka bagi pemilik paket VIP bernama sama.
export const KHUSUS = ['drip', 'berlian'];
export const APLIKASI = [['gelap', 'Klub'], ['kopi', 'Kopi'], ['hitam', 'Hitam pekat'], ['samudra', 'Samudra'], ['rimba', 'Rimba'], ['anggur', 'Anggur']];

const asli = new Map(); // isi sprite bawaan
let wanted = 'klasik';
export async function setPieces(name) {
  wanted = BIDAK.some(([v]) => v === name) ? name : 'klasik';
  const set = wanted;
  const ids = ['w', 'b'].flatMap(c => ['k', 'q', 'r', 'b', 'n', 'p'].map(t => c + t));
  let urls = null;
  if (set !== 'klasik') {
    try {
      urls = await Promise.all(ids.map(async id => {
        const res = await fetch(`assets/bidak/${set}/${id[0]}${id[1].toUpperCase()}.svg`);
        if (!res.ok) throw new Error(res.status);
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await res.text())}`;
      }));
    } catch { return; } // gagal diunduh: biarkan set yang sedang tampil
    if (set !== wanted) return;
  }
  // Semua papan memakai <use href="#wk">, jadi cukup ganti isi sprite sekali.
  ids.forEach((id, i) => {
    const node = document.getElementById(id);
    if (!node) return;
    if (!asli.has(id)) asli.set(id, node.cloneNode(true));
    const fresh = asli.get(id).cloneNode(true);
    if (urls) {
      for (const a of [...fresh.attributes]) if (a.name !== 'id') fresh.removeAttribute(a.name);
      const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('width', 40);
      img.setAttribute('height', 40);
      img.setAttribute('href', urls[i]);
      fresh.replaceChildren(img);
    }
    node.replaceWith(fresh);
  });
}
