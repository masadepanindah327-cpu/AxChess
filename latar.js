// Latar bergerak di belakang layar. Hanya animasi transform dan opacity supaya ringan.
// Mati di mode kentang dan "kurangi gerakan"; disembunyikan CSS selama ada papan.
import { piece } from './board.js';

let kini = '';
// Lentera dan bulan sabit, digambar sendiri.
const LENTERA = '<svg viewBox="0 0 40 64"><path d="M20 0v10" stroke="#e3b23c" stroke-width="2"/><path d="M10 18 20 9l10 9z" fill="#e3b23c"/><path d="M10 18h20l5 16-7 18H12L5 34z" fill="#2e9e6b" stroke="#e3b23c" stroke-width="2"/><path d="M20 24c5 5 6 11 0 20-6-9-5-15 0-20z" fill="#ffe9a8"/><path d="M13 52h14l-3 7h-8z" fill="#e3b23c"/></svg>';
const SABIT = '<svg viewBox="0 0 40 40"><path d="M26 4a17 17 0 1 0 10 27A14 14 0 0 1 26 4z" fill="#ffe9a8"/></svg>';
const acak = (a, b) => a + Math.random() * (b - a);

export function latar(settings) {
  const diam = settings.hp === 'kentang' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Selama tema Ramadhan, latar bawaan (bidak) berganti lentera.
  const jenis = diam ? 'mati' : settings.latar === 'bidak' && document.body.dataset.musim === 'ramadhan' ? 'lentera' : settings.latar;
  const kunci = `${jenis}:${settings.hp}:${settings.bidak}`;
  if (kunci === kini) return;
  kini = kunci;
  document.querySelector('.latar')?.remove();
  if (!['bidak', 'papan', 'bintang', 'lentera'].includes(jenis)) return;
  const lapis = document.createElement('div');
  lapis.className = `latar latar-${jenis}`;
  lapis.setAttribute('aria-hidden', 'true');
  const banyak = settings.hp === 'tinggi' ? 2 : 1;
  if (jenis === 'papan') lapis.append(document.createElement('b'));
  else for (let i = 0; i < (jenis === 'bintang' ? 30 : 8) * banyak; i++) {
    const el = document.createElement('i'), lama = jenis === 'bintang' ? acak(3, 8) : acak(18, 34);
    let besar = acak(2, 4);
    if (jenis === 'bidak') {
      besar = acak(34, 84);
      el.innerHTML = piece({ color: 'w', type: 'pnbrqk'[i % 6] });
    } else if (jenis === 'lentera') {
      besar = acak(30, 60);
      el.innerHTML = i % 3 ? LENTERA : SABIT;
    }
    // Delay negatif: layar langsung terisi, tidak menunggu dari bawah.
    el.style.cssText = `left:${acak(0, 94)}%;width:${besar}px;height:${besar}px;animation-duration:${lama}s;animation-delay:-${acak(0, lama)}s`;
    if (jenis === 'bintang') el.style.top = `${acak(0, 98)}%`;
    lapis.append(el);
  }
  document.body.prepend(lapis);
}
