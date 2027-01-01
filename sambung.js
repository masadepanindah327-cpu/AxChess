// Lanjutkan game lawan bot yang ditinggal. Disimpan di perangkat ini saja.
const KUNCI = 'ax-lanjut';
const aman = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function baca() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI));
    return d && typeof d.lawan?.name === 'string' && Array.isArray(d.langkah) && d.langkah.length ? d : null;
  } catch { return null; }
}
export function simpanSambung(data) {
  try { data ? localStorage.setItem(KUNCI, JSON.stringify(data)) : localStorage.removeItem(KUNCI); } catch { /* diblokir */ }
}
export function kartuSambung() {
  const d = baca();
  return d ? `<button type="button" class="card baru" id="sambung"><span><b>Lanjutkan game</b><small>Lawan ${aman(d.lawan.name)}, ${d.langkah.length} langkah sudah jalan</small></span></button>` : '';
}
export function lanjutkan() {
  const d = baca();
  if (!d) return;
  sessionStorage.setItem('ax-bot', JSON.stringify(d.lawan));
  sessionStorage.removeItem('ax-start');
  d.fen ? sessionStorage.setItem('ax-fen', d.fen) : sessionStorage.removeItem('ax-fen');
  sessionStorage.setItem('ax-sambung', '1');
  location.hash = '#/lawan';
}
// Dipakai sekali: tombol Ulang sesudahnya mulai dari awal.
export function ambilSambung() {
  if (!sessionStorage.getItem('ax-sambung')) return null;
  sessionStorage.removeItem('ax-sambung');
  return baca();
}
