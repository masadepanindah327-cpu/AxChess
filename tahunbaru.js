// Pesta Tahun Baru: pertunjukan kembang api, kado sekali setahun, dan kartu ucapan untuk dibagikan.
import { kadoTahun } from './koin.js';
import { calm, play } from './fx.js';

const WARNA = ['#ffd34d', '#ff5d8f', '#5be7ff', '#7dff9b', '#d478ff', '#fff6c8'];
const acak = a => a[Math.floor(Math.random() * a.length)];
// Tahun yang disambut: sepanjang Desember berarti tahun depan.
export const tahunSambut = (d = new Date()) => d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
const sudahTiba = (d = new Date()) => d.getMonth() === 0 && d.getDate() <= 7;
const baca = () => { try { return Number(localStorage.getItem('ax-pesta')) || 0; } catch { return 0; } };

let audio;
const bacaResolusi = () => { try { return (localStorage.getItem('ax-resolusi') || '').slice(0, 60); } catch { return ''; } };
function dentum(settings) {
  if (!settings.sound) return;
  try {
    audio ||= new AudioContext();
    // Browser baru mengizinkan suara setelah layar disentuh.
    if (audio.state !== 'running') { audio.resume(); return; }
    const t = audio.currentTime, panjang = .7;
    const buf = audio.createBuffer(1, audio.sampleRate * panjang, audio.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3 * (Math.random() < .02 ? 4 : 1);
    const src = audio.createBufferSource(), saring = audio.createBiquadFilter(), gain = audio.createGain();
    src.buffer = buf;
    saring.type = 'lowpass';
    saring.frequency.setValueAtTime(2600, t);
    saring.frequency.exponentialRampToValueAtTime(180, t + panjang);
    gain.gain.value = .5 * (settings.sfx ?? .9);
    src.connect(saring).connect(gain).connect(audio.destination);
    src.start(t);
  } catch { /* tanpa audio */ }
}

function ledak(api, x, y) {
  const warna = acak(WARNA), dua = acak(WARNA), hati = Math.random() < .15, n = 46;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, v = 1.6 + Math.random() * 1.6;
    const [vx, vy] = hati
      ? [16 * Math.sin(a) ** 3 / 6, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 6]
      : [Math.cos(a) * v, Math.sin(a) * v];
    api.push({ x, y, vx, vy, umur: 1, warna: i % 3 ? warna : dua });
  }
}

function terompet(settings) {
  if (!settings.sound || audio?.state !== 'running') return;
  [523, 659, 784, 1047, 784, 1047].forEach((nada, i) => {
    const t = audio.currentTime + i * .16, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = nada;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.22 * (settings.sfx ?? .9), t + .03);
    g.gain.exponentialRampToValueAtTime(.0001, t + (i === 5 ? .9 : .2));
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 1);
  });
}

