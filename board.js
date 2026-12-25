import { calm } from './fx.js';

const LAMA = { none: 0, slow: 450, medium: 250, fast: 120, arcade: 380 };
const WARNA = e => e.shiftKey ? '#2e9e44' : e.ctrlKey ? '#d33a2c' : e.altKey ? '#1f6fe0' : '#e8920c';

export const NAMA = { q: 'Menteri', r: 'Benteng', b: 'Gajah', n: 'Kuda', p: 'Pion', k: 'Raja' };

// Sprite disisipkan ke halaman. <use> ke berkas luar bisa dimuat ulang tiap papan digambar, semua bidak jadi kedip.
let sprite = 'assets/pieces.svg';
try {
  const res = await fetch(sprite);
  if (res.ok) {
    const svg = document.importNode(new DOMParser().parseFromString(await res.text(), 'image/svg+xml').documentElement, true);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    document.body.append(svg);
    sprite = '';
  }
} catch { /* gagal diunduh: tetap pakai berkas luar */ }
export const piece = p => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="${sprite}#${p.color}${p.type}"/></svg>`;

// Papan yang dipakai semua layar. onMove(from, to, promotion) dipanggil untuk langkah legal.
export function createBoard(el, { game, canMove = () => true, onMove, settings, premoveColor = () => null }) {
  let selected = null, flipped = false, hint = null, pre = null, badge = null, arrows = [], seen = game.history().length, from2 = null;
  el.classList.add('board');

  function render() {
    const focused = el.contains(document.activeElement) && document.activeElement.dataset.sq;
    const last = game.history({ verbose: true }).at(-1);
    const targets = selected ? game.moves({ square: selected, verbose: true }) : [];
    el.replaceChildren();
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const r = flipped ? 7 - row : row, c = flipped ? 7 - col : col;
      const name = 'abcdefgh'[c] + (8 - r), p = game.get(name);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sq' + ((r + c) % 2 ? ' dark' : '');
      if (last && (last.from === name || last.to === name)) b.classList.add('last');
      if (selected === name) b.classList.add('sel');
      if (pre && (pre.from === name || pre.to === name)) b.classList.add('pre');
      if (p && p.type === 'k' && p.color === game.turn() && game.inCheck()) b.classList.add('check');
      if (settings.dots && targets.some(m => m.to === name)) b.classList.add('to', ...(p ? ['cap'] : []));
      b.dataset.sq = name;
      b.setAttribute('aria-label', p ? `${name}, ${NAMA[p.type]} ${p.color === 'w' ? 'putih' : 'hitam'}` : name);
      if (p) b.innerHTML = piece(p);
      if (settings.coords) {
        if (row === 7) b.insertAdjacentHTML('beforeend', `<i class="file">${name[0]}</i>`);
        if (col === 0) b.insertAdjacentHTML('beforeend', `<i class="rank">${name[1]}</i>`);
      }
      if (badge && badge.square === name) b.insertAdjacentHTML('beforeend', `<em class="badge ${badge.kind}">${badge.text}</em>`);
      if (game.isGameOver() && p?.type === 'k') {
        const [kind, text] = !game.isCheckmate() ? ['draw', '½'] : p.color === game.turn() ? ['bad', '#'] : ['win', '♔'];
        b.insertAdjacentHTML('beforeend', `<em class="badge ${kind}">${text}</em>`);
      }
      el.append(b);
    }
    if (focused) el.querySelector(`[data-sq="${focused}"]`).focus();
    drawArrows();
    animate(last);
  }

  const center = name => {
    let x = 'abcdefgh'.indexOf(name[0]), y = 8 - Number(name[1]);
    if (flipped) { x = 7 - x; y = 7 - y; }
    return [x * 10 + 5, y * 10 + 5];
  };

  function drawArrows() {
    el.querySelector('.arrows')?.remove();
    const all = [...arrows, ...(hint ? [{ ...hint, color: '#2e9e44' }] : [])];
    if (!all.length) return;
    const shapes = all.map(({ from, to, color }) => {
      const [x1, y1] = center(from), [x2, y2] = center(to);
      if (from === to) return `<circle cx="${x1}" cy="${y1}" r="4.4" fill="none" stroke="${color}" stroke-width="1"/>`;
      const a = Math.atan2(y2 - y1, x2 - x1), tip = (d, w) => `${x2 - Math.cos(a) * d - Math.sin(a) * w},${y2 - Math.sin(a) * d + Math.cos(a) * w}`;
      return `<g class="arrow" fill="${color}"><line x1="${x1}" y1="${y1}" x2="${x2 - Math.cos(a) * 4}" y2="${y2 - Math.sin(a) * 4}" stroke="${color}" stroke-width="2.2"/><polygon points="${x2},${y2} ${tip(4.5, 3)} ${tip(4.5, -3)}"/></g>`;
    }).join('');
    el.insertAdjacentHTML('beforeend', `<svg class="arrows" viewBox="0 0 80 80" aria-hidden="true">${shapes}</svg>`);
  }

  // Geser bidak dari petak asal kalau baru ada satu langkah maju.
  function animate(last) {
    const length = game.history().length, forward = length === seen + 1;
    seen = length;
    const ms = calm(settings) ? 0 : LAMA[settings.anim] ?? 250;
    if (!forward || !ms) return;
    const pairs = [[last.from, last.to]];
    if (last.flags.includes('k')) pairs.push(['h' + last.to[1], 'f' + last.to[1]]);
    if (last.flags.includes('q')) pairs.push(['a' + last.to[1], 'd' + last.to[1]]);
    for (const [from, to] of pairs) {
      const piece = el.querySelector(`[data-sq="${to}"] svg`);
      const size = el.clientWidth / 8, [x1, y1] = center(from), [x2, y2] = center(to);
      piece?.animate([{ transform: `translate(${(x1 - x2) / 10 * size}px, ${(y1 - y2) / 10 * size}px)`, zIndex: 3 }, { transform: 'none', zIndex: 3 }],
        { duration: ms, easing: settings.anim === 'arcade' ? 'cubic-bezier(.3,1.6,.5,1)' : 'ease-out' });
    }
  }

  function askPromotion(color) {
    const d = document.getElementById('promo');
    d.querySelector('form').innerHTML = ['q', 'r', 'b', 'n']
      .map(t => `<button value="${t}" aria-label="${NAMA[t]}">${piece({ color, type: t })}</button>`).join('');
    d.returnValue = '';
    d.showModal();
    return new Promise(done => d.addEventListener('close', () => done(d.returnValue), { once: true }));
  }

  async function tryMove(from, to) {
    const options = game.moves({ square: from, verbose: true }).filter(m => m.to === to);
    if (!options.length || !canMove()) return false;
    const promotion = options[0].promotion ? await askPromotion(game.turn()) : undefined;
    if (promotion === '') return false;
    selected = null; hint = null;
    onMove(from, to, promotion);
    return true;
  }

  const mine = p => p && p.color === game.turn() && canMove();
  // Langkah antre saat menunggu lawan.
  const early = p => p && p.color === premoveColor() && p.color !== game.turn();

  async function choose(name) {
    if (selected && early(game.get(selected)) && selected !== name && !early(game.get(name))) {
      pre = { from: selected, to: name }; selected = null; render(); return;
    }
    if (selected && await tryMove(selected, name)) return;
    pre = null;
    const p = game.get(name);
    selected = (mine(p) || early(p)) && selected !== name ? name : null;
    render();
  }

  el.addEventListener('pointerdown', e => {
    const sq = e.target.closest('.sq');
    if (!sq) return;
    if (e.button === 2) { from2 = sq.dataset.sq; return; }
    if (e.button) return;
    arrows = [];
    const from = sq.dataset.sq, p = game.get(from);
    if (!mine(p) && !early(p)) { choose(from); return; }
    const was = selected === from, size = sq.getBoundingClientRect().width;
    selected = from;
    render();
    let ghost;
    const move = ev => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
        document.body.insertAdjacentHTML('beforeend', piece(p));
        ghost = document.body.lastElementChild;
        ghost.classList.add('ghost');
        ghost.style.width = ghost.style.height = `${size}px`;
        el.querySelector(`[data-sq="${from}"] svg`).style.opacity = 0.3;
      }
      ghost.style.left = `${ev.clientX - size / 2}px`;
      ghost.style.top = `${ev.clientY - size / 2}px`;
    };
    const end = async ev => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      if (!ghost) { if (was) { selected = null; render(); } return; }
      ghost.remove();
      const to = ev.type === 'pointerup' && document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.sq')?.dataset.sq;
      if (to && to !== from && early(p)) { pre = { from, to }; selected = null; render(); return; }
      if (!to || !await tryMove(from, to)) render();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerup', e => {
    const to = e.button === 2 && e.target.closest('.sq')?.dataset.sq;
    if (!to || !from2) return;
    pre = null; selected = null;
    const i = arrows.findIndex(a => a.from === from2 && a.to === to);
    if (i >= 0) arrows.splice(i, 1); else arrows.push({ from: from2, to, color: WARNA(e) });
    from2 = null;
    render();
  });
  el.addEventListener('click', e => {
    const sq = e.target.closest('.sq');
    if (sq && e.detail === 0) choose(sq.dataset.sq);
  });

  return {
    render,
    reset() { selected = null; hint = null; pre = null; badge = null; arrows = []; render(); },
    badge(value) { badge = value; render(); },
    async runPremove() {
      const m = pre;
      pre = null;
      if (m && !await tryMove(m.from, m.to)) render();
    },
    flip(value = !flipped) { flipped = value; render(); },
    hint(move) { hint = move; render(); },
    select(name) { selected = name; render(); },
  };
}
