import { Chess } from './vendor/chess.js';
import { createBoard, piece } from './board.js';
import { botMove, analyse } from './engine.js';
import { openings, openingName, bookMove } from './openings.js';
import { play, moveSound, confetti, suasana, siapkanSuara, SUASANA_SUARA } from './fx.js';
import { riakSentuh } from './efek.js';
import { bukaPesta, pantauPesta, tahunSambut } from './tahunbaru.js';
import { ramadhan, kartuRamadhan } from './ramadhan.js';
import { latar } from './latar.js';
import { simpanSambung, kartuSambung, lanjutkan, ambilSambung } from './sambung.js';
import { unduhan } from './offline.js';
import { pemutar } from './pemutar.js';
import { daftarMode, mainMode, MODE } from './mode.js';
import { LENCANA, classify, accuracy, points } from './review.js';
import { track, summary, klaim, putarRoda, bisaDiambil, RODA } from './missions.js';
import { BAWAAN, songs, addSong, updateSong, removeSong, startMusic, mainBawaan, stopMusic, setVolume, isPlaying } from './music.js';
import { chess960, explain, editor, salin } from './extra.js';
import { puzzles, daySet, today, PER } from './puzzles.js';
import { online as onlineScreen } from './online.js';
import { turnamen as turnamenScreen } from './tournaments.js';
import { adminRoom } from './adminroom.js';
import { teman, punyaAkun, daftarTeman } from './friends.js';
import { handleRedirect, stored, request } from './auth.js';
import { profil, pemain } from './profil.js';
import { gayaSaya, namaBergaya, punyaPaket } from './gaya.js';
import { opts, setBot, refreshAdmin } from './admin.js';
import { device, symbol, PERANGKAT } from './device.js';
import { BIDAK, PAPAN, APLIKASI, PASANGAN, KHUSUS, setPieces } from './themes.js';
import { LESSONS, bots } from './data.js';
import { musim, terapkanMusim, muatMusimServer, hitungMundur, SALAM, pesanMusim, kembangApi } from './musim.js';
import { tambahKoin, dompet, kado, siram, TOKO } from './koin.js';
import { menu } from './menu.js';
import { petak, hiasJudul } from './ikon.js';
import { gambarBendera } from './bendera.js';
import { lambang } from './lambang.js';
import { statistik, cadangan } from './datasaya.js';
import { simpanGame, riwayat, bacaTautan } from './arsip.js';
import { peringkat } from './peringkat.js';
import { hadiah } from './hadiah.js';
import { asisten } from './asisten.js';
import { koordinat, akhir } from './latihan.js';
import { petualangan, menang, lawanBos, bintang, BOS } from './petualangan.js';

const $ = s => document.querySelector(s);
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* diblokir */ } };

const settings = { theme: 'kayu', bidak: 'klasik', app: 'gelap', anim: 'medium', voice: 'kayu', premove: true, music: false, volume: 0.4, sound: true, sfx: 0.9, tap: true, ambien: '', ambienVol: 0.5, pemutar: true, dots: true, ancaman: false, coords: true, confirm: false, vibrate: true, size: 'normal', hp: 'sedang', efek: 'penuh', latar: 'bidak', musim: true, emote: true, ...load('ax-settings', {}) };
const profile = { name: 'Tamu', menang: 0, kalah: 0, remis: 0, ...load('ax-profile', {}) };
for (const k of ['menang', 'kalah', 'remis']) profile[k] = Math.max(0, Math.trunc(Number(profile[k])) || 0);
profile.name = String(profile.name).slice(0, 20);
let cleanup = () => {};

function applySettings() {
  document.body.dataset.theme = settings.theme;
  document.body.dataset.hp = settings.hp;
  document.body.dataset.app = settings.app;
  document.body.dataset.size = settings.size;
  const d = device();
  document.body.dataset.device = d.split('-')[0];
  document.body.dataset.form = PERANGKAT[d][1];
  $('#who').innerHTML = symbol(d);
  $('#who').append(namaBergaya(profile.name, gayaSaya()));
  terapkanMusim(settings);
  latar(settings);
  // Ikon saja: teks "Musik: mati" terlipat dua baris di HP kecil.
  $('#music').innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.8" fill="currentColor"/><circle cx="16.5" cy="16" r="2.8" fill="currentColor"/>${settings.music ? '' : '<path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'}</svg>`;
  $('#music').setAttribute('aria-label', settings.music ? 'Matikan musik' : 'Nyalakan musik');
  $('#music').title = settings.music ? 'Musik hidup' : 'Musik mati';
  pemutar(settings.music, settings.pemutar);
  $('#music').setAttribute('aria-pressed', settings.music);
}

// Tampilkan hasil sekali di akhir permainan. again = fungsi main lagi.
function announce(text, won, again, label = 'Main lagi') {
  const d = $('#over');
  d.dataset.result = won === true ? 'menang' : won === false ? 'kalah' : 'selesai';
  d.querySelector('h2').textContent = won === true ? 'Menang!' : won === false ? 'Kalah' : /Remis/.test(text) ? 'Remis' : 'Selesai';
  d.querySelector('p').textContent = text;
  $('#over-again').onclick = () => { d.close(); again?.(); };
  $('#over-review').onclick = () => { d.close(); location.hash = '#/analisis'; };
  $('#over-again').textContent = label;
  $('#over-again').hidden = !again;
  play(won === false ? 'lose' : won === true || !/Remis/.test(text) ? 'win' : 'draw', settings);
  if (won === true) confetti(settings);
  setTimeout(() => { if (!d.open && $('#view .status')) d.showModal(); }, 700);
}

function result(game) {
  const turn = game.turn() === 'w' ? 'Putih' : 'Hitam';
  if (game.isCheckmate()) return `Skakmat. ${turn === 'Putih' ? 'Hitam' : 'Putih'} menang.`;
  if (game.isStalemate()) return 'Remis: pat.';
  if (game.isThreefoldRepetition()) return 'Remis: posisi berulang tiga kali.';
  if (game.isInsufficientMaterial()) return 'Remis: bidak tidak cukup.';
  if (game.isDraw()) return 'Remis: aturan 50 langkah.';
  return `Giliran ${turn}${game.inCheck() ? ', skak!' : ''}`;
}

// PGN memutar ulang seluruh game, jadi disimpan setelah langkahnya tampil.
let saving;
const saveLast = game => { clearTimeout(saving); saving = setTimeout(() => game._history.length && save('ax-last', game.pgn()), 400); };
const moveList = h => {
  return Array.from({ length: Math.ceil(h.length / 2) }, (_, i) => `<li>${h[i * 2]} ${h[i * 2 + 1] || ''}</li>`).join('');
};

// Tampilkan nama pembukaan di bawah status.
async function showOpening(moves) {
  const el = $('.opening');
  try { const { names } = await openings(); if (el.isConnected) el.textContent = openingName(names, moves); } catch { /* nama tidak wajib */ }
}

const gameHtml = buttons => `<p class="status" role="status"></p><p class="opening"></p><div id="board"></div>
  <div class="row">${buttons}</div><ol class="moves"></ol>`;

function toggleMusic(on) {
  settings.music = on;
  save('ax-settings', settings);
  if (on) startMusic(); else stopMusic();
  applySettings();
}
$('#music').onclick = () => toggleMusic(!settings.music);
// Browser baru mengizinkan suara setelah layar disentuh.
// Suara suasana dan rekaman efek baru boleh jalan setelah sentuhan pertama.
let disentuh = false;
addEventListener('pointerdown', () => {
  if (disentuh) return;
  disentuh = true;
  siapkanSuara(settings);
  suasana(settings.ambien, settings.ambienVol);
}, true);
addEventListener('click', e => {
  if (settings.tap && e.target.closest?.('button, a, select, input[type=checkbox]') && !e.target.closest('.sq, .koor, #board')) play('tap', settings);
}, true);
addEventListener('pointerdown', e => { if (settings.music && !isPlaying() && !e.target.closest?.('#music')) startMusic(); });

// Catat misi dan beri tahu kalau selesai.
const KOIN = { win: 10, game: 2, puzzle: 1 };
function mission(type) {
  if (KOIN[type]) tambahKoin(KOIN[type]);
  const done = track(type);
  if (!done) return;
  toast(`Misi selesai: ${done}`);
}
function toast(text) {
  const t = document.createElement('p');
  t.className = 'toast'; t.role = 'status';
  t.textContent = text;
  document.body.append(t);
  setTimeout(() => t.remove(), 3000);
}