// Angka tahun disusun dari percikan: titik-titiknya diambil dari tulisan di kanvas bayangan.
function susunTahun(api, lebar, tinggi, teks) {
  const c = Object.assign(document.createElement('canvas'), { width: lebar, height: tinggi }), g = c.getContext('2d', { willReadFrequently: true });
  const ukuran = Math.min(lebar * .34, 260);
  g.font = `900 ${ukuran}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(teks, lebar / 2, tinggi * .3);
  const data = g.getImageData(0, 0, lebar, tinggi).data, jarak = Math.max(5, Math.round(ukuran / 26));
  for (let y = 0; y < tinggi; y += jarak) for (let x = 0; x < lebar; x += jarak) {
    if (data[(y * lebar + x) * 4 + 3] < 128) continue;
    api.push({ x: lebar / 2, y: tinggi * .3, tx: x, ty: y, diam: 190, vx: (Math.random() - .5) * .8, vy: Math.random() * -.4, umur: 1, warna: Math.random() < .2 ? '#fff6c8' : '#ffd34d' });
  }
}

// Kanvas tunggal, jauh lebih ringan daripada ratusan elemen.
function pertunjukan(kanvas, settings) {
  const g = kanvas.getContext('2d'), api = [];
  let jalan = true, lalu = 0, berikut = 0, tulisan = performance.now() + 900;
  const ukur = () => { kanvas.width = kanvas.clientWidth; kanvas.height = kanvas.clientHeight; };
  ukur();
  addEventListener('resize', ukur);
  const tembak = (x = kanvas.width * (.15 + Math.random() * .7), y = kanvas.height * (.1 + Math.random() * .35)) => { ledak(api, x, y); dentum(settings); };
  const gambar = now => {
    if (!jalan) return;
    const dt = Math.min(3, (now - lalu) / 16.7 || 1);
    lalu = now;
    if (now > berikut) { tembak(); berikut = now + 650 + Math.random() * 700; }
    if (now > tulisan) { susunTahun(api, kanvas.width, kanvas.height, String(tahunSambut())); dentum(settings); tulisan = now + 9000; }
    // Jejak memudar: sisakan sebagian gambar sebelumnya.
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgb(0 0 0/.22)';
    g.fillRect(0, 0, kanvas.width, kanvas.height);
    g.globalCompositeOperation = 'lighter';
    for (let i = api.length - 1; i >= 0; i--) {
      const p = api[i];
      if (p.diam > 0) {
        const tarik = 1 - .9 ** dt;
        p.x += (p.tx - p.x) * tarik; p.y += (p.ty - p.y) * tarik; p.diam -= dt;
      } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .035 * dt; p.vx *= .985; p.umur -= .013 * dt; }
      if (p.umur <= 0) { api.splice(i, 1); continue; }
      g.globalAlpha = p.umur;
      g.fillStyle = p.warna;
      g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    requestAnimationFrame(gambar);
  };
  requestAnimationFrame(gambar);
  return { tembak, stop: () => { jalan = false; removeEventListener('resize', ukur); } };
}

async function gambarKartu({ profile, load }) {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), g = c.getContext('2d');
  const latar = g.createLinearGradient(0, 0, 0, 1350);
  latar.addColorStop(0, '#0b1030');
  latar.addColorStop(1, '#2a1c4a');
  g.fillStyle = latar;
  g.fillRect(0, 0, 1080, 1350);
  for (const [x, y, warna] of [[210, 230, '#ffd34d'], [860, 170, '#5be7ff'], [900, 520, '#ff5d8f'], [160, 500, '#7dff9b']]) {
    g.strokeStyle = g.fillStyle = warna;
    g.lineWidth = 5;
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, r = i % 2 ? 130 : 95;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45);
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.stroke();
      g.beginPath();
      g.arc(x + Math.cos(a) * (r + 16), y + Math.sin(a) * (r + 16), 5, 0, 7);
      g.fill();
    }
  }
  const tulis = (teks, y, ukuran, warna = '#fff', tebal = 800) => {
    g.fillStyle = warna;
    g.font = `${tebal} ${ukuran}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(teks, 540, y, 960);
  };
  try {
    const maskot = new Image();
    maskot.src = 'assets/maskot-baru.svg';
    await maskot.decode();
    g.drawImage(maskot, 340, 190, 400, 400);
  } catch { /* kartu tetap jadi tanpa maskot */ }
  tulis('Selamat Tahun Baru', 720, 76);
  tulis(String(tahunSambut()), 940, 230, '#ffd34d');
  tulis(`dari ${profile.name}`, 1040, 54);
  tulis(`${profile.menang} menang, rating puzzle ${Math.round(Number(load('ax-rating', 600))) || 600}`, 1120, 38, '#b9c2e8', 500);
  const resolusi = bacaResolusi();
  if (resolusi) tulis(`Resolusi: ${resolusi}`, 1180, 36, '#ffd34d', 600);
  tulis('www.axchess.web.id', 1240, 40, '#fff', 700);
  tulis('made by Axac', 1295, 30, '#b9c2e8', 500);
  return new Promise(r => c.toBlob(r, 'image/png'));
}

