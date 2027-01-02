import { calm, play } from './fx.js';
import * as efek from './efek.js';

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

// Petak tujuan premove: ikut bentuk gerak bidaknya. Halangan diabaikan, papan bisa berubah sebelum giliran.
export function premoveTargets(game, from) {
  const p = game.get(from);
  if (!p) return [];
  const f = 'abcdefgh'.indexOf(from[0]), r = from[1] - 1, dir = p.color === 'w' ? 1 : -1;
  const castle = p.type === 'k' && from === (p.color === 'w' ? 'e1' : 'e8') ? game.getCastlingRights(p.color) : {};
  const fits = (dx, dy) => {
    const x = Math.abs(dx), y = Math.abs(dy);
    switch (p.type) {
      case 'n': return x * y === 2;
      case 'b': return x === y;
      case 'r': return !x || !y;
      case 'q': return x === y || !x || !y;
      case 'k': return Math.max(x, y) === 1 || (!y && x === 2 && !!castle[dx > 0 ? 'k' : 'q']);
      default: return x === 0 ? dy === dir || (dy === 2 * dir && r === (p.color === 'w' ? 1 : 6)) : x === 1 && dy === dir;
    }
  };
  const targets = [];
  for (let tf = 0; tf < 8; tf++) for (let tr = 0; tr < 8; tr++) if ((tf !== f || tr !== r) && fits(tf - f, tr - r)) targets.push('abcdefgh'[tf] + (tr + 1));
  return targets;
}

// Papan yang dipakai semua layar. onMove(from, to, promotion) dipanggil untuk langkah legal.
// Papan di layar, dipakai alat admin. Papan mabar online sengaja tidak didaftarkan (engine: false).
export let aktif = null;

