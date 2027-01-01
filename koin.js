// Koin, pohon streak, dan toko. Semuanya hiasan dan disimpan di perangkat ini; tidak ada uang asli.
export const TOKO = [
  ['galaksi', 'Papan Galaksi', 100], ['sakura', 'Papan Sakura', 100], ['lava', 'Papan Lava', 150], ['laut-dalam', 'Papan Laut Dalam', 150], ['pelangi', 'Papan Pelangi', 250],
];
// Paket VIP: bingkai, efek nama, dan efek profil sekaligus. set = avatar contoh.
export const PAKET = [
  { id: 'salju', nama: 'VIP Salju', harga: 800, set: 'natal' },
  { id: 'pesta', nama: 'VIP Kembang Api', harga: 1200, set: 'pesta' },
  { id: 'galaksi', nama: 'VIP Galaksi', harga: 1500, set: 'karang' },
  { id: 'sultan', nama: 'VIP Sultan', harga: 2000, set: 'sultan' },
  // papan: paket ini sekaligus membuka set bidak dan papan bernama sama.
  { id: 'berlian', nama: 'VIP Berlian', harga: 2500, set: 'berlian', papan: 'berlian' },
  { id: 'drip', nama: 'VIP Drip The Rich', harga: 3000, set: 'drip', papan: 'drip' },
];
const hari = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 60000) / 86400000);

export function dompet() {
  let d;
  try { d = JSON.parse(localStorage.getItem('ax-koin')); } catch { /* baru */ }
  d = { koin: 0, punya: [], siram: 0, streak: 0, kado: '', ...d };
  d.koin = Math.max(0, Math.trunc(Number(d.koin)) || 0);
  if (!Array.isArray(d.punya)) d.punya = [];
  if (d.siram < hari() - 1) d.streak = 0; // bolos sehari: pohon mulai lagi
  return d;
}
const tulis = d => { try { localStorage.setItem('ax-koin', JSON.stringify(d)); } catch { /* diblokir */ } };

export function tambahKoin(n) { const d = dompet(); d.koin += n; tulis(d); return d.koin; }
export const sudahSiram = () => dompet().siram === hari();

// Siram sekali sehari. Hadiah naik sampai streak 7.
export function siram() {
  const d = dompet();
  if (d.siram === hari()) return 0;
  d.streak = d.siram === hari() - 1 ? d.streak + 1 : 1;
  d.siram = hari();
  const dapat = 10 + Math.min(7, d.streak) * 2;
  d.koin += dapat;
  tulis(d);
  return dapat;
}

// Alat admin: semua papan dan paket terbuka di perangkat ini.
export function bukaSemua() {
  const d = dompet();
  d.punya = [...new Set([...d.punya, ...TOKO.map(([v]) => v), ...PAKET.map(p => `vip-${p.id}`)])];
  tulis(d);
}

export function kado(musim) {
  const d = dompet(), tanda = `${musim}-${new Date().getFullYear()}`;
  if (!musim || d.kado === tanda) return 0;
  d.kado = tanda;
  d.koin += 50;
  tulis(d);
  return 50;
}

// Kado pergantian tahun, sekali per tahun.
export function kadoTahun(tahun) {
  const d = dompet();
  if (d.tahun === tahun) return 0;
  d.tahun = tahun;
  d.koin += 250;
  tulis(d);
  return 250;
}

export function beli(id) {
  const d = dompet(), harga = TOKO.find(([v]) => v === id)?.[2] ?? PAKET.find(p => `vip-${p.id}` === id)?.harga;
  if (!harga || d.punya.includes(id) || d.koin < harga) return false;
  d.koin -= harga;
  d.punya.push(id);
  tulis(d);
  return true;
}

export const tahapPohon = streak => streak >= 30 ? 4 : streak >= 14 ? 3 : streak >= 7 ? 2 : streak >= 3 ? 1 : 0;

export function pohon(streak) {
  const t = tahapPohon(streak);
  const daun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4f9a4a"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .55}" fill="#6cbc62"/>`;
  const isi = [
    `<path d="M60 108V94" stroke="#6cbc62" stroke-width="4"/>${daun(52, 92, 7)}${daun(69, 89, 8)}`,
    `<path d="M60 108V74" stroke="#8a5a34" stroke-width="6"/>${daun(60, 66, 18)}`,
    `<path d="M60 108V66" stroke="#8a5a34" stroke-width="9"/>${daun(44, 66, 17)}${daun(76, 66, 17)}${daun(60, 48, 21)}`,
    `<path d="M60 108V62M60 80L40 66M60 76L82 60" stroke="#8a5a34" stroke-width="9" fill="none"/>${daun(38, 58, 20)}${daun(82, 54, 21)}${daun(60, 38, 25)}`,
    `<path d="M60 108V62M60 80L40 66M60 76L82 60" stroke="#8a5a34" stroke-width="11" fill="none"/>${daun(34, 56, 23)}${daun(86, 52, 24)}${daun(60, 32, 29)}${[[34, 52], [62, 24], [88, 50], [56, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#ffd34d"/>`).join('')}`,
  ][t];
  return `<svg class="pohon" viewBox="0 0 120 120" role="img" aria-label="Pohon tahap ${t + 1} dari 5"><ellipse cx="60" cy="109" rx="34" ry="7" fill="#5a3b22"/>${isi}</svg>`;
}