async function persegi(file) {
  const bitmap = await createImageBitmap(file), sisi = Math.min(bitmap.width, bitmap.height), kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 256;
  kanvas.getContext('2d').drawImage(bitmap, (bitmap.width - sisi) / 2, (bitmap.height - sisi) / 2, sisi, sisi, 0, 0, 256, 256);
  bitmap.close();
  return new Promise((ok, gagal) => kanvas.toBlob(b => (b ? ok(b) : gagal(new Error('kanvas'))), 'image/jpeg', .85));
}

/* ---------- layar ---------- */

// Pasang ke layar utama: caranya beda tiap perangkat.
let installer;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#install')) $('#install').hidden = false; });
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function installHtml() {
  if (terpasang()) return '';
  const d = device();
  if (d === 'iphone' || d === 'ipad') return `<p class="muted install">${symbol(d)} Pasang di ${PERANGKAT[d][0]}: buka di Safari, ketuk Bagikan, lalu "Tambah ke Layar Utama".</p>`;
  return `<button type="button" class="card" id="install" ${installer ? '' : 'hidden'}>${symbol(d)}<span><b>Pasang AxChess</b><small>Jadi aplikasi di ${PERANGKAT[d][0]}, bisa dibuka tanpa internet</small></span></button>`;
}
const bindInstall = () => { if ($('#install')) $('#install').onclick = async () => { installer?.prompt(); installer = null; $('#install').hidden = true; }; };

// Ringkasan akhir tahun, 26-31 Desember. Angkanya catatan di perangkat ini.
function kilasBalik() {
  const d = new Date(), game = profile.menang + profile.kalah + profile.remis;
  if (!musim() || d.getMonth() !== 11 || d.getDate() < 26 || !game) return '';
  return `<a class="card kilas" href="#/profil"><i class="ico">${piece({ color: 'w', type: 'k' })}</i><span><b>Kilas balik ${d.getFullYear()}</b><small>${game} game, ${profile.menang} menang, rating puzzle ${Math.round(Number(load('ax-rating', 600))) || 600}</small></span></a>`;
}

// Angka hitung mundur diperbesar; teksnya tetap sama untuk pembaca layar.
const angkaBesar = s => s.replace(/\d+(?= (jam|menit|detik))/g, '<b class="angka">$&</b>');

function home() {
  const daily = load('ax-daily', {}), done = daily.day === today() ? daily.done.length : 0;
  const koin = dompet(), bos = bintang();
  const ubin = (href, kelas, bidak, judul, teks) => `<a class="tile ${kelas}" href="${href}"><span class="seni">${piece({ color: 'w', type: bidak })}</span><b>${judul}</b><small>${teks}</small></a>`;
  const pintas = (href, ikon, nama, id = '') => `<a href="${href}">${petak(ikon)}<span>${nama}</span>${id && `<small id="${id}"></small>`}</a>`;
  $('#view').innerHTML = `<div class="hello"><div id="teman-main"></div><div><h1>Halo, <span id="nama"></span></h1><p><a class="chip" href="#/hadiah">${koin.koin} koin</a><a class="chip" href="#/misi">Streak ${koin.streak} hari</a></p></div></div>
    ${musim() ? `<p class="musim-salam"><b>${SALAM[musim()]}</b><small id="mundur">${angkaBesar(hitungMundur()) || pesanMusim()}</small></p>` : ''}
    <p class="notice" id="notice" role="status" hidden></p>
    ${kartuSambung()}
    <div class="play-grid">
      <a class="tile main" href="#/bot"><span class="adegan" aria-hidden="true"><i class="lantai"></i>${['q', 'n', 'p'].map(t => `<i class="a-${t}">${piece({ color: 'w', type: t })}</i>`).join('')}</span><span class="teks"><b>Lawan bot</b><small>500 lawan, dari pemula sampai Axac</small><span class="ajak">Pilih lawan</span></span></a>
      ${ubin('#/online', 'online', 'q', 'Mabar online', 'Pakai kode ruang')}
      ${ubin('#/main', 'berdua', 'k', 'Main berdua', 'Satu HP')}
      ${ubin('#/mode', 'seru', 'b', 'Mode seru', 'Tiga Skak, Raja Bukit, Papan Gelap')}
      ${ubin('#/petualangan', 'jelajah', 'r', 'Petualangan', `${bos.filter(Boolean).length} dari ${BOS.length} bos, ${bos.reduce((x, y) => x + y, 0)} bintang`)}
    </div>
    <a class="daily" href="#/puzzle"><div id="mini"></div><span><b>Puzzle hari ini</b><small>${done} dari ${PER} selesai, set baru besok</small><span class="meter"><i style="width:${done / PER * 100}%"></i></span></span></a>
    <a class="card" href="#/misi" id="misi"></a>
    <nav class="laci" aria-label="Pintasan">${pintas('#/analisis', 'analisis', 'Analisis')}${pintas('#/pembukaan', 'pembukaan', 'Pembukaan')}${pintas('#/belajar', 'belajar', 'Belajar')}${pintas('#/akhir', 'akhir', 'Skakmat')}${pintas('#/koordinat', 'koordinat', 'Koordinat')}${pintas('#/editor', 'editor', 'Editor')}${pintas('#/turnamen', 'turnamen', 'Turnamen')}${pintas('#/teman', 'teman', 'Teman', 'teman-info')}${pintas('#/riwayat', 'riwayat', 'Riwayat')}${pintas('#/peringkat', 'peringkat', 'Peringkat')}${pintas('#/statistik', 'statistik', 'Statistik')}${pintas('#/profil', 'profil', 'Profil')}</nav>
    ${musim() === 'baru' ? `<button type="button" class="card kilas" id="pesta-buka"><i class="ico">${piece({ color: 'w', type: 'q' })}</i><span><b>Pesta kembang api ${tahunSambut()}</b><small>Tembakkan sendiri dan bagikan kartu ucapan</small></span></button>` : ''}
    <div class="ramadhan" id="ramadhan" ${ramadhan() ? '' : 'hidden'}>${kartuRamadhan(ramadhan())}</div>
    ${kilasBalik()}
    <dl class="strip"><div><dt>Menang</dt><dd>${profile.menang}</dd></div><div><dt>Kalah</dt><dd>${profile.kalah}</dd></div><div><dt>Remis</dt><dd>${profile.remis}</dd></div></dl>
    ${installHtml()}
    <p class="muted made">made by Axac</p>`;
  bindInstall();
  const negara = gayaSaya().bendera;
  if (negara) $('.hello h1').append(' ', gambarBendera(negara));
  if ($('#sambung')) $('#sambung').onclick = lanjutkan;
  if ($('#pesta-buka')) $('#pesta-buka').onclick = () => bukaPesta({ settings, profile, load });
  asisten($('#teman-main'), { diam: true });
  $('#nama').textContent = profile.name;
  const bonus = kado(musim());
  if (bonus) toast(`Kado ${musim() === 'natal' ? 'Natal' : 'Tahun Baru'}: +${bonus} koin`);
  const bulanPuasa = setInterval(() => {
    const el = $('#ramadhan'), info = ramadhan();
    if (!el) return;
    el.hidden = !info;
    el.innerHTML = kartuRamadhan(info);
  }, 1000);
  cleanup = () => clearInterval(bulanPuasa);
  if (musim() === 'baru' && hitungMundur()) {
    const detik = setInterval(() => {
      const sisa = hitungMundur();
      if (sisa) { if ($('#mundur')) $('#mundur').innerHTML = angkaBesar(sisa); return; }
      // Lewat tengah malam: gambar ulang beranda dan rayakan.
      render();
      if (settings.hp !== 'kentang') for (let i = 0; i < 6; i++) setTimeout(kembangApi, i * 350);
      toast('Selamat Tahun Baru!');
    }, 1000);
    cleanup = () => { clearInterval(detik); clearInterval(bulanPuasa); };
  }
  request('/rest/v1/announcements?select=message').then(([a]) => {
    const el = $('#notice');
    if (el && a?.message) { el.textContent = a.message; el.hidden = false; }
  }).catch(() => { /* tanpa internet: tanpa pengumuman */ });
  if (punyaAkun()) daftarTeman().then(rows => {
    const el = $('#teman-info');
    const ajak = rows.filter(r => r.tantangan).length, minta = rows.filter(r => r.hubungan === 'masuk').length;
    if (!el || !(ajak || minta)) return;
    el.textContent = ajak + minta;
    el.title = [ajak && `${ajak} tantangan menunggu`, minta && `${minta} permintaan teman`].filter(Boolean).join(', ');
    el.closest('a').setAttribute('aria-label', `Teman, ${el.title}`);
  }).catch(() => { /* tanpa internet */ });
  const m = summary();
  const siap = bisaDiambil();
  $('#misi').innerHTML = `<span><b>Misi dan hadiah ${m.missions.filter(x => x.count === x.goal).length}/3</b><small>${[m.bisaRoda && 'Roda harian siap diputar', siap && `${siap} hadiah bisa diambil`, m.event?.nama].filter(Boolean).join(', ') || `Level ${m.level}, ${m.xp} XP, streak ${m.streak} hari`}</small></span>`;
  $('#misi').classList.toggle('baru', m.bisaRoda || siap > 0);
  const game = new Chess();
  const mini = createBoard($('#mini'), { game, settings: { ...settings, coords: false }, canMove: () => false, onMove() {} });
  mini.render();
  daySet().then(list => {
    if (!$('#mini')) return;
    const p = list[daily.day === today() ? daily.i : 0];
    game.load(p[0]);
    mini.flip(game.turn() === 'w'); // lawan jalan dulu di puzzle
  }).catch(() => { /* papan awal tetap tampil */ });
  $('#mini').querySelectorAll('button').forEach(b => { b.tabIndex = -1; });
}

