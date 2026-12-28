// Puzzle dari database Lichess (CC0): 30 set x 5.000, satu set per hari.
import { Chess } from './vendor/chess.js';
import { createBoard } from './board.js';
import { moveSound, play, confetti } from './fx.js';
import { asisten } from './asisten.js';

export const PER = 5000, SETS = 30;
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const cache = new Map();
export function daySet(day = today()) {
  const n = day % SETS;
  if (!cache.has(n)) cache.set(n, fetch(`assets/pz/${String(n).padStart(2, '0')}.json`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(e => { cache.delete(n); throw e; }));
  return cache.get(n);
}

export const TEMA = [['', 'Semua tema'], ['mateIn1', 'Mat 1'], ['mateIn2', 'Mat 2'], ['mateIn3', 'Mat 3'], ['fork', 'Garpu'], ['pin', 'Paku'], ['skewer', 'Tusuk'], ['discoveredAttack', 'Serangan bukaan'], ['sacrifice', 'Korban'], ['hangingPiece', 'Bidak gratis'], ['backRankMate', 'Mat baris belakang'], ['endgame', 'Akhir permainan'], ['opening', 'Pembukaan']];
const uci = s => ({ from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4] });
const hasil = (rating, lawan, benar) => Math.max(100, Math.round(rating + 32 * (benar - 1 / (1 + 10 ** ((lawan - rating) / 400)))));

