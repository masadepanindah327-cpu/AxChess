import { Chess } from './vendor/chess.js';

const $ = id => document.getElementById(id);
const NAMA = { q: 'Menteri', r: 'Benteng', b: 'Gajah', n: 'Kuda', p: 'Pion', k: 'Raja' };
const game = new Chess();
let selected = null, flipped = false, soundOn = true, audio;

try { const pgn = localStorage.getItem('axchess-pgn'); if (pgn) game.loadPgn(pgn); } catch { /* mulai dari awal */ }

const piece = p => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="assets/pieces.svg#${p.color}${p.type}"/></svg>`;

function sound(capture) {
  if (!soundOn) return;
  audio ||= new AudioContext();
  const t = audio.currentTime;
  for (const [freq, delay] of capture ? [[320, 0], [180, 0.06]] : [[210, 0]]) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t + delay);
    o.frequency.exponentialRampToValueAtTime(freq / 2, t + delay + 0.08);
    g.gain.setValueAtTime(0.35, t + delay);
    g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.1);
    o.connect(g).connect(audio.destination);
    o.start(t + delay);
    o.stop(t + delay + 0.11);
  }
}

function statusText() {
  const siapa = game.turn() === 'w' ? 'Putih' : 'Hitam';
  if (game.isCheckmate()) return `Skakmat. ${siapa === 'Putih' ? 'Hitam' : 'Putih'} menang.`;
  if (game.isStalemate()) return 'Remis: pat.';
  if (game.isThreefoldRepetition()) return 'Remis: posisi berulang tiga kali.';
  if (game.isInsufficientMaterial()) return 'Remis: bidak tidak cukup.';
  if (game.isDraw()) return 'Remis: aturan 50 langkah.';
  return `Giliran ${siapa}${game.inCheck() ? ', skak!' : ''}`;
}

function render() {
  const focused = document.activeElement?.dataset?.sq;
  const last = game.history({ verbose: true }).at(-1);
  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];
  const board = $('board');
  board.replaceChildren();
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const r = flipped ? 7 - row : row, c = flipped ? 7 - col : col;
    const name = 'abcdefgh'[c] + (8 - r);
    const p = game.get(name);
    const el = document.createElement('button');
    el.className = 'sq' + ((r + c) % 2 ? ' dark' : '');
    if (last && (last.from === name || last.to === name)) el.classList.add('last');
    if (selected === name) el.classList.add('sel');
    if (p && p.type === 'k' && p.color === game.turn() && game.inCheck()) el.classList.add('check');
    if (targets.some(m => m.to === name)) el.classList.add('to', ...(p ? ['cap'] : []));
    el.dataset.sq = name;
    el.setAttribute('aria-label', p ? `${name}, ${NAMA[p.type]} ${p.color === 'w' ? 'putih' : 'hitam'}` : name);
    if (p) el.innerHTML = piece(p);
    board.append(el);
  }
  if (focused) board.querySelector(`[data-sq="${focused}"]`).focus();
  $('status').textContent = statusText();
  $('undo').disabled = !game.history().length;
  const h = game.history();
  $('moves').replaceChildren(...Array.from({ length: Math.ceil(h.length / 2) }, (_, i) => {
    const li = document.createElement('li');
    li.textContent = `${h[i * 2]} ${h[i * 2 + 1] || ''}`;
    return li;
  }));
  $('moves').scrollTop = $('moves').scrollHeight;
  try { localStorage.setItem('axchess-pgn', game.pgn()); } catch { /* penyimpanan diblokir */ }
}

function askPromotion(color) {
  const dialog = $('promo');
  dialog.querySelector('form').innerHTML = ['q', 'r', 'b', 'n']
    .map(type => `<button value="${type}" aria-label="${NAMA[type]}">${piece({ color, type })}</button>`).join('');
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(done => dialog.addEventListener('close', () => done(dialog.returnValue), { once: true }));
}

async function tryMove(from, to) {
  const options = game.moves({ square: from, verbose: true }).filter(m => m.to === to);
  if (!options.length || game.isGameOver()) return false;
  let promotion;
  if (options[0].promotion) {
    promotion = await askPromotion(game.turn());
    if (!promotion) return false;
  }
  const move = game.move({ from, to, promotion });
  selected = null;
  sound(!!move.captured);
  render();
  return true;
}

async function choose(name) {
  if (selected && await tryMove(selected, name)) return;
  const p = game.get(name);
  selected = p && p.color === game.turn() && selected !== name ? name : null;
  render();
}

// Seret bidak (mouse dan sentuh). Ketuk biasa ditangani di sini juga.
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq');
  if (!sq || e.button) return;
  const from = sq.dataset.sq, p = game.get(from);
  if (!p || p.color !== game.turn()) { choose(from); return; }
  const wasSelected = selected === from;
  selected = from;
  render();
  const size = sq.getBoundingClientRect().width;
  let ghost;
  const move = ev => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      document.body.insertAdjacentHTML('beforeend', piece(p));
      ghost = document.body.lastElementChild;
      ghost.classList.add('ghost');
      ghost.style.width = ghost.style.height = `${size}px`;
      $('board').querySelector(`[data-sq="${from}"] svg`).style.opacity = 0.3;
    }
    ghost.style.left = `${ev.clientX - size / 2}px`;
    ghost.style.top = `${ev.clientY - size / 2}px`;
  };
  const end = async ev => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    if (!ghost) {
      if (wasSelected) { selected = null; render(); }
      return;
    }
    ghost.remove();
    const to = ev.type === 'pointerup' && document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.sq')?.dataset.sq;
    if (!to || !await tryMove(from, to)) render();
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});
// Keyboard: Enter/Spasi memicu click dengan detail 0.
$('board').addEventListener('click', e => {
  const sq = e.target.closest('.sq');
  if (sq && e.detail === 0) choose(sq.dataset.sq);
});

$('undo').onclick = () => { game.undo(); selected = null; render(); };
$('flip').onclick = () => { flipped = !flipped; render(); };
$('sound').onclick = e => {
  soundOn = !soundOn;
  e.target.textContent = `Suara: ${soundOn ? 'hidup' : 'mati'}`;
  e.target.setAttribute('aria-pressed', soundOn);
};
$('new').onclick = () => { $('confirm').returnValue = ''; $('confirm').showModal(); };
$('confirm').addEventListener('close', () => {
  if ($('confirm').returnValue === 'yes') { game.reset(); selected = null; render(); }
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