function local() {
  const game = new Chess();
  let custom = false, time = [0, 0], minutes = 0, timer, over = '', last = 0, told = false, second = -1;
  $('#view').innerHTML = `<div class="clocks"><span id="cb"></span>
      <label>Jam <select id="tc"><option value="0">Tanpa jam</option><option value="1">1 menit</option><option value="3">3 menit</option><option value="5">5 menit</option><option value="10">10 menit</option></select></label>
      <span id="cw"></span></div>` + gameHtml('<button id="undo">Mundur</button><button id="flip">Putar papan</button><button id="new">Game baru</button><button id="new960">Chess960</button><button id="pgn">Salin PGN</button>');
  const board = createBoard($('#board'), { game, settings, taken: true, ancaman: () => settings.ancaman ? game.turn() : null, canMove: () => !over && !game.isGameOver(), onMove: move });
  const fmt = s => minutes ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '-';
  const clocks = () => { $('#cw').textContent = `Putih ${fmt(time[0])}`; $('#cb').textContent = `Hitam ${fmt(time[1])}`; };
  function tick() {
    const now = performance.now(), i = game.turn() === 'w' ? 0 : 1;
    time[i] = Math.max(0, time[i] - (now - last) / 1000);
    last = now;
    const low = time[i] <= 10;
    $(i ? '#cb' : '#cw').classList.toggle('low', low);
    if (low && Math.ceil(time[i]) !== second) { second = Math.ceil(time[i]); play('tick', settings); }
    if (!time[i]) { over = `Waktu habis. ${i ? 'Putih' : 'Hitam'} menang.`; clearInterval(timer); update(); }
    clocks();
  }
  function update() {
    board.render();
    $('.status').textContent = over || result(game);
    const h = game.history();
    $('.moves').innerHTML = moveList(h);
    $('#undo').disabled = !h.length || !!minutes;
    clocks();
    if (!custom) showOpening(h); else $('.opening').textContent = 'Chess960';
    if (h.length && !custom) saveLast(game);
    if (game.isGameOver()) clearInterval(timer);
    if ((over || game.isGameOver()) && !told) { told = true; mission('game'); announce(over || result(game), null, () => restart()); }
  }
  function move(from, to, promotion) {
    if (minutes && game._history.length) tick();
    if (over) return;
    moveSound(game, game.move({ from, to, promotion }), settings);
    clearInterval(timer);
    if (minutes) { last = performance.now(); timer = setInterval(tick, 200); }
    update();
  }
  function restart(fen) {
    clearInterval(timer);
    game.reset(); if (typeof fen === 'string') game.load(fen); custom = typeof fen === 'string'; over = ''; told = false; document.querySelectorAll('.low').forEach(e => e.classList.remove('low')); minutes = Number($('#tc').value); time = [minutes * 60, minutes * 60];
    board.reset(); update(); play('start', settings);
  }
  $('#tc').onchange = restart;
  $('#new').onclick = () => restart();
  $('#new960').onclick = () => restart(chess960());
  $('#undo').onclick = () => { game.undo(); board.reset(); update(); };
  $('#flip').onclick = () => board.flip();
  $('#pgn').onclick = e => salin(game.pgn(), e.target);
  update();
  cleanup = () => clearInterval(timer);
}

function botList() {
  $('#view').innerHTML = `<h1>Pilih lawan</h1>
    <label class="field">Tingkat <select id="tier">${Array.from({ length: 25 }, (_, i) => `<option value="${(i + 1) * 100}">Elo ${(i + 1) * 100}</option>`).join('')}</select></label>
    <label class="field">Warna kamu <select id="color"><option value="w">Putih</option><option value="b">Hitam</option><option value="r">Acak</option></select></label>
    <label class="field">Jam <select id="botclock"><option value="0">Santai, tanpa jam</option><option value="3">3 menit</option><option value="5">5 menit</option><option value="10">10 menit</option></select></label>
    <label class="field">Chess960, tanpa rokade <input type="checkbox" id="c960"></label>
    <button class="card big" id="axac"><img src="assets/logo.svg" alt="" width="48" height="48"><span><b>Axac</b><small>Kekuatan penuh mesin. Bot paling sulit.</small></span></button>
    <div id="list"></div>`;
  const robot = '<svg class="robot" viewBox="0 0 16 16" role="img" aria-label="bot"><path d="M7 1h2v3h4a1 1 0 011 1v8a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1h4zM4 7v2h3V7zm5 0v2h3V7zm-4 4v1h6v-1z"/></svg>';
  const go = (name, elo) => { sessionStorage.removeItem('ax-start'); sessionStorage.removeItem('ax-fen'); if ($('#c960').checked) sessionStorage.setItem('ax-fen', chess960()); sessionStorage.setItem('ax-bot', JSON.stringify({ name, elo, color: $('#color').value === 'r' ? (Math.random() < .5 ? 'w' : 'b') : $('#color').value, minutes: Number($('#botclock').value) })); location.hash = '#/lawan'; };
  const show = () => {
    const elo = Number($('#tier').value);
    const tingkat = Math.min(5, Math.floor(elo / 450)), wakil = 'pnbrqk'[tingkat];
    $('#list').innerHTML = bots(elo).map(n => `<button class="bot"><span class="avatar petak">${piece({ color: 'b', type: wakil })}</span><span>${n} ${robot}</span><small>${elo}<i class="kuat k${tingkat}" aria-hidden="true"></i></small></button>`).join('');
  };
  $('#tier').value = load('ax-tier', 400);
  $('#botclock').value = load('ax-botclock', 0);
  $('#botclock').onchange = () => save('ax-botclock', Number($('#botclock').value));
  $('#tier').onchange = () => { save('ax-tier', Number($('#tier').value)); show(); };
  $('#list').onclick = e => { const b = e.target.closest('.bot'); if (b) go(b.children[1].textContent.trim(), Number($('#tier').value)); };
  $('#axac').onclick = () => go('Axac', 0);
  show();
}