export function createBoard(el, { game, canMove = () => true, onMove, settings, premoveColor = () => null, engine = true, taken = false, kabut, ancaman }) {
  let selected = null, flipped = false, hint = null, pre = null, badge = null, arrows = [], seen = game._history.length, from2 = null;
  let dropped = null, asking = null, typing = null;
  el.classList.add('board');
  // Bidak berjatuhan sekali saat papan dibuka, bukan tiap langkah.
  el.classList.add('baru-dibuka');
  setTimeout(() => el.classList.remove('baru-dibuka'), 800);

  // 64 petak dibuat sekali. Tiap gambar ulang hanya menyentuh yang berubah, supaya ringan di HP lemah.
  const squares = Array.from({ length: 64 }, () => {
    const b = document.createElement('button');
    b.type = 'button';
    return b;
  });
  const set = (b, key, value, apply) => { if (b[key] !== value) { b[key] = value; apply(); } };

  // history() memutar ulang seluruh game, terlalu lambat. Ambil langkah terakhir langsung (chess.js 1.4 di vendor/).
  const plies = () => game._history.length;
  const at = x => 'abcdefgh'[x & 15] + '87654321'[x >> 4];
  const lastMove = () => {
    const m = game._history.at(-1)?.move;
    return m && { from: at(m.from), to: at(m.to) };
  };

  function render() {
    const last = lastMove();
    const waiting = !!selected && early(game.get(selected));
    const targets = !selected || !settings.dots ? [] : waiting ? premoveTargets(game, selected) : game.moves({ square: selected, verbose: true }).map(m => m.to);
    const over = game.isGameOver(), mate = over && game.isCheckmate(), turn = game.turn(), checked = game.inCheck();
    if (squares[0].parentNode !== el) el.replaceChildren(...squares);
    const nampak = kabut?.(); // Papan Gelap: petak di luar himpunan ini ditutup
    const sisi = over ? null : ancaman?.(); // warna yang bidaknya ditandai kalau terancam
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const r = flipped ? 7 - row : row, c = flipped ? 7 - col : col;
      const name = 'abcdefgh'[c] + (8 - r), p = game.get(name), b = squares[row * 8 + col];
      let cls = 'sq' + ((r + c) % 2 ? ' dark' : '');
      if (last && (last.from === name || last.to === name)) cls += ' last';
      if (selected === name) cls += ' sel';
      if (pre && (pre.from === name || pre.to === name)) cls += ' pre';
      if (p && p.type === 'k' && p.color === turn && checked) cls += mate ? ' check mated' : ' check';
      if (targets.includes(name)) cls += (p ? ' to cap' : ' to') + (waiting ? ' prem' : '');
      if (sisi && p?.color === sisi && rawan(name, p)) cls += ' terancam';
      let html = p ? piece(p) : '';
      if (settings.coords) {
        if (row === 7) html += `<i class="file">${name[0]}</i>`;
        if (col === 0) html += `<i class="rank">${name[1]}</i>`;
      }
      if (badge && badge.square === name) html += `<em class="badge ${badge.kind}">${badge.text}</em>`;
      if (over && p?.type === 'k') {
        const [kind, text] = !mate ? ['draw', '½'] : p.color === turn ? ['bad', '#'] : ['win', '♔'];
        html += `<em class="badge ${kind}">${text}</em>`;
      }
      let label = p ? `${name}, ${NAMA[p.type]} ${p.color === 'w' ? 'putih' : 'hitam'}` : name;
      if (nampak && !nampak.has(name)) {
        cls = `sq kabut${(r + c) % 2 ? ' dark' : ''}`;
        html = (settings.coords && row === 7 ? `<i class="file">${name[0]}</i>` : '') + (settings.coords && col === 0 ? `<i class="rank">${name[1]}</i>` : '');
        label = `${name}, tertutup`;
      }
      set(b, '_cls', cls, () => { b.className = cls; });
      set(b, '_name', name, () => { b.dataset.sq = name; });
      set(b, '_label', label, () => b.setAttribute('aria-label', label));
      set(b, '_html', html, () => { b.innerHTML = html; });
      // Bersihkan sisa seretan atau animasi.
      if (p && b.firstElementChild?.style.opacity) b.firstElementChild.style.opacity = '';
    }
    drawArrows();
    animate(last);
    if (taken) drawTaken();
    typeBox();
  }

  // Terancam = diserang lawan dan tidak dijaga, atau diserang bidak yang nilainya lebih kecil.
  function rawan(name, p) {
    if (p.type === 'k') return false;
    const lawan = game.attackers(name, p.color === 'w' ? 'b' : 'w');
    if (!lawan.length) return false;
    return !game.attackers(name, p.color).length || lawan.some(s => { const t = game.get(s).type; return t !== 'k' && NILAI[t] < NILAI[p.type]; });
  }

  // Baris bidak yang sudah dimakan dan selisih nilai, di atas dan bawah papan.
  const AWAL = { q: 1, r: 2, b: 2, n: 2, p: 8 }, NILAI = { q: 9, r: 5, b: 3, n: 3, p: 1 };
  let strips;
  function drawTaken() {
    if (!strips) {
      strips = [document.createElement('div'), document.createElement('div')];
      strips.forEach(s => { s.className = 'taken'; });
      el.before(strips[0]); el.after(strips[1]);
    }
    const have = { w: {}, b: {} };
    game.board().flat().forEach(p => { if (p) have[p.color][p.type] = (have[p.color][p.type] || 0) + 1; });
    const points = c => Object.keys(NILAI).reduce((n, t) => n + NILAI[t] * (have[c][t] || 0), 0);
    ['w', 'b'].forEach(color => {
      const enemy = color === 'w' ? 'b' : 'w';
      const lost = Object.keys(AWAL).flatMap(t => Array(Math.max(0, AWAL[t] - (have[enemy][t] || 0))).fill(piece({ color: enemy, type: t })));
      const lead = points(color) - points(enemy);
      const html = lost.join('') + (lead > 0 ? `<b>+${lead}</b>` : '');
      const strip = strips[(color === 'w') === flipped ? 0 : 1];
      set(strip, '_html', html, () => { strip.innerHTML = html; });
    });
  }

  const persen = name => center(name).map(v => v * 1.25);
  // Efek setelah bidak sampai: serpihan, gelombang skak, skakmat, promosi.
  function dampak(move, from, to, level, geser = true) {
    const di = persen(to), penuh = level === 2;
    // Bidak yang diseret sudah diam di tempat: jangan digerakkan lagi.
    if (penuh && geser) efek.mendarat(el.querySelector(`[data-sq="${to}"] svg`));
    if (move.captured) {
      efek.pecah(el, di, move.color === 'w' ? 'b' : 'w', penuh ? 18 : 8);
      efek.gelombang(el, di, '', 2.2);
      if (penuh) {
        efek.guncang(el, move.captured === 'q' ? 7 : 3);
        efek.sprite(el, di, 'asap', 26, 560);
      }
    } else if (penuh) efek.gelombang(el, di, 'halus', 1.7, 380);
    if (move.promotion) { efek.pilar(el, di); if (penuh) efek.sprite(el, di, 'bintang', 36, 800, 180); }
    if (!game.inCheck()) return;
    const raja = game.board().flat().find(p => p && p.type === 'k' && p.color === game.turn());
    const titik = persen(raja.square), mate = game.isCheckmate();
    efek.gelombang(el, titik, 'bahaya', mate ? 7 : 3, mate ? 900 : 560);
    if (!penuh) return;
    efek.kilat(el, mate ? 'mat' : 'skak');
    efek.sprite(el, titik, 'percik', 30, 620, 30);
    if (!mate) return;
    for (const [x, y] of [[-11, -9], [11, -6], [-7, 11], [10, 10]]) efek.sprite(el, [titik[0] + x, titik[1] + y], 'bintang', 14, 1100, 160);
    efek.gelombang(el, titik, 'bahaya', 4.5, 1200);
    efek.guncang(el, 10);
  }

  const center = name => {
    let x = 'abcdefgh'.indexOf(name[0]), y = 8 - Number(name[1]);
    if (flipped) { x = 7 - x; y = 7 - y; }
    return [x * 10 + 5, y * 10 + 5];
  };

  function drawArrows() {
    el.querySelector('.arrows')?.remove();
    const all = [...arrows, ...[hint || []].flat().map((h, i) => ({ ...h, color: ['#2e9e44', '#1f6fe0', '#e8920c'][i] })), ...(pre ? [{ ...pre, color: '#e8466e' }] : [])];
    if (!all.length) return;
    const shapes = all.map(({ from, to, color }) => {
      const [x1, y1] = center(from), [x2, y2] = center(to);
      if (from === to) return `<circle cx="${x1}" cy="${y1}" r="4.4" fill="none" stroke="${color}" stroke-width="1"/>`;
      // Langkah kuda digambar berbentuk L, kaki panjang dulu.
      const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
      const corner = dx * dy === 200 ? (dx > dy ? [x2, y1] : [x1, y2]) : null;
      const [sx, sy] = corner || [x1, y1];
      const a = Math.atan2(y2 - sy, x2 - sx), tip = (d, w) => `${x2 - Math.cos(a) * d - Math.sin(a) * w},${y2 - Math.sin(a) * d + Math.cos(a) * w}`;
      const path = `M${x1} ${y1} ${corner ? `L${sx} ${sy} ` : ''}L${x2 - Math.cos(a) * 4} ${y2 - Math.sin(a) * 4}`;
      return `<g class="arrow" fill="${color}"><path d="${path}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="${x2},${y2} ${tip(4.5, 3)} ${tip(4.5, -3)}"/></g>`;
    }).join('');
    el.insertAdjacentHTML('beforeend', `<svg class="arrows" viewBox="0 0 80 80" aria-hidden="true">${shapes}</svg>`);
  }

  // Geser bidak dari petak asal kalau baru ada satu langkah maju.
  function animate(last) {
    const length = plies(), forward = length === seen + 1;
    seen = length;
    const ms = calm(settings) ? 0 : LAMA[settings.anim] ?? 250;
    if (!forward || !ms) return;
    const move = game._history.at(-1).move;
    // Papan Gelap: efek tidak boleh membocorkan langkah di petak tertutup.
    const nampak = kabut?.();
    const level = nampak && !(nampak.has(last.from) && nampak.has(last.to)) ? 0 : efek.tingkat(settings);
    const geser = dropped !== last.to;
    if (level === 2 && geser) efek.jejak(el, persen(last.from), persen(last.to));
    // Bidak yang baru diseret sudah ada di petak tujuan: jangan digeser ulang dari asal.
    const pairs = geser ? [[last.from, last.to]] : [];
    dropped = null;
    const file = x => 'abcdefgh'.indexOf(x[0]);
    if (game.get(last.to)?.type === 'k' && Math.abs(file(last.to) - file(last.from)) === 2) {
      pairs.push(file(last.to) === 6 ? ['h' + last.to[1], 'f' + last.to[1]] : ['a' + last.to[1], 'd' + last.to[1]]);
    }
    for (const [from, to] of pairs) {
      const piece = el.querySelector(`[data-sq="${to}"] svg`);
      const size = el.clientWidth / 8, [x1, y1] = center(from), [x2, y2] = center(to);
      const jalan = piece?.animate([{ transform: `translate(${(x1 - x2) / 10 * size}px, ${(y1 - y2) / 10 * size}px)`, zIndex: 3 }, { transform: 'none', zIndex: 3 }],
        { duration: ms, easing: settings.anim === 'arcade' ? 'cubic-bezier(.3,1.6,.5,1)' : 'ease-out' });
      if (level && jalan && to === last.to) jalan.addEventListener('finish', () => piece.isConnected && dampak(move, from, to, level));
    }
    // Bidak yang diseret sudah di tempat: efeknya langsung.
    if (level && !geser) dampak(move, last.from, last.to, level, false);
  }

  function askPromotion(color) {
    const d = document.getElementById('promo');
    d.querySelector('form').innerHTML = ['q', 'r', 'b', 'n']
      .map(t => `<button value="${t}" aria-label="${NAMA[t]}">${piece({ color, type: t })}</button>`).join('');
    d.returnValue = '';
    d.showModal();
    return new Promise(done => d.addEventListener('close', () => done(d.returnValue), { once: true }));
  }

  // Setelan "Konfirmasi langkah": cegah salah langkah karena salah pencet.
  function ask(san) {
    const bar = document.createElement('div');
    bar.className = 'confirm';
    bar.innerHTML = '<span></span><button type="button" class="yes">Jalankan</button><button type="button">Batal</button>';
    bar.firstChild.textContent = `Jalankan ${san}?`;
    el.after(bar);
    return new Promise(done => {
      asking = ok => { asking = null; bar.remove(); done(ok); };
      bar.children[1].onclick = () => asking?.(true);
      bar.children[2].onclick = () => asking?.(false);
      bar.children[1].focus({ preventScroll: true });
    });
  }

  async function tryMove(from, to, chosen, sure) {
    const options = game.moves({ square: from, verbose: true }).filter(m => m.to === to);
    if (!options.length || !canMove() || asking) return false;
    const promotion = options[0].promotion ? chosen || await askPromotion(game.turn()) : undefined;
    if (promotion === '') return false;
    if (settings.confirm && !sure && el.id === 'board') {
      const fen = game.fen();
      // Posisi bisa berubah selagi ditanya (waktu habis, lawan menyerah).
      if (!await ask(options[0].san) || game.fen() !== fen || !canMove()) { dropped = null; return false; }
    }
    selected = null; hint = null;
    onMove(from, to, promotion);
    return true;
  }

  // Komputer: langkah bisa diketik (e4, Nf3, e2e4), lalu Enter.
  function typeBox() {
    if (typing || el.id !== 'board' || document.body.dataset.form !== 'desktop') return;
    typing = document.createElement('form');
    typing.className = 'type-move';
    typing.innerHTML = '<input aria-label="Ketik langkah" placeholder="Ketik langkah: e4, Nf3, e2e4" autocomplete="off" spellcheck="false"><button>Jalan</button>';
    (el.nextElementSibling?.classList.contains('taken') ? el.nextElementSibling : el).after(typing);
    typing.onsubmit = async e => {
      e.preventDefault();
      const input = typing.firstChild, text = input.value.trim().replace(/0/g, 'O').replace(/[+#!?]/g, '');
      const all = game.moves({ verbose: true }), bare = m => m.san.replace(/[+#]/g, '');
      const found = all.find(m => bare(m) === text) || all.find(m => m.from + m.to + (m.promotion || '') === text.toLowerCase())
        || all.find(m => m.from + m.to === text.toLowerCase()) || (text && all.filter(m => bare(m).toLowerCase() === text.toLowerCase()).length === 1 ? all.find(m => bare(m).toLowerCase() === text.toLowerCase()) : null);
      const ok = found && await tryMove(found.from, found.to, found.promotion);
      if (ok) input.value = '';
      input.classList.toggle('wrong', !ok);
      input.focus();
    };
  }

  const mine = p => p && p.color === game.turn() && canMove();
  // Langkah antre saat menunggu lawan.
  const early = p => p && p.color === premoveColor() && p.color !== game.turn();

  async function choose(name) {
    if (selected && early(game.get(selected)) && selected !== name && !early(game.get(name))) {
      pre = premoveTargets(game, selected).includes(name) ? { from: selected, to: name } : null;
      selected = null; render(); return;
    }
    if (selected && await tryMove(selected, name)) return;
    pre = null;
    const p = game.get(name);
    selected = (mine(p) || early(p)) && selected !== name ? name : null;
    render();
  }

  let dragging = false;
  el.addEventListener('pointerdown', e => {
    const sq = e.target.closest('.sq');
    if (!sq || dragging) return; // jari kedua diabaikan
    if (e.button === 2) { from2 = sq.dataset.sq; return; }
    if (e.button) return;
    // Tanpa ini, teks halaman yang tersorot di komputer ikut terseret dan seretan bidak batal.
    e.preventDefault();
    getSelection()?.removeAllRanges();
    if (asking) asking(false);
    arrows = [];
    const from = sq.dataset.sq, p = game.get(from);
    if (!mine(p) && !early(p)) { choose(from); return; }
    const was = selected === from, size = sq.getBoundingClientRect().width;
    selected = from;
    render();
    if (!was) play('select', settings);
    let ghost, over;
    const light = sq2 => { over?.classList.remove('over'); over = sq2; over?.classList.add('over'); };
    const under = ev => { const s = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.sq'); return s && el.contains(s) ? s : null; };
    dragging = true;
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
        document.body.insertAdjacentHTML('beforeend', piece(p));
        ghost = document.body.lastElementChild;
        ghost.classList.add('ghost');
        ghost.style.width = ghost.style.height = `${size}px`;
        el.querySelector(`[data-sq="${from}"] svg`).style.opacity = 0.3;
      }
      // transform tidak memicu hitung ulang tata letak.
      ghost.style.transform = `translate3d(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px, 0) scale(${e.pointerType === 'mouse' ? 1.05 : 1.2})`;
      light(under(ev));
    };
    const stopDrag = () => {
      dragging = false;
      light(null);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      removeEventListener('keydown', cancel);
      removeEventListener('contextmenu', cancel, true);
    };
    // Esc atau klik kanan saat menyeret: batal.
    const cancel = ev => {
      if (ev.type === 'keydown' && ev.key !== 'Escape') return;
      ev.preventDefault();
      stopDrag();
      ghost?.remove();
      selected = null;
      render();
    };
    const end = async ev => {
      if (ev.pointerId !== e.pointerId) return;
      stopDrag();
      if (!ghost) { if (was) { selected = null; render(); } return; }
      ghost.remove();
      const to = ev.type === 'pointerup' && under(ev)?.dataset.sq;
      if (to && to !== from && early(p)) { pre = premoveTargets(game, from).includes(to) ? { from, to } : null; selected = null; render(); return; }
      dropped = to;
      if (!to || !await tryMove(from, to)) { dropped = null; render(); }
    };
    addEventListener('keydown', cancel);
    addEventListener('contextmenu', cancel, true);
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('dragstart', e => e.preventDefault());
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

  const api = {
    render,
    reset() { asking?.(false); selected = null; hint = null; pre = null; badge = null; arrows = []; render(); },
    badge(value) { badge = value; render(); },
    async runPremove() {
      const m = pre;
      pre = null;
      // Promosi lewat premove otomatis jadi menteri, supaya tidak berhenti bertanya.
      if (m && !await tryMove(m.from, m.to, 'q', true)) render();
    },
    flip(value = !flipped) { flipped = value; render(); },
    hint(move) { hint = move; render(); },
    select(name) { selected = name; render(); },
  };
  if (el.id === 'board') aktif = engine ? { el, game, board: api } : null;
  return api;
}
