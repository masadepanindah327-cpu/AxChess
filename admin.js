import { lencana } from './gelar.js';
// Tombol melayang admin: bisa digeser ke mana saja. Hak admin selalu diperiksa lagi di server.
import { stored, isAdmin, adminRpc } from './auth.js';
import { aktif } from './board.js';
import { analyse } from './engine.js';
import { Chess } from './vendor/chess.js';
import { tambahKoin, bukaSemua } from './koin.js';

// Dibaca layar lawan bot. Alat mesin tidak pernah tersedia di mabar online.
export const opts = { peek: false, auto: false, arrows: 1, ms: 0 };
let bot = null, root = null, checked;

export function setBot(tools) { bot = tools; if (root) draw(); }

// Foto tombol disimpan di perangkat ini saja, tidak diunggah.
function face() {
  const button = root.querySelector('#pill-button');
  let url = null;
  try { url = localStorage.getItem('ax-pill-img'); } catch { /* diblokir */ }
  button.style.backgroundImage = url ? `url("${url}")` : '';
  button.textContent = url ? '' : 'AX';
}

function pickFace(file, say) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'), side = Math.min(img.width, img.height);
      canvas.width = canvas.height = 128;
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      try { localStorage.setItem('ax-pill-img', canvas.toDataURL('image/jpeg', .85)); face(); say('Foto tombol diganti.'); }
      catch { say('Foto tidak bisa disimpan.'); }
    };
    img.onerror = () => say('Berkas itu bukan gambar.');
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

const read = () => { try { return JSON.parse(localStorage.getItem('ax-pill')) || {}; } catch { return {}; } };

// Panggil tiap ganti layar: tombol muncul atau hilang mengikuti akun yang masuk.
export async function refreshAdmin() {
  const uid = stored()?.user.id || null;
  if (uid === checked) return;
  checked = uid;
  const ok = uid && await isAdmin();
  if (uid !== checked) return;
  if (ok === null) { checked = undefined; return; }
  if (ok && !root) build();
  if (!ok) { root?.remove(); root = null; Object.assign(opts, { peek: false, auto: false }); }
}

function build() {
  root = document.createElement('div');
  root.id = 'pill';
  root.innerHTML = '<button type="button" id="pill-button" aria-label="Alat admin" aria-expanded="false">AX</button><div id="pill-panel" hidden></div>';
  document.body.append(root);
  const button = root.querySelector('#pill-button'), panel = root.querySelector('#pill-panel');
  const place = (x, y) => {
    const max = [innerWidth - button.offsetWidth - 4, innerHeight - button.offsetHeight - 4];
    const [px, py] = [Math.min(max[0], Math.max(4, x)), Math.min(max[1], Math.max(4, y))];
    button.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    return [px, py];
  };
  const saved = read();
  let pos = place(saved.x ?? innerWidth, saved.y ?? innerHeight * .6), moved = false;
  button.onpointerdown = e => {
    const dx = e.clientX - pos[0], dy = e.clientY - pos[1];
    moved = false;
    button.setPointerCapture(e.pointerId);
    button.onpointermove = ev => {
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      moved = true;
      pos = place(ev.clientX - dx, ev.clientY - dy);
    };
  };
  button.onpointerup = button.onpointercancel = () => {
    button.onpointermove = null;
    try { localStorage.setItem('ax-pill', JSON.stringify({ x: pos[0], y: pos[1] })); } catch { /* diblokir */ }
  };
  const toggle = open => { panel.hidden = !open; button.setAttribute('aria-expanded', open); if (open) draw(); };
  button.onclick = () => { if (!moved) toggle(panel.hidden); moved = false; };
  root.onkeydown = e => { if (e.key === 'Escape') { toggle(false); button.focus(); } };
  addEventListener('resize', () => { pos = place(...pos); });
  addEventListener('hashchange', () => { if (root && !panel.hidden) draw(); if (root) hitungLaporan(); });
  face();
  draw();
  hitungLaporan();
}

// Angka kecil di tombol admin kalau ada laporan yang belum diurus.
async function hitungLaporan() {
  try {
    const { laporan } = await adminRpc('admin_statistik', {});
    const button = root?.querySelector('#pill-button');
    if (button) laporan ? button.dataset.laporan = laporan : delete button.dataset.laporan;
  } catch { /* tanpa internet */ }
}