function versus() {
  let opponent;
  try { opponent = JSON.parse(sessionStorage.getItem('ax-bot')); } catch { /* tidak ada */ }
  if (!opponent) { location.hash = '#/bot'; return; }
  const game = new Chess(), me = opponent.color;
  let start = [];
  try { start = JSON.parse(sessionStorage.getItem('ax-start')) || []; } catch { /* mulai dari awal */ }
  const custom = sessionStorage.getItem('ax-fen');
  const lama = ambilSambung();
  if (lama) start = lama.langkah;
  if (custom) game.load(custom);
  start.forEach(san => game.move(san));
  let thinking = false, alive = true, counted = false, resigned = false, playing = false, assisted = false, gaveUp = false, petunjuk = false, mundur = false, lemah = false;
  const minutes = opponent.minutes || 0, left = { w: minutes * 60, b: minutes * 60 };
  let flagged = '', last = 0, timer;
  if (lama) {
    ({ petunjuk, mundur, assisted } = lama);
    Object.assign(left, lama.left);
  }
  const simpan = () => { if (!opponent.latihan) simpanSambung(over() ? null : { lawan: opponent, fen: custom, langkah: game.history(), left, petunjuk, mundur, assisted }); };
  $('#view').innerHTML = `<h1 id="foe"></h1><p class="players"><span>${symbol('bot')} Lawan: bot</span><span>${symbol(device())} Kamu: ${PERANGKAT[device()][0]}</span></p>${minutes ? '<div class="clocks big"><span id="c-foe"></span><span id="c-me"></span></div>' : ''}` + gameHtml('<button id="hint">Petunjuk</button><button id="undo">Mundur</button><button id="resign">Menyerah</button><button id="again">Ulang</button><button id="pgn">Salin PGN</button>');
  $('#view .row').insertAdjacentHTML('afterend', '<div id="asisten"></div>');
  const guru = asisten($('#asisten'));
  guru.react('halo', 'Ayo, tunjukkan langkahmu!');
  // Komentar maskot hanya untuk makan bidak dan skak, bukan penilaian langkah.
  const pilih = list => list[Math.floor(Math.random() * list.length)];
  function komentar(move, punyaku) {
    if (game.isGameOver()) return;
    if (game.inCheck()) guru.react(punyaku ? 'great' : 'miss', punyaku ? 'Skak! Raja lawan kepanasan.' : 'Kamu diskak! Amankan rajamu.');
    else if (move.captured) guru.react(punyaku ? 'benar' : 'mistake', pilih(punyaku ? ['Dapat!', 'Sikat!', 'Satu bidak masuk kantong.'] : ['Bidakmu diambil!', 'Aduh, kena.', 'Balas, jangan diam.']));
  }
  $('#foe').textContent = `${opponent.name}${opponent.elo ? ` (${opponent.elo})` : ''}`;
  const board = createBoard($('#board'), { game, settings, taken: !opponent.latihan, ancaman: () => settings.ancaman && !over() ? me : null, premoveColor: () => settings.premove && !over() ? me : null, canMove: () => !thinking && !over() && game.turn() === me, onMove: (from, to, promotion) => { const move = game.move({ from, to, promotion }); moveSound(game, move, settings); komentar(move, true); mission('move'); update(); reply(); } });
  function update(text) {
    if (settings.ancaman) petunjuk = true; // tanda ancaman dihitung bantuan untuk bintang
    board.render();
    const done = over();
    if (done) clearInterval(timer);
    clocks();
    // Posisi awal tidak disimpan supaya game lama tidak tertimpa sebelum ada langkah.
    if (done || game.history().length) simpan();
    $('.status').textContent = text || flagged || (gaveUp ? `${opponent.name} menyerah.` : resigned ? 'Kamu menyerah.' : thinking ? `${opponent.name} berpikir...` : result(game));
    const h = game.history();
    $('.moves').innerHTML = moveList(h);
    $('#undo').disabled = thinking || done || h.length < 2;
    $('#hint').disabled = thinking || done;
    $('#resign').disabled = done;
    showOpening(h);
    if (h.length && !custom) saveLast(game);
    if (opts.peek && !done && !thinking && !opts.auto && game.turn() === me) showBest();
    if (done && !counted) {
      counted = true;
      if (assisted) return; // dibantu alat admin: tidak masuk statistik
      const won = resigned ? false : flagged ? left[me] > 0 : game.isCheckmate() ? game.turn() !== me : null;
      // Latihan skakmat tidak dihitung ke statistik, koin, atau riwayat.
      if (opponent.latihan) return announce(resigned ? 'Kamu menyerah.' : result(game), won, () => render());
      profile[won === true ? 'menang' : won === false ? 'kalah' : 'remis']++;
      save('ax-profile', profile);
      if (!custom) simpanGame(game, opponent.name, won === true ? 'menang' : won === false ? 'kalah' : 'remis');
      mission('game'); if (won) mission('win');
      const akhirnya = flagged || (resigned ? 'Kamu menyerah.' : result(game));
      guru.react(won ? 'brilliant' : 'salah', won ? 'Kamu menang! Keren!' : won === false ? 'Tidak apa-apa, coba lagi.' : 'Remis. Seru juga.');
      if (won && opponent.level !== undefined) {
        const { dapat, koin } = menang(opponent.level, { petunjuk, mundur }), lanjut = opponent.level + 1 < BOS.length;
        return announce(`${akhirnya} ${'★'.repeat(dapat)}${koin ? ` +${koin} koin` : ''}`, won, () => { if (lanjut) { lawanBos(opponent.level + 1); render(); } else location.hash = '#/petualangan'; }, lanjut ? 'Bos berikutnya' : 'Lihat peta');
      }
      announce(akhirnya, won, () => render());
    }

  }
  async function showBest() {
    const fen = game.fen();
    try {
      const m = await analyse(fen, opts.ms, opts.arrows);
      if (!alive || !opts.peek || game.fen() !== fen) return;
      board.hint(m.lines.slice(0, opts.arrows));
      const s = m.score, mine = s && (me === 'w' ? 1 : -1) * s.value;
      $('.status').textContent = !s ? `Saran ${m.from}-${m.to}` : s.type === 'mate' ? (mine > 0 ? `Skakmat dalam ${mine} langkah` : `Kena mat dalam ${-mine} langkah`) : `Saran ${m.from}-${m.to} (${(mine / 100).toFixed(1)})`;
    } catch { /* mesin sibuk */ }
  }
  function over() { return resigned || gaveUp || !!flagged || game.isGameOver(); }
  function clocks() {
    if (!minutes) return;
    const show = (el, c, name) => {
      el.textContent = `${name} ${Math.floor(left[c] / 60)}:${String(Math.floor(left[c] % 60)).padStart(2, '0')}`;
      el.classList.toggle('low', left[c] <= 10);
      el.classList.toggle('turn', !over() && game.turn() === c);
    };
    show($('#c-foe'), me === 'w' ? 'b' : 'w', 'Lawan');
    show($('#c-me'), me, 'Kamu');
  }
  function tick() {
    const now = performance.now(), c = game.turn(), before = Math.ceil(left[c]);
    left[c] = Math.max(0, left[c] - (now - last) / 1000);
    last = now;
    if (left[c] <= 10 && Math.ceil(left[c]) !== before) play('tick', settings);
    if (!left[c]) { flagged = `Waktu habis. ${c === me ? opponent.name : 'Kamu'} menang.`; thinking = false; update(); } else clocks();
  }
  async function autoPlay() {
    while (alive && opts.auto && !over()) {
      if (game.turn() !== me || thinking) { await new Promise(r => setTimeout(r, 200)); continue; }
      let m;
      try { m = await analyse(game.fen(), opts.ms); } catch { break; }
      if (!alive || !opts.auto || over() || game.turn() !== me) continue;
      assisted = true;
      moveSound(game, game.move({ from: m.from, to: m.to, promotion: m.promotion }), settings);
      update(); await reply();
    }
  }
  const startAuto = () => { if (opts.auto && !playing) { playing = true; autoPlay().finally(() => { playing = false; }); } };
  // Khusus admin dan hanya melawan bot, tidak pernah di mabar online.
  const adminTools = {
    changed() { if (over()) return; assisted ||= opts.peek || opts.auto; board.hint(null); update(); startAuto(); },
    win() { if (over()) return; assisted = true; gaveUp = true; thinking = false; update(); },
    // Satu langkah terbaik, dijalankan sekali.
    async best() {
      if (over() || thinking || game.turn() !== me) return;
      const fen = game.fen();
      let m;
      try { m = await analyse(fen, opts.ms); } catch { return; }
      if (!alive || over() || game.fen() !== fen) return;
      assisted = true;
      moveSound(game, game.move({ from: m.from, to: m.to, promotion: m.promotion }), settings);
      update(); await reply();
    },
    tambah: minutes ? () => { if (over()) return; assisted = true; left[me] += 60; clocks(); } : null,
    lemah() { lemah = !lemah; assisted ||= lemah; return lemah; },
    get lemahAktif() { return lemah; },
    fen: () => game.fen(),
    pgn: () => game.pgn(),
  };
  async function reply() {
    if (game.isGameOver() || game.turn() === me) return;
    thinking = true; update();
    const mulai = performance.now();
    try {
      let m = null;
      if (!custom && !lemah && (!opponent.elo || opponent.elo >= 1200)) {
        try { const san = bookMove((await openings()).rows, game.history(), opponent.elo); m = san && game.moves({ verbose: true }).find(x => x.san === san); } catch { /* tanpa buku */ }
      }
      m ||= await botMove(game, lemah ? 100 : opponent.elo);
      // Bukan jeda tambahan: cukup supaya animasi langkahmu sempat terlihat.
      await new Promise(r => setTimeout(r, Math.max(0, 150 - (performance.now() - mulai))));
      if (!alive || over()) return;
      const move = game.move({ from: m.from, to: m.to, promotion: m.promotion });
      moveSound(game, move, settings);
      komentar(move, false);
      thinking = false; update();
      board.runPremove();
    } catch {
      thinking = false;
      if (alive) update('Mesin catur gagal. Tekan Ulang untuk mencoba lagi.');
    }
  }
  $('#hint').onclick = async () => {
    petunjuk = true;
    thinking = true; update('Mencari petunjuk...');
    try { const m = await analyse(game.fen(), 500); if (alive) { thinking = false; update(); board.hint(m); } }
    catch { thinking = false; if (alive) update('Petunjuk gagal dimuat.'); }
  };
  $('#undo').onclick = () => { mundur = true; game.undo(); game.undo(); board.reset(); update(); };
  $('#resign').onclick = () => { if (confirm('Yakin menyerah?')) { resigned = true; thinking = false; update(); } };
  $('#again').onclick = () => render();
  $('#pgn').onclick = e => salin(game.pgn(), e.target);
  board.flip(me === 'b');
  setBot(adminTools);
  assisted = opts.peek || opts.auto;
  if (minutes) { $('#undo').hidden = true; last = performance.now(); timer = setInterval(tick, 200); }
  play('start', settings);
  update(); reply(); startAuto();
  const tinggal = () => { if (game.history().length) simpan(); };
  addEventListener('pagehide', tinggal);
  cleanup = () => { tinggal(); removeEventListener('pagehide', tinggal); alive = false; clearInterval(timer); setBot(null); };
}