async function bagikan(tools, say) {
  say('Membuat kartu...');
  const blob = await gambarKartu(tools);
  const file = new File([blob], `axchess-${tahunSambut()}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return say(''); }
    catch (e) { if (e.name === 'AbortError') return say(''); }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  say('Kartu disimpan ke folder unduhan.');
}

// coba: pratinjau admin, tanpa kado dan tanpa menandai pesta sudah dilihat.
export function bukaPesta(tools, coba = false) {
  if (document.querySelector('#pesta')) return;
  const { settings, profile } = tools, tahun = tahunSambut(), tiba = coba || sudahTiba();
  const d = document.createElement('dialog');
  d.id = 'pesta';
  d.setAttribute('aria-labelledby', 'pesta-judul');
  d.innerHTML = `<canvas aria-hidden="true"></canvas><div class="isi"><h2 id="pesta-judul">${tiba ? `Selamat Tahun Baru ${tahun}!` : `Menuju ${tahun}`}</h2>
    <p id="pesta-teks"></p><p class="muted" id="pesta-status" role="status">${calm(settings) ? '' : 'Ketuk langit untuk menembakkan kembang api.'}</p>
    <label class="field">Resolusi ${tahun} <input id="pesta-resolusi" maxlength="60" placeholder="Naik ke Elo 1200" autocomplete="off"></label>
    <div class="row"><button type="button" id="pesta-kartu" autofocus>Bagikan kartu ucapan</button><button type="button" id="pesta-tutup">Tutup</button></div></div>`;
  document.body.append(d);
  const kado = tiba && !coba ? kadoTahun(tahun) : 0;
  d.querySelector('#pesta-teks').textContent = kado ? `${profile.name}, ini kado ${tahun} untukmu: ${kado} koin.` : `${profile.name}, semoga ${tahun} penuh skakmat.`;
  d.showModal();
  const isian = d.querySelector('#pesta-resolusi');
  isian.value = bacaResolusi();
  isian.oninput = () => { try { localStorage.setItem('ax-resolusi', isian.value.trim()); } catch { /* diblokir */ } };
  if (tiba) terompet(settings);
  const kanvas = d.querySelector('canvas'), show = calm(settings) ? null : pertunjukan(kanvas, settings);
  kanvas.onpointerdown = e => show?.tembak(e.offsetX, e.offsetY);
  d.querySelector('#pesta-kartu').onclick = () => bagikan(tools, t => { d.querySelector('#pesta-status').textContent = t; }).catch(() => { d.querySelector('#pesta-status').textContent = 'Kartu gagal dibuat di perangkat ini.'; });
  d.querySelector('#pesta-tutup').onclick = () => d.close();
  d.onclose = () => { show?.stop(); d.remove(); };
  if (tiba && !coba) try { localStorage.setItem('ax-pesta', tahun); } catch { /* diblokir */ }
}

// Sepuluh detik terakhir: angka besar selayar penuh, lalu pestanya.
export function hitungDetik(tools, target, coba = false) {
  const d = document.createElement('dialog');
  d.id = 'detik';
  d.setAttribute('aria-label', 'Hitung mundur pergantian tahun');
  d.innerHTML = `<p>Menuju ${tahunSambut()}</p><b role="timer"></b><button type="button">Tutup</button>`;
  document.body.append(d);
  const angka = d.querySelector('b');
  let lama = 0;
  const maju = () => {
    const sisa = Math.ceil((target - Date.now()) / 1000);
    if (sisa <= 0) { d.close(); bukaPesta(tools, coba); return; }
    if (sisa === lama) return;
    lama = sisa;
    angka.textContent = sisa;
    angka.getAnimations().forEach(a => a.cancel());
    if (!calm(tools.settings)) angka.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    play('tick', tools.settings);
  };
  const timer = setInterval(maju, 100);
  d.querySelector('button').onclick = () => d.close();
  d.onclose = () => { clearInterval(timer); d.remove(); };
  d.showModal();
  maju();
}

// Tengah malam (atau pertama kali dibuka di awal Januari) pestanya muncul sendiri.
// Tidak memotong permainan: ditunda selama papan atau dialog lain masih terbuka.
export function pantauPesta(tools) {
  let dihitung = false;
  setInterval(() => {
    if (tools.settings.musim === false || document.hidden || document.querySelector('#view #board, dialog[open]')) return;
    const kini = new Date();
    if (kini.getMonth() === 11 && kini.getDate() === 31) {
      const target = new Date(kini.getFullYear() + 1, 0, 1).getTime();
      if (!dihitung && target - kini <= 10000) { dihitung = true; hitungDetik(tools, target); }
      return;
    }
    if (sudahTiba() && baca() !== tahunSambut()) bukaPesta(tools);
  }, 500);
}
