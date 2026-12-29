// Pemutar melayang: piringan kecil yang bisa digeser, dibuka jadi kartu, dan ditutup.
import { isPlaying, info, jeda, pindah } from './music.js';

const IKON = {
  nada: 'M9 18V5l10-2v13M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zm10-2a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z',
  mundur: 'M6 5v14M19 5l-9 7 9 7z', maju: 'M18 5v14M5 5l9 7-9 7z',
  main: 'M7 4l13 8-13 8z', jeda: 'M8 5v14M16 5v14', tutup: 'M6 6l12 12M18 6L6 18',
};
const ikon = nama => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[nama]}"/></svg>`;
let el, buka = false, ditutup = false, aktif = false, url = '', sampul = null, posisi = null;

function jepit() {
  if (!posisi || !el) return;
  const { width, height } = el.getBoundingClientRect();
  posisi.x = Math.max(4, Math.min(innerWidth - width - 4, posisi.x));
  posisi.y = Math.max(4, Math.min(innerHeight - height - 62, posisi.y));
  Object.assign(el.style, { left: `${posisi.x}px`, top: `${posisi.y}px`, right: 'auto', bottom: 'auto' });
}

function gambar() {
  const lagu = info();
  if (!el) return;
  el.hidden = !aktif || ditutup || !lagu;
  if (el.hidden) return;
  if (lagu.cover !== sampul) {
    if (url) URL.revokeObjectURL(url);
    sampul = lagu.cover;
    url = sampul ? URL.createObjectURL(sampul) : '';
  }
  el.classList.toggle('buka', buka);
  el.classList.toggle('putar', isPlaying() && !lagu.jeda);
  const piring = el.querySelector('.piring');
  piring.innerHTML = url ? '<img alt="">' : ikon('nada');
  if (url) piring.firstChild.src = url;
  piring.setAttribute('aria-label', buka ? 'Kecilkan pemutar' : 'Buka pemutar');
  piring.setAttribute('aria-expanded', buka);
  el.querySelector('b').textContent = lagu.name;
  const tombol = el.querySelector('[data-aksi="jeda"]');
  tombol.innerHTML = ikon(lagu.jeda ? 'main' : 'jeda');
  tombol.setAttribute('aria-label', lagu.jeda ? 'Putar' : 'Jeda');
  jepit();
}

function pasang() {
  el = document.createElement('div');
  el.id = 'pemutar';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Pemutar musik');
  el.innerHTML = `<button type="button" class="piring"></button><div class="isi"><b></b><span>
    <button type="button" data-aksi="mundur" aria-label="Lagu sebelumnya">${ikon('mundur')}</button>
    <button type="button" data-aksi="jeda"></button>
    <button type="button" data-aksi="maju" aria-label="Lagu berikutnya">${ikon('maju')}</button></span></div>
    <button type="button" data-aksi="tutup" aria-label="Tutup pemutar">${ikon('tutup')}</button>`;
  document.body.append(el);
  let geser = null, digeser = false;
  el.addEventListener('pointerdown', e => {
    if (!e.target.closest('.piring')) return;
    const r = el.getBoundingClientRect();
    geser = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, id: e.pointerId };
    digeser = false;
  });
  addEventListener('pointermove', e => {
    if (!geser || e.pointerId !== geser.id || (!digeser && Math.hypot(e.clientX - geser.x, e.clientY - geser.y) < 6)) return;
    digeser = true;
    posisi = { x: e.clientX - geser.dx, y: e.clientY - geser.dy };
    jepit();
  });
  for (const jenis of ['pointerup', 'pointercancel']) addEventListener(jenis, () => { geser = null; });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('piring')) { if (!digeser) { buka = !buka; gambar(); } digeser = false; return; }
    const aksi = b.dataset.aksi;
    if (aksi === 'tutup') { ditutup = true; gambar(); } else if (aksi === 'jeda') jeda(); else pindah(aksi === 'maju' ? 1 : -1);
  });
  addEventListener('resize', jepit);
  document.addEventListener('ax-lagu', gambar);
}

// Dipanggil tiap setelan berubah. Menyalakan musik lagi memunculkan pemutar yang sudah ditutup.
export function pemutar(musikHidup, dipakai) {
  if (!el) pasang();
  const mau = musikHidup && dipakai;
  if (mau && !aktif) ditutup = false;
  aktif = mau;
  gambar();
}