function book() {
  $('#view').innerHTML = `<h1>Pembukaan dan gambit</h1><div id="player" hidden><h2 id="oname"></h2>${gameHtml('<button id="prev">Mundur</button><button id="next">Maju</button><button id="try">Lawan bot dari sini</button>')}</div>
    <label class="field">Cari <input id="q" placeholder="contoh: sicilian" autocomplete="off"></label>
    <label class="field">Hanya gambit <input type="checkbox" id="gambit"></label>
    <p id="count" class="muted loading">Memuat...</p><div id="list"></div>`;
  const game = new Chess();
  let rows = [], line = [], n = 0, alive = true;
  const board = createBoard($('#board'), { game, settings, taken: true, canMove: () => false, onMove() {} });
  function step(k) {
    n = Math.max(0, Math.min(line.length, k));
    game.reset(); line.slice(0, n).forEach(m => game.move(m));
    board.reset();
    $('#player .status').textContent = `Langkah ${n} dari ${line.length}`;
    $('#player .moves').innerHTML = moveList(game.history());
    $('#prev').disabled = !n; $('#next').disabled = n === line.length;
    showOpening(game.history());
  }
  function filter() {
    const q = $('#q').value.trim().toLowerCase(), only = $('#gambit').checked;
    const found = rows.map((r, i) => [r, i]).filter(([r]) => (!only || r[1].includes('Gambit')) && `${r[0]} ${r[1]}`.toLowerCase().includes(q));
    $('#count').classList.remove('loading');
    $('#count').textContent = found.length ? `${found.length} ditemukan${found.length > 80 ? ', tampil 80 pertama' : ''}` : 'Tidak ada yang cocok.';
    $('#list').replaceChildren(...found.slice(0, 80).map(([r, i]) => {
      const b = document.createElement('button');
      b.className = 'bot'; b.dataset.i = i;
      b.textContent = r[1];
      b.insertAdjacentHTML('beforeend', `<small>${r[0]}</small>`);
      return b;
    }));
  }
  $('#list').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const [, name, moves] = rows[b.dataset.i];
    line = moves.split(' ');
    mission('opening');
    $('#player').hidden = false;
    $('#oname').textContent = name;
    step(line.length);
    scrollTo(0, 0);
  };
  $('#prev').onclick = () => step(n - 1);
  $('#next').onclick = () => step(n + 1);
  $('#try').onclick = () => {
    sessionStorage.removeItem('ax-fen');
    sessionStorage.setItem('ax-start', JSON.stringify(line.slice(0, n)));
    sessionStorage.setItem('ax-bot', JSON.stringify({ name: 'Axac', elo: 0, color: game.turn() }));
    location.hash = '#/lawan';
  };
  $('#q').oninput = filter; $('#gambit').onchange = filter;
  openings().then(d => { if (alive) { rows = d.rows; filter(); } }).catch(() => { if (alive) $('#count').textContent = 'Daftar pembukaan gagal dimuat. Cek internet lalu buka lagi.'; });
  cleanup = () => { alive = false; };
}

function learn() {
  const game = new Chess();
  $('#view').innerHTML = `<h1>Belajar</h1><div class="row picks">${LESSONS.map(([t, name], i) => `<button data-i="${i}" aria-label="${name}" class="pick">${piece({ color: 'w', type: t })}</button>`).join('')}</div>
    <p class="status" role="status"></p><div id="board"></div><p id="text"></p>`;
  const board = createBoard($('#board'), { game, settings: { ...settings, dots: true }, canMove: () => true, onMove(from, to, promotion) {
    moveSound(game, game.move({ from, to, promotion }), settings);
    game.load(game.fen().replace(' b ', ' w ').replace(/ [a-h][36] /, ' - '), { skipValidation: true });
    board.render();
  } });
  function open(i) {
    const [, name, text, fen, square] = LESSONS[i];
    game.load(fen);
    board.reset(); board.select(square);
    $('.status').textContent = name;
    $('#text').textContent = text;
    document.querySelectorAll('.pick').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  }
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => open(Number(b.dataset.i)));
  open(0);
}