export function puzzles({ $, settings, load, save, mission }) {
  const game = new Chess(), day = today();
  let list = [], current, line = [], at = 0, mode = 'harian', alive = true, busy = true, failed = false;
  let clock, delay, left = 0, score = 0, lives = 3, combo = 0;
  let rating = Math.round(Number(load('ax-rating', 600))) || 600;
  let daily = load('ax-daily', {});
  if (daily.day !== day) daily = { day, i: 0, done: [] };
  const used = new Set();
  $('#view').innerHTML = `<h1>Puzzle</h1>
    <div class="modes" role="group" aria-label="Mode puzzle"><button data-mode="harian">Harian</button><button data-mode="rating">Berating</button><button data-mode="rush">Rush</button><button data-mode="nyawa">3 Nyawa</button></div>
    <div class="pz-info"><b id="pz-title"></b><span id="pz-side"></span></div>
    <div class="meter" id="meter" hidden><i></i></div>
    <p class="status" role="status">Memuat 5.000 puzzle hari ini...</p><div id="board"></div><div id="asisten"></div>
    <div class="row"><button id="hint">Petunjuk</button><button id="solve">Solusi</button><button id="prev">Sebelumnya</button><button id="next">Berikutnya</button></div>
    <label class="field" id="f-tema">Tema <select id="tema">${TEMA.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <label class="field" id="f-no">Lompat ke nomor <input id="no" type="number" min="1" max="${PER}" inputmode="numeric"></label>`;
  const board = createBoard($('#board'), { game, settings, canMove: () => !busy, onMove(from, to, promotion) {
    const m = game.move({ from, to, promotion }), want = uci(line[at]);
    moveSound(game, m, settings);
    if (game.isCheckmate() || (from === want.from && to === want.to && (!want.promotion || want.promotion === promotion))) {
      at++;
      board.render();
      if (game.isCheckmate() || at >= line.length) return solved();
      $('.status').textContent = 'Tepat, lanjutkan.';
      busy = true;
      delay = setTimeout(answer, 450);
    } else wrong(m);
  } });

  const guru = asisten($('#asisten'));
  function answer() {
    if (!alive) return;
    moveSound(game, game.move(uci(line[at++])), settings);
    board.render();
    busy = false;
  }
  function info() {
    const run = mode === 'rush' || mode === 'nyawa';
    $('#pz-title').textContent = mode === 'harian' ? `Puzzle ${daily.i + 1} dari ${PER}`
      : mode === 'rating' ? `Rating kamu ${rating}`
      : mode === 'rush' ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} | benar ${score}`
      : `Skor ${score} | nyawa ${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}`;
    $('#meter').hidden = mode !== 'harian';
    $('#meter i').style.width = `${daily.done.length / PER * 100}%`;
    $('#meter').title = `${daily.done.length} selesai hari ini`;
    $('#f-no').hidden = mode !== 'harian';
    $('#f-tema').hidden = mode === 'harian';
    $('#prev').hidden = mode !== 'harian';
    $('#solve').hidden = $('#hint').hidden = run;
    $('#next').hidden = run;
  }
  function open(p) {
    clearTimeout(delay);
    current = p;
    line = p[1].split(' ');
    at = 0; busy = true; failed = false;
    game.load(p[0]);
    const side = game.turn() === 'w' ? 'b' : 'w';
    board.flip(side === 'b');
    board.reset();
    $('#pz-side').textContent = `${side === 'w' ? 'Putih' : 'Hitam'} jalan | ${p[2]}`;
    $('.status').textContent = 'Cari langkah terbaik.';
    info();
    delay = setTimeout(answer, 500); // langkah lawan yang membuka puzzle
  }
  function pick() {
    const tema = $('#tema').value;
    let pool = tema ? list.filter(p => p[3].split(' ').includes(tema)) : list;
    if (mode === 'harian') return list[daily.i];
    const fresh = pool.filter(p => !used.has(p));
    if (fresh.length) pool = fresh; else used.clear();
    const goal = mode === 'rating' ? rating : 600 + score * 60;
    const near = pool.filter(p => Math.abs(p[2] - goal) <= 100);
    const from = near.length ? near : [pool.reduce((a, b) => Math.abs(b[2] - goal) < Math.abs(a[2] - goal) ? b : a)];
    const p = from[Math.floor(Math.random() * from.length)];
    used.add(p);
    return p;
  }
  const next = () => { if (alive && list.length) open(pick()); };
  function go(i) {
    daily.i = Math.max(0, Math.min(PER - 1, i));
    save('ax-daily', daily);
    next();
  }
  function solved() {
    busy = true;
    combo = failed ? 0 : combo + 1;
    guru.react(combo >= 3 ? 'brilliant' : 'benar', combo >= 3 ? `${combo} beruntun! Panas nih.` : undefined);
    play(combo >= 3 ? 'streak' : 'correct', settings);
    mission('puzzle');
    $('#board').classList.remove('good'); void $('#board').offsetWidth; $('#board').classList.add('good');
    $('.status').textContent = combo >= 3 ? `Benar! ${combo} beruntun.` : 'Benar!';
    if (combo && combo % 10 === 0) confetti(settings);
    if (mode === 'harian') {
      if (!daily.done.includes(daily.i)) daily.done.push(daily.i);
      save('ax-daily', daily);
      delay = setTimeout(() => go(daily.i + 1), 1100);
    } else if (mode === 'rating') {
      if (!failed) { rating = hasil(rating, current[2], 1); save('ax-rating', rating); }
      delay = setTimeout(next, 1100);
    } else { score++; delay = setTimeout(next, 500); }
    info();
  }
  function wrong(m) {
    busy = true;
    combo = 0;
    play('wrong', settings);
    guru.react('salah');
    $('#board').classList.remove('bad'); void $('#board').offsetWidth; $('#board').classList.add('bad');
    $('.status').textContent = `${m.san} belum tepat.`;
    if (mode === 'rating' && !failed) { rating = hasil(rating, current[2], 0); save('ax-rating', rating); }
    failed = true;
    if (mode === 'rush' || mode === 'nyawa') {
      lives--;
      info();
      delay = setTimeout(() => lives > 0 ? next() : finish(), 700);
      return;
    }
    info();
    delay = setTimeout(() => { game.undo(); board.reset(); busy = false; }, 600);
  }
  function finish() {
    clearInterval(clock); clearTimeout(delay);
    busy = true;
    const key = mode === 'rush' ? 'ax-rush' : 'ax-nyawa';
    const best = Math.max(score, Number(load(key, 0)) || 0);
    save(key, best);
    $('.status').textContent = `Selesai: ${score} benar. Rekor ${best}. Tekan ${mode === 'rush' ? 'Rush' : '3 Nyawa'} untuk ulang.`;
    play('win', settings);
  }
  function start(value) {
    clearInterval(clock); clearTimeout(delay);
    mode = value; score = 0; lives = 3; combo = 0; left = 180; used.clear();
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    if (mode === 'rush') clock = setInterval(() => { left--; info(); if (left === 10) play('tick', settings); if (left <= 0) finish(); }, 1000);
    next();
  }
  document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => { if (list.length) start(b.dataset.mode); }; });
  $('#tema').onchange = () => start(mode);
  $('#no').onchange = e => { if (list.length && Number(e.target.value) >= 1) go(Math.trunc(Number(e.target.value)) - 1); };
  $('#next').onclick = () => { combo = 0; if (mode === 'harian') go(daily.i + 1); else next(); };
  $('#prev').onclick = () => go(daily.i - 1);
  $('#hint').onclick = () => { if (!busy) { failed = true; board.select(uci(line[at]).from); $('.status').textContent = 'Gerakkan bidak yang menyala.'; } };
  $('#solve').onclick = () => {
    if (busy) return;
    failed = true; busy = true; combo = 0;
    const step = () => {
      if (!alive) return;
      if (at >= line.length) { $('.status').textContent = 'Itu solusinya.'; return; }
      moveSound(game, game.move(uci(line[at++])), settings);
      board.render();
      delay = setTimeout(step, 700);
    };
    step();
  };
  info();
  daySet(day).then(d => { if (alive) { list = d; start('harian'); } })
    .catch(() => { if (alive) $('.status').textContent = 'Puzzle gagal dimuat. Cek internet lalu buka lagi.'; });
  return () => { alive = false; clearInterval(clock); clearTimeout(delay); };
}
