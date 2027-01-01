// Tema musiman: Natal (20-30 Des), Tahun Baru (31 Des-7 Jan), dan Ramadhan (H-7 sampai seminggu Syawal). Admin bisa memaksa lewat server atau mencoba di HP sendiri.
import { request } from './auth.js';
import { simpanRamadhan, faseRamadhan } from './ramadhan.js';
import { latar } from './latar.js';

export function musimTanggal(d = new Date()) {
  const bulan = d.getMonth(), tgl = d.getDate();
  if (bulan === 11 && tgl >= 20 && tgl <= 30) return 'natal';
  if ((bulan === 11 && tgl === 31) || (bulan === 0 && tgl <= 7)) return 'baru';
  return faseRamadhan(d) ? 'ramadhan' : '';
}

const baca = key => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
let server = baca('ax-musim-server') || 'auto', efek = '', setelan = {}, timer;

export function musim() {
  if (setelan.musim === false) return '';
  const pilih = baca('ax-uji-musim') || server;
  return pilih === 'auto' ? musimTanggal() : pilih === 'mati' ? '' : pilih;
}
// Maskot berkostum hanya ada untuk Natal dan Tahun Baru.
export const maskot = () => `assets/maskot${['natal', 'baru'].includes(musim()) ? `-${musim()}` : ''}.svg`;
export const SALAM = { natal: 'Selamat Natal!', baru: 'Selamat Tahun Baru!', ramadhan: 'Marhaban ya Ramadhan' };
export function pesanMusim() {
  if (musim() === 'natal') return 'Salju turun di AxChess sampai 30 Desember.';
  if (musim() === 'baru') return 'Semoga tahun ini banyak skakmat.';
  return { puasa: 'Misi puasa ada di layar Misi dan hadiah.', fitri: 'Selamat berkumpul bersama keluarga.' }[faseRamadhan()] || 'Sebentar lagi puasa. Siapkan pembukaan andalanmu.';
}

// 26-30 Desember: hitung hari. 31 Desember: hitung mundur sampai detik.
export function hitungMundur(now = new Date()) {
  if (now.getMonth() !== 11 || now.getDate() < 26) return '';
  if (now.getDate() < 31) return `${32 - now.getDate()} hari lagi menuju ${now.getFullYear() + 1}`;
  const s = Math.max(0, Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000));
  return `${Math.floor(s / 3600)} jam ${Math.floor(s / 60) % 60} menit ${s % 60} detik menuju ${now.getFullYear() + 1}`;
}

const boleh = () => setelan.hp !== 'kentang' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function kembangApi(x = .15 + Math.random() * .7, y = .1 + Math.random() * .35) {
  const warna = ['#ffd34d', '#ff5d8f', '#5be7ff', '#7dff9b', '#d478ff'][Math.floor(Math.random() * 5)];
  for (let i = 0; i < 18; i++) {
    const titik = document.createElement('i'), a = i / 18 * Math.PI * 2, jauh = 50 + Math.random() * 60;
    titik.className = 'api';
    titik.style.cssText = `left:${x * 100}%;top:${y * 100}%;background:${warna}`;
    document.body.append(titik);
    titik.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * jauh}px,${Math.sin(a) * jauh + 30}px) scale(.3)`, opacity: 0 }],
      { duration: 900, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => titik.remove();
  }
}

export function terapkanMusim(settings = setelan) {
  setelan = settings;
  const kini = musim();
  document.body.dataset.musim = kini;
  latar(settings);
  const mau = kini && boleh() ? `${kini}:${setelan.hp}` : '';
  if (mau === efek) return;
  efek = mau;
  clearInterval(timer);
  document.querySelector('.salju')?.remove();
  if (!mau || kini === 'ramadhan') return;
  if (kini === 'natal') {
    const layer = document.createElement('div');
    layer.className = 'salju';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (setelan.hp === 'tinggi' ? 32 : 14); i++) {
      const s = document.createElement('i'), besar = 3 + Math.random() * 5;
      s.style.cssText = `left:${Math.random() * 100}%;width:${besar}px;height:${besar}px;opacity:${.25 + Math.random() * .4};animation-duration:${7 + Math.random() * 9}s;animation-delay:-${Math.random() * 16}s`;
      layer.append(s);
    }
    document.body.append(layer);
  } else {
    const tembak = () => { if (!document.hidden && !document.querySelector('#view #board')) kembangApi(); };
    tembak();
    timer = setInterval(tembak, 2600);
  }
}

export function muatMusimServer() {
  return request('/rest/v1/announcements?select=musim,ramadhan').then(([a]) => {
    simpanRamadhan(a?.ramadhan);
    server = a?.musim || 'auto';
    try { localStorage.setItem('ax-musim-server', server); } catch { /* diblokir */ }
    terapkanMusim();
  }).catch(() => { /* tanpa internet: pakai tanggal */ });
}