function review() {
  const pgn = load('ax-last', '');
  const full = new Chess();
  try { full.loadPgn(pgn); } catch { /* kosong */ }
  const moves = full.history({ verbose: true });
  const importer = `<details><summary>Impor PGN (dari chess.com atau Lichess)</summary><textarea id="pgn" rows="5" aria-label="Teks PGN"></textarea><button id="load">Analisis PGN ini</button><p id="bad" class="muted" role="status"></p></details>`;
  const bind = () => { $('#load').onclick = () => {
    const test = new Chess();
    try { test.loadPgn($('#pgn').value); } catch { $('#bad').textContent = 'PGN tidak bisa dibaca.'; return; }
    if (!test.history().length || test.getHeaders().FEN) { $('#bad').textContent = 'PGN harus berisi langkah dari posisi awal.'; return; }
    save('ax-last', test.pgn()); render();
  }; };
  if (!moves.length) {
    $('#view').innerHTML = '<h1>Analisis</h1><p>Belum ada game. Mainkan satu game dulu, atau tempel PGN di bawah.</p><a class="card" href="#/bot"><b>Lawan bot</b></a>' + importer;
    bind();
    return;
  }
  const game = new Chess();
  let n = moves.length, alive = true, token = 0, mistakes = [], quiz = null, turn = 0;
  const cache = new Map();
  const evaluate = async fen => {
    if (!cache.has(fen)) cache.set(fen, await analyse(fen, settings.hp === 'kentang' ? 200 : 700));
    return cache.get(fen);
  };
  // Nilai satu posisi. Posisi akhir tidak perlu mesin.
  const valueAt = async fen => {
    const end = new Chess(fen);
    if (end.isCheckmate()) return end.turn() === 'w' ? -10000 : 10000;
    if (end.isGameOver()) return 0;
    const r = await evaluate(fen);
    if (!r.score) throw new Error('tanpa nilai');
    return points(r.score);
  };
  async function grade(k) {
    const move = moves[k - 1], before = await evaluate(move.before), after = await valueAt(move.after);
    const prev = k > 1 ? await valueAt(moves[k - 2].before) : undefined;
    let book = false;
    try { book = (await openings()).names.has(moves.slice(0, k).map(m => m.san).join(' ')); } catch { /* tanpa nama pembukaan */ }
    const kind = classify({ move, last: moves[k - 2], before, after, prev, book });
    let why = '';
    if (['inaccuracy', 'mistake', 'miss', 'blunder'].includes(kind)) {
      const reply = new Chess(move.after).isGameOver() ? null : await evaluate(move.after);
      why = explain(move, before, reply);
    }
    return { kind, why, move, best: before, acc: kind === 'book' ? 100 : accuracy(points(before.score) * (move.color === 'w' ? 1 : -1), after * (move.color === 'w' ? 1 : -1)) };
  }
  async function all() {
    const button = $('#all'), sides = { w: { acc: [] }, b: { acc: [] } };
    mistakes = [];
    button.disabled = true;
    try {
      for (let k = 1; k <= moves.length; k++) {
        button.textContent = `Mengulas ${k} dari ${moves.length}...`;
        const graded = await grade(k), { kind, acc } = graded, side = sides[moves[k - 1].color];
        if (!alive) return;
        side[kind] = (side[kind] || 0) + 1;
        side.acc.push(acc);
        if (graded.why && kind !== 'inaccuracy') mistakes.push(graded);
      }
      const mean = a => a.length ? `${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)}%` : '-';
      $('#summary').innerHTML = `<table><tr><th>Ulasan</th><th>Putih</th><th>Hitam</th></tr><tr><td>Akurasi (perkiraan)</td><td>${mean(sides.w.acc)}</td><td>${mean(sides.b.acc)}</td></tr>${
        Object.entries(LENCANA).map(([kind, [icon, name]]) => `<tr><td><span class="badge inline ${kind}">${icon}</span>${name}</td><td>${sides.w[kind] || 0}</td><td>${sides.b[kind] || 0}</td></tr>`).join('')}</table>`;
      $('#retry').hidden = !mistakes.length;
      $('#retry').textContent = `Ulangi ${mistakes.length} kesalahan`;
      button.textContent = 'Ulas semua langkah';
      mission('review');
      const salah = mistakes.length;
      guru.react(salah ? 'mistake' : 'brilliant', salah ? `Selesai. Ada ${salah} langkah yang perlu kita ulang.` : 'Selesai. Tidak ada kesalahan besar, keren!');
    } catch { if (alive) button.textContent = 'Gagal. Tekan untuk ulang.'; }
    if (alive) button.disabled = false;
  }
  $('#view').innerHTML = `<h1>Analisis</h1><div id="asisten"></div><div class="eval" aria-hidden="true"><div id="bar"></div><span id="num"></span></div>` + gameHtml('<button id="first">Awal</button><button id="prev">Mundur</button><button id="next">Maju</button><button id="end">Akhir</button>') + '<div class="row"><button id="all">Ulas semua langkah</button><button id="retry" hidden>Ulangi kesalahan</button></div><p id="why" role="status"></p><div id="summary"></div>' + importer;
  bind();
  $('#view > .row').before($('#asisten')); // di bawah papan, supaya komentarnya kelihatan saat menekan Maju
  const guru = asisten($('#asisten'));
  guru.react('halo', 'Ayo, tunjukkan langkahmu!');
  const board = createBoard($('#board'), { game, settings, taken: true, canMove: () => !!quiz, onMove(from, to, promotion) {
    const m = game.move({ from, to, promotion });
    moveSound(game, m, settings);
    board.render();
    const right = game.isCheckmate() || (from === quiz.best.from && to === quiz.best.to);
    guru.react(right ? 'benar' : 'salah');
    $('.status').textContent = right ? `Benar, ${m.san} langkah terbaik.` : `${m.san} belum yang terbaik. Coba lagi.`;
    if (right) { quiz = null; return; }
    setTimeout(() => { if (alive && quiz) { game.undo(); board.reset(); } }, 700);
  } });
  function retry() {
    quiz = mistakes[turn++ % mistakes.length];
    token++;
    game.load(quiz.move.before);
    board.flip(game.turn() === 'b');
    board.reset();
    $('.status').textContent = `Kamu main ${quiz.move.san}. Cari langkah yang lebih baik.`;
    $('#why').textContent = '';
    scrollTo(0, 0);
  }
  async function show(k) {
    n = Math.max(0, Math.min(moves.length, k));
    const mine = ++token;
    quiz = null;
    board.flip(false);
    game.reset();
    moves.slice(0, n).forEach(m => game.move(m.san));
    board.reset();
    $('#prev').disabled = $('#first').disabled = !n;
    $('#next').disabled = $('#end').disabled = n === moves.length;
    $('.moves').innerHTML = moveList(full.history());
    if (game.isGameOver()) { $('.status').textContent = `Langkah ${n}: ${result(game)}`; $('#num').textContent = ''; guru.react('bangga', 'Ini posisi akhirnya.'); return; }
    $('.status').textContent = `Langkah ${n}: menghitung...`;
    guru.react('mikir');
    $('#why').textContent = '';
    try {
      const r = await evaluate(game.fen());
      if (!alive || mine !== token || !r.score) return;
      const graded = n ? await grade(n) : null, mark = graded?.kind;
      if (!alive || mine !== token) return;
      if (mark) board.badge({ square: moves[n - 1].to, kind: mark, text: LENCANA[mark][0] });
      const { type, value } = r.score;
      const text = type === 'mate' ? `${value > 0 ? 'Putih' : 'Hitam'} mat dalam ${Math.abs(value)}` : `nilai ${value > 0 ? '+' : ''}${(value / 100).toFixed(1)}`;
      $('.status').textContent = `Langkah ${n}${mark ? ` (${LENCANA[mark][1]})` : ''}: ${text}. Saran: ${r.from}-${r.to}`;
      $('#why').textContent = graded?.why || '';
      guru.react(mark || 'halo', mark ? undefined : 'Tekan Maju, aku komentari tiap langkah.');
      $('#num').textContent = type === 'mate' ? `M${Math.abs(value)}` : (value / 100).toFixed(1);
      $('#bar').style.width = `${type === 'mate' ? (value > 0 ? 100 : 0) : Math.max(5, Math.min(95, 50 + value / 20))}%`;
      board.hint(r);
    } catch { if (alive && mine === token) $('.status').textContent = 'Mesin catur gagal dimuat.'; }
  }
  $('#all').onclick = all;
  $('#retry').onclick = retry;
  $('#first').onclick = () => show(0);
  $('#prev').onclick = () => show(n - 1);
  $('#next').onclick = () => show(n + 1);
  $('#end').onclick = () => show(moves.length);
  show(n);
  cleanup = () => { alive = false; };
}

function misi() {
  const m = summary(), warna = ['#c62f35', '#e3a21c', '#2f8f63', '#7b4fd0', '#2b6cb0', '#c2507e'];
  const roda = `conic-gradient(${warna.map((w, i) => `${w} ${i * 60}deg ${(i + 1) * 60}deg`).join(',')})`;
  const baris = (x, event) => `<div class="mission ${x.diambil ? 'got' : ''}">${lambang(x.id)}<b>${x.name || x.text}</b><small>${x.name ? `${x.text}. ` : ''}${x.count}/${x.goal}, ${x.koin} koin</small><progress max="${x.goal}" value="${x.count}"></progress>${x.got && !x.diambil ? `<button type="button" class="go" data-klaim="${x.id}" ${event ? 'data-event' : ''}>Ambil ${x.koin} koin</button>` : x.diambil ? '<small>Sudah diambil</small>' : ''}</div>`;
  $('#view').innerHTML = `<h1>Misi dan hadiah</h1><p class="muted">Level ${m.level}, ${m.xp} XP, streak ${m.streak} hari. Koin: <b id="saldo-misi">${dompet().koin}</b></p>
    <h2>Roda harian</h2>
    <div class="roda-kotak"><span class="jarum" aria-hidden="true"></span><div class="roda" id="roda" style="background:${roda}" aria-hidden="true">${RODA.map((v, i) => `<span style="--sudut:${i * 60 + 30}deg">${v}</span>`).join('')}</div></div>
    <div class="row"><button type="button" id="putar" class="go" ${m.bisaRoda ? '' : 'disabled'}>${m.bisaRoda ? 'Putar roda' : 'Sudah diputar, balik besok'}</button></div>
    <p class="muted">Gratis sekali sehari. Peluang tiap bagian sama.</p><p class="status" id="hasil-roda" role="status"></p>
    ${m.event ? `<h2>${m.event.nama}</h2><p class="muted">${m.event.ket}</p>${m.event.tugas.map(x => baris(x, true)).join('')}` : ''}
    <h2>Misi hari ini</h2>${m.missions.map(x => `<div class="mission"><b>${x.text}</b><small>${x.count}/${x.goal}, +${x.xp} XP</small><progress max="${x.goal}" value="${x.count}"></progress></div>`).join('')}
    <h2>Pencapaian</h2>${m.badges.map(x => baris(x)).join('')}`;
  document.querySelectorAll('[data-klaim]').forEach(b => { b.onclick = () => {
    const dapat = klaim(b.dataset.klaim, 'event' in b.dataset);
    if (!dapat) return;
    play('win', settings); confetti(settings); toast(`+${dapat} koin`);
    const y = scrollY; misi(); scrollTo(0, y);
  }; });
  $('#putar').onclick = () => {
    const i = putarRoda();
    if (i < 0) return;
    const tombol = $('#putar'), el = $('#roda'), hasil = $('#hasil-roda'), saldo = $('#saldo-misi');
    tombol.disabled = true;
    const diam = settings.hp === 'kentang' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.style.transition = diam ? 'none' : 'transform 3.2s cubic-bezier(.12,.7,.1,1)';
    el.style.transform = `rotate(${5 * 360 - (i * 60 + 30)}deg)`;
    setTimeout(() => {
      if (!el.isConnected) return; // sudah pindah layar
      tombol.textContent = 'Sudah diputar, balik besok';
      hasil.textContent = `Dapat ${RODA[i]} koin!`;
      saldo.textContent = dompet().koin;
      play('win', settings); confetti(settings);
    }, diam ? 0 : 3300);
  };
}

