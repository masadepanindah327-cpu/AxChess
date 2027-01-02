// Hiasan profil: avatar, bingkai, efek nama, efek profil. Semua nilai disaring di sini dan di server.
import { dompet, PAKET } from './koin.js';
import { hiasanBingkai } from './bingkai.js';
import { benderaAman } from './bendera.js';

export { PAKET };
const SET = ['topi', 'natal', 'pesta', 'sultan', 'bunga', 'bara', 'karang', 'berlian', 'drip'];
export const AVATAR = ['', ...SET.flatMap(s => ['wK', 'wN', 'bQ', 'wP'].map(p => `${s}-${p}`))];
const POLA = new RegExp(`^(${SET.join('|')})-[wb][KQRBNP]$`);
const hias = v => PAKET.some(p => p.id === v) ? v : '';

export const gayaAman = g => ({
  avatar: POLA.test(g?.avatar) ? g.avatar : '',
  bingkai: hias(g?.bingkai), nama: hias(g?.nama), efek: hias(g?.efek), bendera: benderaAman(g?.bendera),
  bio: String(g?.bio ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80),
});

const baca = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const tulis = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* diblokir */ } };
export const gayaSaya = () => gayaAman(baca('ax-gaya', {}));
export const simpanGayaLokal = g => tulis('ax-gaya', gayaAman(g));
export const adaGaya = () => baca('ax-gaya', null) !== null;
export const vipSaya = () => baca('ax-vip', false) === true;
export const setVip = v => tulis('ax-vip', v === true);
export const punyaPaket = id => vipSaya() || dompet().punya.includes(`vip-${id}`);

// ID pemain: dari akun kalau sudah masuk, acak di perangkat kalau belum.
export const kodeDari = uid => `AX-${String(uid).replace(/-/g, '').slice(0, 6).toUpperCase()}`;
export function kodeLokal() {
  let k = baca('ax-id', '');
  if (!/^AX-[0-9A-F]{6}$/.test(k)) {
    k = `AX-${[...crypto.getRandomValues(new Uint8Array(3))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    tulis('ax-id', k);
  }
  return k;
}

export const srcAvatar = avatar => {
  if (!POLA.test(avatar)) return 'assets/maskot.svg';
  const [s, p] = avatar.split('-');
  return `assets/bidak/${s}/${p}.svg`;
};
export function avatar(g, ukuran = 72) {
  const a = gayaAman(g), el = document.createElement('span');
  el.className = `ava${a.bingkai ? ` bk-${a.bingkai}` : ''}`;
  el.style.setProperty('--ukuran', `${ukuran}px`);
  const img = Object.assign(document.createElement('img'), { src: srcAvatar(a.avatar), alt: '', width: ukuran, height: ukuran });
  el.append(img);
  if (a.bingkai) el.insertAdjacentHTML('beforeend', hiasanBingkai(a.bingkai));
  return el;
}
export function namaBergaya(teks, g) {
  const a = gayaAman(g), el = document.createElement('span');
  if (a.nama) el.className = `nm nm-${a.nama}`;
  el.textContent = teks;
  return el;
}
export function lapisanEfek(g) {
  const a = gayaAman(g);
  if (!a.efek) return '';
  const lapis = document.createElement('div');
  lapis.className = `pe pe-${a.efek}`;
  lapis.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 14; i++) {
    const x = document.createElement('i');
    x.style.cssText = `left:${(i * 37 + 11) % 96}%;top:${(i * 53 + 7) % 92}%;animation-delay:-${(i * .41).toFixed(2)}s`;
    lapis.append(x);
  }
  return lapis;
}
