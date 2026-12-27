// Lencana gelar: tiap gelar punya warna dan simbol sendiri. Nama pemain tetap putih.
const BENTUK = {
  mahkota: 'M2 12L1 4l4 3 3-5 3 5 4-3-1 8zM2 13h12v2H2z',
  permata: 'M4 2h8l3 4-7 9-7-9z',
  perisai: 'M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z',
  topi: 'M4 9c0-9 8-9 8 0zM1 10c3-1 11-1 14 0 0 4-14 4-14 0z',
};
export const GELAR = { GM: 'mahkota', IM: 'permata', FM: 'perisai', AxGM: 'topi', AxIM: 'topi', AxFM: 'topi' };
// Hanya gelar di daftar yang jadi HTML, jadi aman dipakai lewat innerHTML.
export const lencana = t => Object.hasOwn(GELAR, t) ? `<span class="gelar g-${t}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${BENTUK[GELAR[t]]}"/></svg>${t}</span>` : '';