function setelan() {
  const select = (key, label, options) => `<label class="field">${label}<select data-key="${key}">${options.map(([v, t]) => (key === 'bidak' || key === 'theme') && KHUSUS.includes(v) && !punyaPaket(v) ? `<option value="${v}" disabled>${t} (VIP)</option>` : `<option value="${v}">${t}</option>`).join('')}</select></label>`;
  const check = (key, label) => `<label class="field">${label}<input type="checkbox" data-key="${key}"></label>`;
  $('#view').innerHTML = `<h1>Setelan</h1>
    <p class="muted device-line">${symbol(device())} Terdeteksi: ${PERANGKAT[device()][0]}</p>
    <div class="preview set">${['wk', 'wq', 'wn', 'bn', 'bq', 'bk'].map((p, i) => `<span class="sq ${i % 2 ? 'dark' : ''}">${piece({ color: p[0], type: p[1] })}</span>`).join('')}</div>
    <h2>Papan dan bidak</h2>
    ${select('bidak', 'Set bidak', BIDAK)}
    ${select('theme', 'Warna papan', [...PAPAN, ...TOKO.filter(([v]) => dompet().punya.includes(v)).map(([v, t]) => [v, t.replace('Papan ', '')])])}
    ${select('size', 'Ukuran papan', [['kecil', 'Kecil'], ['normal', 'Normal'], ['besar', 'Besar']])}
    ${check('coords', 'Huruf dan angka papan')}${check('dots', 'Titik langkah legal')}
    <h2>Tampilan</h2>
    ${select('app', 'Warna aplikasi', APLIKASI)}
    ${check('musim', 'Tema musiman')}
    ${select('anim', 'Animasi bidak', [['none', 'Tanpa'], ['slow', 'Lambat'], ['medium', 'Sedang'], ['fast', 'Cepat'], ['arcade', 'Arcade']])}
    ${select('efek', 'Efek papan', [['penuh', 'Penuh'], ['ringan', 'Ringan'], ['mati', 'Mati']])}
    ${select('latar', 'Latar bergerak', [['bidak', 'Bidak melayang'], ['papan', 'Papan berjalan'], ['bintang', 'Bintang'], ['lentera', 'Lentera'], ['mati', 'Mati']])}
    ${select('hp', 'Mode HP', [['kentang', 'Kentang'], ['sedang', 'Sedang'], ['tinggi', 'Tinggi']])}
    <h2>Saat main</h2>
    ${check('confirm', 'Konfirmasi langkah (anti salah pencet)')}
    ${check('vibrate', 'Getar tiap langkah (HP Android)')}
    ${check('premove', 'Langkah antre (premove)')}${check('ancaman', 'Tandai bidak terancam (lawan bot dan main berdua)')}${check('emote', 'Reaksi lawan di mabar')}
    <p class="muted">Di komputer: klik kanan dan seret untuk panah (Shift hijau, Ctrl merah, Alt biru). Ketik langkah di kotak samping papan. Panah kiri/kanan atau roda mouse untuk mundur dan maju. Esc atau klik kanan saat menyeret untuk batal. Tekan F untuk menggebrak papan, T untuk melempar bidak di bawah kursor.</p>
    <h2>Suara</h2>
    ${check('sound', 'Suara')}
    ${select('voice', 'Tema suara', [['kayu', 'ASMR kayu'], ['kaca', 'Kaca'], ['logam', 'Logam'], ['lucu', 'Lucu'], ['kenney', 'Klik modern']])}
    <label class="field">Volume efek <input type="range" id="sfx" min="0" max="1" step="0.05"></label>
    ${check('tap', 'Bunyi saat menekan tombol')}
    ${select('ambien', 'Suara suasana', SUASANA_SUARA)}
    <label class="field">Volume suasana <input type="range" id="ambien-vol" min="0" max="1" step="0.05"></label>
    <div id="unduhan"></div>
    <h2>Musik</h2>
    <label class="field">Volume musik <input type="range" id="vol" min="0" max="1" step="0.05"></label>
    <label class="field">Tambah MP3 <input type="file" id="mp3" accept="audio/*" multiple></label>
    <p id="msg" class="muted" role="status">Lagu kamu disimpan di HP ini saja, diputar sebelum lagu bawaan.</p>
    ${check('pemutar', 'Pemutar melayang')}
    <div id="songs"></div>
    <dialog id="lagu-edit" aria-label="Ubah lagu"><form method="dialog">
      <img id="lagu-gambar" alt="Gambar lagu" hidden>
      <label>Nama lagu<input type="text" id="lagu-nama" maxlength="60"></label>
      <label>Gambar<input type="file" id="lagu-file" accept="image/*"></label>
      <p id="lagu-salah" class="muted" role="status"></p>
      <div class="row"><button type="button" id="lagu-batal">Batal</button><button value="simpan">Simpan</button></div>
    </form></dialog>
    <h3>Lagu bawaan</h3><div class="bawaan">${BAWAAN.map((s, i) => `<button type="button" data-bawaan="${i}">${s.name}</button>`).join('')}</div>
`;
  let gambarUrl = [];
  const bebas = () => { gambarUrl.forEach(URL.revokeObjectURL); gambarUrl = []; };
  const alamat = blob => { const u = URL.createObjectURL(blob); gambarUrl.push(u); return u; };
  const list = async () => {
    try {
      const all = await songs(), box = $('#songs');
      if (!box) return;
      bebas();
      box.replaceChildren(...all.map((song, i) => {
        const row = document.createElement('div');
        row.className = 'song';
        row.innerHTML = '<span class="sampul" aria-hidden="true">♪</span><button class="play"></button><button class="edit" aria-label="Ubah nama dan gambar" title="Ubah">✎</button><button class="del" aria-label="Hapus lagu" title="Hapus">✕</button>';
        if (song.cover) { const img = new Image(); img.alt = ''; img.src = alamat(song.cover); row.firstChild.replaceChildren(img); }
        const [putar, ubah, hapus] = row.querySelectorAll('button');
        putar.textContent = song.name;
        putar.onclick = () => { settings.music = true; save('ax-settings', settings); applySettings(); startMusic(i); };
        ubah.onclick = () => edit(song);
        hapus.onclick = async () => { await removeSong(song.id); if (settings.music) startMusic(0); list(); };
        return row;
      }));
    } catch { $('#msg').textContent = 'Browser ini memblokir penyimpanan, lagu tidak bisa disimpan.'; }
  };
  // Ganti nama dan gambar lagu. Gambar dipotong persegi dan dikecilkan supaya hemat memori.
  function edit(song) {
    const d = $('#lagu-edit'), img = $('#lagu-gambar');
    let cover = song.cover || null;
    const tampil = () => { img.hidden = !cover; if (cover) img.src = alamat(cover); };
    $('#lagu-nama').value = song.name;
    $('#lagu-file').value = '';
    $('#lagu-salah').textContent = '';
    d.returnValue = '';
    $('#lagu-batal').onclick = () => d.close();
    tampil();
    $('#lagu-file').onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      try { cover = await persegi(file); $('#lagu-salah').textContent = ''; tampil(); }
      catch { $('#lagu-salah').textContent = 'Gambar tidak bisa dibaca. Coba JPG atau PNG.'; }
    };
    d.onclose = async () => {
      if (d.returnValue !== 'simpan') return;
      try { await updateSong(song.id, { name: $('#lagu-nama')?.value.trim().slice(0, 60) || song.name, cover }); }
      catch { $('#msg').textContent = 'Gagal menyimpan. Penyimpanan HP mungkin penuh.'; }
      list();
    };
    d.showModal();
  }
  document.querySelectorAll('[data-bawaan]').forEach(b => { b.onclick = () => { settings.music = true; save('ax-settings', settings); applySettings(); mainBawaan(Number(b.dataset.bawaan)); }; });
  $('#sfx').value = settings.sfx;
  $('#sfx').onchange = e => { settings.sfx = Number(e.target.value); save('ax-settings', settings); play('move', settings); };
  $('#ambien-vol').value = settings.ambienVol;
  $('#ambien-vol').oninput = e => { settings.ambienVol = Number(e.target.value); save('ax-settings', settings); suasana(settings.ambien, settings.ambienVol); };
  unduhan($('#unduhan'));
  $('#vol').value = settings.volume;
  $('#vol').oninput = e => { settings.volume = Number(e.target.value); setVolume(settings.volume); save('ax-settings', settings); };
  $('#mp3').onchange = async e => {
    const files = [...e.target.files], good = files.filter(f => f.type.startsWith('audio/') && f.size <= 20e6);
    try {
      for (const f of good) await addSong(f);
      const baruSatu = good.length === 1 && (await songs()).at(-1);
      if (baruSatu) edit(baruSatu);
      $('#msg').textContent = `${good.length} lagu ditambahkan${good.length < files.length ? ', sisanya bukan audio atau lebih dari 20 MB' : ''}.`;
      if (good.length && settings.music) startMusic();
    } catch { $('#msg').textContent = 'Gagal menyimpan. Penyimpanan HP mungkin penuh.'; }
    e.target.value = '';
    list();
  };
  list();
  document.querySelectorAll('[data-key]').forEach(el => {
    const key = el.dataset.key;
    if (el.type === 'checkbox') el.checked = settings[key]; else el.value = settings[key];
    el.onchange = () => { settings[key] = el.type === 'checkbox' ? el.checked : el.value; save('ax-settings', settings); applySettings(); if (key === 'voice') play('capture', settings); if (key === 'ambien') suasana(settings.ambien, settings.ambienVol); if (key === 'bidak') {
      setPieces(settings.bidak);
      latar(settings);
      if (PASANGAN[settings.bidak]) { settings.theme = PASANGAN[settings.bidak]; save('ax-settings', settings); applySettings(); $('[data-key=theme]').value = settings.theme; }
    } };
  });
}