const choice = (id, label, list, value) => `<label class="field">${label} <select id="${id}">${list.map(([v, t]) => `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;

// Satu kali saran untuk papan di layar (bukan mabar: papan online tidak didaftarkan).
async function suggest(say) {
  const here = aktif;
  if (!here?.el.isConnected || location.hash.startsWith('#/online')) { say('Tidak ada papan di layar ini.'); return; }
  const parts = here.game.fen().split(' '), side = document.querySelector('#side')?.value;
  if (side) parts[1] = side;
  const fen = parts.join(' ');
  try { if (!new Chess(fen).moves().length) { say('Tidak ada langkah di posisi ini.'); return; } }
  catch { say('Posisi belum sah.'); return; }
  say('Menghitung...');
  try {
    const m = await analyse(fen, opts.ms, opts.arrows);
    if (aktif !== here || !here.el.isConnected) return;
    here.board.hint(m.lines.slice(0, opts.arrows));
    say(`Saran ${m.from}-${m.to}`);
  } catch { say('Mesin catur gagal. Coba lagi.'); }
}

function draw() {
  const panel = root.querySelector('#pill-panel');
  panel.innerHTML = `<div class="pill-head"><b>Alat admin</b><button type="button" id="pill-close">Tutup</button></div>
    <a class="card" href="#/admin" id="to-room"><span><b>Buka room admin</b><small>Laporan, pemain, game, turnamen</small></span></a>
    <div class="row pintas"><a href="#/admin/pemain">Laporan</a><a href="#/admin/game">Game jalan</a><a href="#/admin/turnamen">Turnamen</a></div>
    <details open><summary>Mesin (lawan bot)</summary>${bot ? `
      <div class="row"><button type="button" id="peek" aria-pressed="${opts.peek}">Panah saran</button><button type="button" id="auto" aria-pressed="${opts.auto}">Main otomatis</button></div>
      ${choice('arrows', 'Jumlah panah', [[1, '1'], [2, '2'], [3, '3']], opts.arrows)}
      ${choice('ms', 'Kekuatan', [[300, 'Cepat'], [1000, 'Sedang'], [3000, 'Kuat'], [8000, 'Maksimal'], [0, 'Dewa NNUE (40 MB)']], opts.ms)}
      <div class="row"><button type="button" id="best">Jalankan 1 langkah terbaik</button>${bot.tambah ? '<button type="button" id="plus">Jamku +1 menit</button>' : ''}<button type="button" id="lemah" aria-pressed="${!!bot.lemahAktif}">Bot jadi lemah</button></div>
      <div class="row"><button type="button" id="win">Menangkan game</button><button type="button" id="fen">Salin FEN</button><button type="button" id="pgn">Salin PGN</button></div>`
    : `${location.hash.startsWith('#/online') ? '<p class="muted">Alat mesin mati di mabar online.</p>'
      : '<div class="row"><button type="button" id="suggest">Saran langkah di papan ini</button></div><p class="muted">Main otomatis dan menang hanya di game lawan bot.</p>'}`}</details>
    <details><summary>Pemain</summary>
      <label class="field">Nama <input id="p-name" maxlength="20" autocomplete="off"></label>
      <div class="row"><button type="button" id="search">Cari</button></div><ul id="found"></ul>
      <label class="field">Elo baru <input id="p-elo" type="number" min="0" max="4000" placeholder="tetap"></label>
      ${choice('p-title', 'Gelar', [['', 'Tanpa gelar'], ...['AxFM', 'AxIM', 'AxGM', 'FM', 'IM', 'GM'].map(t => [t, t])], '')}
      <p class="muted">FM, IM, GM hanya untuk gelar yang terbukti di FIDE. Simpan mengganti gelar lama.</p>
      <div class="row"><button type="button" id="apply">Simpan Elo dan gelar</button></div>
      <label class="field">Nama baru <input id="p-new" maxlength="20" autocomplete="off"></label>
      <div class="row"><button type="button" id="rename-player">Ganti nama</button><button type="button" id="block">Blokir</button><button type="button" id="unblock">Buka blokir</button></div>
    </details>
    <details><summary>Koin dan toko (HP ini)</summary>
      <div class="row"><button type="button" id="koin500">+500 koin</button><button type="button" id="semua">Buka semua paket</button></div></details>
    <details id="stats"><summary>Ringkasan</summary><p id="summary">Memuat...</p></details>
    <details><summary>Foto tombol</summary>
      <input type="file" id="face" accept="image/*" aria-label="Pilih foto tombol">
      <div class="row"><button type="button" id="face-reset">Pakai tulisan AX</button></div>
    </details>
    <p class="status" role="status"></p>`;
  const $ = q => panel.querySelector(q), say = text => { $('.status').textContent = text; };
  $('#face').onchange = e => { if (e.target.files[0]) pickFace(e.target.files[0], say); };
  $('#face-reset').onclick = () => { try { localStorage.removeItem('ax-pill-img'); } catch { /* diblokir */ } face(); };
  $('#pill-close').onclick = () => root.querySelector('#pill-button').click();
  $('#to-room').onclick = () => root.querySelector('#pill-button').click();
  panel.querySelectorAll('.pintas a').forEach(x => { x.onclick = () => root.querySelector('#pill-button').click(); });
  if (bot) {
    for (const key of ['peek', 'auto']) $(`#${key}`).onclick = e => { opts[key] = !opts[key]; e.currentTarget.setAttribute('aria-pressed', opts[key]); bot.changed(); };
    for (const key of ['arrows', 'ms']) $(`#${key}`).onchange = e => { opts[key] = Number(e.target.value); bot.changed(); };
    $('#win').onclick = () => bot.win();
    $('#best').onclick = () => bot.best();
    if ($('#plus')) $('#plus').onclick = () => bot.tambah();
    $('#lemah').onclick = e => e.currentTarget.setAttribute('aria-pressed', bot.lemah());
    for (const key of ['fen', 'pgn']) $(`#${key}`).onclick = async () => {
      try { await navigator.clipboard.writeText(bot[key]()); say('Tersalin.'); } catch { say(bot[key]()); }
    };
  }
  $('#koin500').onclick = () => say(`Koin sekarang ${tambahKoin(500)}.`);
  $('#semua').onclick = () => { bukaSemua(); say('Semua papan dan paket VIP terbuka di HP ini.'); };
  if ($('#suggest')) $('#suggest').onclick = suggest.bind(null, say);
  const name = () => $('#p-name').value.trim();
  const run = async (fn, args, done) => {
    say('Sebentar...');
    try { const data = await adminRpc(fn, args); say('Selesai.'); done?.(data); }
    catch (e) { say(e.message); }
  };
  $('#search').onclick = () => run('admin_cari', { q: name() }, rows => {
    $('#found').replaceChildren(...rows.map(p => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${p.username} | ${p.elo}${p.tamu ? ' | tamu' : ''}${p.blocked ? ' | diblokir' : ''}`;
      b.insertAdjacentHTML('afterbegin', lencana(p.title));
      b.onclick = () => { $('#p-name').value = p.username; $('#p-title').value = p.title || ''; };
      li.append(b);
      return li;
    }));
    if (!rows.length) say('Tidak ada pemain dengan nama itu.');
  });
  $('#apply').onclick = () => run('admin_atur', { nama: name(), elo_baru: $('#p-elo').value === '' ? null : Number($('#p-elo').value), gelar: $('#p-title').value });
  $('#rename-player').onclick = () => run('admin_ganti_nama', { nama: name(), baru: $('#p-new').value.trim() }, () => { $('#p-name').value = $('#p-new').value.trim(); });
  $('#block').onclick = () => { if (confirm(`Blokir ${name()} dari mabar?`)) run('admin_blokir', { nama: name(), blokir: true }); };
  $('#unblock').onclick = () => run('admin_blokir', { nama: name(), blokir: false });
  $('#stats').ontoggle = () => { if ($('#stats').open) run('admin_ringkasan', {}, d => {
    $('#summary').textContent = `Pemain ${d.pemain} (tamu ${d.tamu}), game ${d.game}, hari ini ${d.hari_ini}, sedang main ${d.sedang_main}, diblokir ${d.diblokir}.`;
  }); };
}
