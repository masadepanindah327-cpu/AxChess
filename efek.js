// Efek papan dan sentuhan. Hanya transform dan opacity, supaya ringan di HP biasa.
import { calm } from './fx.js';

// 0 = mati, 1 = ringan, 2 = penuh. Mode Kentang dan "kurangi gerakan" selalu mati.
export const tingkat = settings => calm(settings) || settings.efek === 'mati' ? 0 : settings.efek === 'ringan' ? 1 : 2;

// Satu lapisan di atas petak; koordinatnya persen papan, jadi ikut ukuran layar apa pun.
function lapisan(el) {
  let l = el.querySelector(':scope > .fx');
  if (!l) {
    l = document.createElement('div');
    l.className = 'fx';
    l.setAttribute('aria-hidden', 'true');
    el.append(l);
  }
  return l;
}
function butir(el, kelas, [x, y], keyframes, opsi) {
  const s = document.createElement('span');
  s.className = kelas;
  s.style.left = `${x}%`;
  s.style.top = `${y}%`;
  lapisan(el).append(s);
  s.animate(keyframes, { fill: 'both', ...opsi }).onfinish = () => s.remove();
  return s;
}

const tengah = 'translate(-50%,-50%)';

// Garis cahaya dari petak asal ke tujuan.
export function jejak(el, dari, ke) {
  const dx = ke[0] - dari[0], dy = ke[1] - dari[1];
  const s = butir(el, 'fx-jejak', dari, [{ opacity: .9 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
  s.style.width = `${Math.hypot(dx, dy)}%`;
  s.style.transform = `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`;
}

export function gelombang(el, di, kelas = '', besar = 2.4, lama = 480) {
  butir(el, `fx-cincin ${kelas}`, di, [
    { transform: `${tengah} scale(.35)`, opacity: 1 },
    { transform: `${tengah} scale(${besar})`, opacity: 0 },
  ], { duration: lama, easing: 'cubic-bezier(.15,.7,.3,1)' });
}

// Pecahan bidak yang dimakan, warnanya mengikuti bidak itu.
export function pecah(el, di, warna, jumlah) {
  for (let i = 0; i < jumlah; i++) {
    const sudut = i / jumlah * Math.PI * 2 + Math.random() * .6, jauh = 160 + Math.random() * 280;
    const x = Math.cos(sudut) * jauh, y = Math.sin(sudut) * jauh, putar = Math.random() * 540 - 270;
    butir(el, `fx-pecah ${warna}`, di, [
      { transform: `${tengah} translate(0,0) rotate(0) scale(1.2)`, opacity: 1 },
      { transform: `${tengah} translate(${x}%,${y}%) rotate(${putar}deg) scale(.8)`, opacity: 1, offset: .6 },
      { transform: `${tengah} translate(${x * 1.2}%,${y * 1.2 + 190}%) rotate(${putar * 1.5}deg) scale(.2)`, opacity: 0 },
    ], { duration: 520 + Math.random() * 220, easing: 'cubic-bezier(.2,.6,.4,1)' });
  }
}

// Gambar partikel dari Kenney Particle Pack (CC0); ukuran dalam persen papan.
export function sprite(el, di, nama, ukuran, lama, putar = 60) {
  const s = butir(el, `fx-sprite ${nama}`, di, [
    { transform: `${tengah} scale(.4) rotate(0deg)`, opacity: 0 },
    { transform: `${tengah} scale(1) rotate(${putar / 2}deg)`, opacity: 1, offset: .3 },
    { transform: `${tengah} scale(1.35) rotate(${putar}deg)`, opacity: 0 },
  ], { duration: lama, easing: 'ease-out' });
  s.style.width = s.style.height = `${ukuran}%`;
}

// Tiang cahaya untuk promosi.
export function pilar(el, di) {
  butir(el, 'fx-pilar', di, [
    { transform: 'translate(-50%,-85%) scaleY(0)', opacity: 0 },
    { transform: 'translate(-50%,-85%) scaleY(1)', opacity: 1, offset: .35 },
    { transform: 'translate(-50%,-85%) scaleY(1.1) scaleX(.2)', opacity: 0 },
  ], { duration: 800, easing: 'ease-out' });
}

export const kilat = (el, kelas) => butir(el, `fx-kilat ${kelas}`, [0, 0], [{ opacity: .75 }, { opacity: 0 }], { duration: 560, easing: 'ease-out' });

export function guncang(el, kuat) {
  el.animate([0, -1, 1, -.6, .6, -.3, 0].map(n => ({ translate: `${n * kuat}px ${n * kuat / 2}px` })), { duration: 340, easing: 'linear' });
}

// Bidak mendarat: sedikit gepeng lalu kembali.
export const mendarat = bidak => bidak?.animate([
  { transform: 'scale(1.14,.82) translateY(6%)' }, { transform: 'scale(.94,1.07) translateY(-3%)', offset: .55 }, { transform: 'none' },
], { duration: 220, easing: 'ease-out' });

// Riak di titik sentuh tombol. Elemen lepas di body, jadi isi tombol tidak berubah.
export function riakSentuh(settings) {
  addEventListener('pointerdown', e => {
    const t = e.target.closest?.('button, .card, .tabs a');
    if (!t || t.disabled || t.classList.contains('sq') || !tingkat(settings())) return;
    const s = document.createElement('span');
    s.className = 'riak';
    s.style.left = `${e.clientX}px`;
    s.style.top = `${e.clientY}px`;
    // Di dalam dialog modal, elemen di body tertutup lapisan dialog.
    (t.closest('dialog') || document.body).append(s);
    s.animate([{ transform: 'scale(.2)', opacity: .55 }, { transform: 'scale(1)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => s.remove();
  }, { passive: true });
}