const tools = { $, settings, load, save, applySettings, mission: type => mission(type) };
function online() { cleanup = onlineScreen(tools, location.hash.split('/')[2]); }

const routes = { '': home, main: local, bot: botList, lawan: versus, pembukaan: book, puzzle: () => { cleanup = puzzles(tools); }, latihan: () => { cleanup = puzzles(tools); }, belajar: learn, analisis: review, misi, profil: () => { cleanup = profil({ ...tools, profile }); }, pemain: () => { cleanup = pemain(tools); }, setelan, online, teman: () => { cleanup = teman(tools); }, turnamen: () => { cleanup = turnamenScreen(tools, location.hash.split('/')[2]); }, admin: () => { cleanup = adminRoom(tools); }, editor: () => { cleanup = editor(tools); }, riwayat: () => { cleanup = riwayat(tools); }, peringkat: () => { cleanup = peringkat(tools); }, hadiah: () => hadiah(tools), menu: () => menu(tools), statistik: () => statistik(tools), cadangan: () => cadangan(tools), putar, koordinat: () => { cleanup = koordinat(tools); }, akhir: () => akhir(tools), petualangan: () => { cleanup = petualangan(tools); }, mode };
function mode() {
  const id = location.hash.split('/')[2];
  if (!Object.hasOwn(MODE, id || '')) return daftarMode(tools);
  cleanup = mainMode({ ...tools, announce, ulang: () => render() }, id);
}

// Game yang dibagikan lewat tautan: simpan sebagai game terakhir lalu buka Analisis.
function putar() {
  try { save('ax-last', bacaTautan(location.hash.split('/')[2])); }
  catch { $('#view').innerHTML = '<h1>Putar ulang</h1><p class="status">Tautan game ini rusak atau tidak lengkap.</p>'; return; }
  history.replaceState(null, '', '#/analisis');
  review();
}

// Iseng: hanya tampilan, papan kembali normal pada langkah berikutnya.
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.target.matches('input, select, textarea')) return;
  const key = e.key.toLowerCase();
  if (key === 'f') $('#board')?.animate([0, -8, 8, -5, 5, 0].map(x => ({ transform: `translate(${x}px, ${x / 2}px)` })), 400);
  if (key === 't') $('#board .sq:hover svg')?.animate([{ transform: 'none' }, { transform: 'translate(300px,-300px) rotate(720deg)', opacity: 0 }], { duration: 600, fill: 'forwards' });
});

// Di komputer: papan di kiri, kontrol di kanan.
function layout() {
  const view = $('#view'), board = view.querySelector(':scope > #board');
  view.classList.remove('split');
  if (!board || document.body.dataset.form !== 'desktop' || innerWidth < 900) return;
  const stage = document.createElement('div'), side = document.createElement('div'), all = [...view.children];
  stage.className = 'stage'; side.className = 'side';
  for (const el of all) (el === board || el.classList.contains('taken') ? stage : side).append(el);
  view.append(stage, side);
  view.classList.add('split');
}

// Tombol panah keyboard untuk mundur dan maju.
addEventListener('keydown', e => {
  if (e.target.matches('input, select, textarea')) return;
  const id = e.key === 'ArrowLeft' ? '#prev' : e.key === 'ArrowRight' ? '#next' : '';
  const button = id && $(`#view ${id}`);
  if (button && !button.disabled && !button.hidden) { e.preventDefault(); button.click(); }
});

// Layar tetap menyala selama di layar permainan.
let awake;
async function stayAwake() {
  const playing = ['lawan', 'online', 'main', 'puzzle', 'mode'].includes(location.hash.split('/')[1]);
  try {
    if (playing && !document.hidden) { if (!awake || awake.released) awake = await navigator.wakeLock?.request('screen'); }
    else { await awake?.release(); awake = null; }
  } catch { /* ditolak browser, misalnya baterai hemat */ }
}
document.addEventListener('visibilitychange', stayAwake);

// Mode fokus: hanya papan dan kontrol game.
const focusMode = on => {
  document.body.classList.toggle('focus', on);
  $('#focus').setAttribute('aria-label', on ? 'Keluar mode fokus' : 'Mode fokus');
  $('#focus').setAttribute('aria-pressed', on);
};
$('#focus').onclick = () => focusMode(!document.body.classList.contains('focus'));
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) focusMode(false); });

// Roda mouse di atas papan: mundur dan maju (di layar yang punya riwayat).
let wheeled = 0;
addEventListener('wheel', e => {
  if (!e.target.closest?.('#board') || Math.abs(e.deltaY) < 4) return;
  const button = $(`#view ${e.deltaY < 0 ? '#prev' : '#next'}`);
  if (!button || button.hidden) return;
  e.preventDefault();
  if (!button.disabled && e.timeStamp - wheeled > 120) { wheeled = e.timeStamp; button.click(); }
}, { passive: false });

function render() {
  $('#over').close();
  $('#promo').close();
  cleanup(); cleanup = () => {};
  const route = location.hash.split('/')[1] || '';
  // Pohon disiram sendiri, sekali sehari.
  const air = siram();
  if (air) toast(`Pohon streak disiram: +${air} koin`);
  (routes[route] || home)();
  hiasJudul(route);
  layout();
  const boardScreen = !!$('#view #board');
  $('#focus').hidden = !boardScreen;
  if (!boardScreen) focusMode(false);
  stayAwake();
  document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === `#/${route === 'lawan' ? 'bot' : route === 'setelan' ? 'menu' : route}`));
  scrollTo(0, 0);
}
riakSentuh(() => settings);
pantauPesta({ settings, profile, load });
addEventListener('hashchange', render);
addEventListener('hashchange', refreshAdmin);
refreshAdmin();
setVolume(settings.volume);
applySettings();
setPieces(settings.bidak);
render();
muatMusimServer();
// Layar loading maskot: ditahan sebentar supaya animasinya kelihatan, lalu hilang.
const splash = $('#splash');
if (splash) {
  const tenang = settings.hp === 'kentang' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 350); }, tenang ? 0 : Math.max(0, 1200 - performance.now()));
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

handleRedirect().then(error => {
  if (error === undefined) return; // bukan kembali dari Google
  if (error) alert(error);
  render();
  refreshAdmin();
});
