// Set bidak, warna papan, dan warna aplikasi.
export const BIDAK = [
  ['klasik', 'Klasik'], ['topi', 'Pasukan Topi'], ['neon', 'Neon'], ['permen', 'Permen'], ['piksel', 'Piksel'], ['natal', 'Natal'], ['pesta', 'Pesta Tahun Baru'], ['sultan', 'Sultan'], ['bunga', 'Bunga'], ['bara', 'Bara'], ['karang', 'Karang'], ['merida', 'Merida'], ['chessnut', 'Chessnut'], ['fantasy', 'Fantasi'], ['spatial', 'Antariksa'], ['celtic', 'Kelt'],
  ['rhosgfx', 'Kartun hangat'], ['kiwen-suwi', 'Kartun lucu'], ['totoy', 'Kartun garis'], ['papercut', 'Kertas'], ['firi', 'Kerajaan'], ['shapes', 'Bentuk'],
  ['kayu3d', 'Kayu 3D'], ['kaca3d', 'Kaca 3D'], ['giok3d', 'Giok 3D'], ['logam3d', 'Logam 3D'], ['merahbiru3d', 'Merah Biru 3D'], ['tengkorak', 'Tengkorak'], ['mata', 'Si Mata'], ['kucing', 'Kucing'], ['mpchess', 'MPChess'],
];
export const PAPAN = [['kayu', 'Kayu'], ['hijau', 'Hijau'], ['biru', 'Biru'], ['abu', 'Abu'], ['marmer', 'Marmer'], ['neon', 'Neon'], ['es', 'Es'], ['permen', 'Permen'], ['hutan', 'Hutan'], ['pasir', 'Pasir'], ['ungu', 'Ungu'], ['merah', 'Merah bata'], ['malam', 'Malam'], ['emas', 'Emas'],
  ['natal', 'Natal'], ['pesta', 'Pesta Tahun Baru'], ['sultan', 'Sultan'], ['bunga', 'Bunga'], ['bara', 'Bara'], ['karang', 'Karang']];
// Memilih set bidak ini ikut mengganti papan ke pasangannya (masih bisa diganti lagi).
export const PASANGAN = { topi: 'kayu', neon: 'neon', permen: 'permen', natal: 'natal', pesta: 'pesta', sultan: 'sultan', bunga: 'bunga', bara: 'bara', karang: 'karang' };
export const APLIKASI = [['gelap', 'Kopi'], ['hitam', 'Hitam pekat'], ['samudra', 'Samudra'], ['rimba', 'Rimba'], ['anggur', 'Anggur']];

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
