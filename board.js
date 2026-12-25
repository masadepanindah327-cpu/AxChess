export const NAMA = { q: 'Menteri', r: 'Benteng', b: 'Gajah', n: 'Kuda', p: 'Pion', k: 'Raja' };
export const piece = p => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="assets/pieces.svg#${p.color}${p.type}"/></svg>`;

// Papan yang dipakai semua layar. onMove(from, to, promotion) dipanggil untuk langkah legal.
export function createBoard(el, { game, canMove = () => true, onMove, settings }) {
  let selected = null, flipped = false, hint = null;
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
      if (hint && (hint.from === name || hint.to === name)) b.classList.add('hint');
      if (p && p.type === 'k' && p.color === game.turn() && game.inCheck()) b.classList.add('check');
      if (settings.dots && targets.some(m => m.to === name)) b.classList.add('to', ...(p ? ['cap'] : []));
      b.dataset.sq = name;
      b.setAttribute('aria-label', p ? `${name}, ${NAMA[p.type]} ${p.color === 'w' ? 'putih' : 'hitam'}` : name);
      if (p) b.innerHTML = piece(p);
      if (settings.coords) {
        if (row === 7) b.insertAdjacentHTML('beforeend', `<i class="file">${name[0]}</i>`);
        if (col === 0) b.insertAdjacentHTML('beforeend', `<i class="rank">${name[1]}</i>`);
      }
      el.append(b);
    }
    if (focused) el.querySelector(`[data-sq="${focused}"]`).focus();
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

  async function choose(name) {
    if (selected && await tryMove(selected, name)) return;
    selected = mine(game.get(name)) && selected !== name ? name : null;
    render();
  }

  el.addEventListener('pointerdown', e => {
    const sq = e.target.closest('.sq');
    if (!sq || e.button) return;
    const from = sq.dataset.sq, p = game.get(from);
    if (!mine(p)) { choose(from); return; }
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
      if (!to || !await tryMove(from, to)) render();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });
  el.addEventListener('click', e => {
    const sq = e.target.closest('.sq');
    if (sq && e.detail === 0) choose(sq.dataset.sq);
  });

  return {
    render,
    reset() { selected = null; hint = null; render(); },
    flip(value = !flipped) { flipped = value; render(); },
    hint(move) { hint = move; render(); },
    select(name) { selected = name; render(); },
  };
}
