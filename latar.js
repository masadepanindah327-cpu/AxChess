// Latar bergerak di belakang layar. Hanya animasi transform dan opacity supaya ringan.
// Mati di mode kentang dan "kurangi gerakan"; disembunyikan CSS selama ada papan.
import { piece } from './board.js';

let kini = '';
const acak = (a, b) => a + Math.random() * (b - a);

export function latar(settings) {
  const diam = settings.hp === 'kentang' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const jenis = diam ? 'mati' : settings.latar;
  const kunci = `${jenis}:${settings.hp}:${settings.bidak}`;
  if (kunci === kini) return;
  kini = kunci;
  document.querySelector('.latar')?.remove();
  if (!['bidak', 'papan', 'bintang'].includes(jenis)) return;
  const lapis = document.createElement('div');
  lapis.className = `latar latar-${jenis}`;
  lapis.setAttribute('aria-hidden', 'true');
  const banyak = settings.hp === 'tinggi' ? 2 : 1;
  if (jenis === 'papan') lapis.append(document.createElement('b'));
  else for (let i = 0; i < (jenis === 'bidak' ? 8 : 30) * banyak; i++) {
    const el = document.createElement('i'), lama = jenis === 'bidak' ? acak(18, 34) : acak(3, 8);
    let besar = acak(2, 4);
    if (jenis === 'bidak') {
      besar = acak(34, 84);
      el.innerHTML = piece({ color: 'w', type: 'pnbrqk'[i % 6] });
    }
    // Delay negatif: layar langsung terisi, tidak menunggu dari bawah.
    el.style.cssText = `left:${acak(0, 94)}%;width:${besar}px;height:${besar}px;animation-duration:${lama}s;animation-delay:-${acak(0, lama)}s`;
    if (jenis === 'bintang') el.style.top = `${acak(0, 98)}%`;
    lapis.append(el);
  }
  document.body.prepend(lapis);
}
