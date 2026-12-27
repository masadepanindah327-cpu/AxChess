// Editor papan, Chess960, dan penjelasan kesalahan.
import { Chess } from './vendor/chess.js';
import { createBoard, piece, NAMA } from './board.js';
import { moveSound, play } from './fx.js';
import { analyse } from './engine.js';

// Posisi awal Chess960. Tanpa rokade: chess.js hanya mengenal rokade biasa.
export function chess960() {
  const row = Array(8).fill(''), free = () => row.map((p, i) => p ? -1 : i).filter(i => i >= 0);
  const put = (p, list) => { row[list[Math.floor(Math.random() * list.length)]] = p; };
  put('b', [0, 2, 4, 6]); put('b', [1, 3, 5, 7]); put('q', free()); put('n', free()); put('n', free());
  const [a, b, c] = free();
  row[a] = 'r'; row[b] = 'k'; row[c] = 'r';
  const back = row.join('');
  return `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w - - 0 1`;
}

// Kalimat singkat kenapa sebuah langkah buruk. reply = balasan terbaik lawan menurut mesin.
export function explain(move, best, reply) {
  let saran = `${best.from}-${best.to}`;
  try { saran = new Chess(move.before).move({ from: best.from, to: best.to, promotion: best.promotion }).san; } catch { /* pakai koordinat */ }
  const mine = best.score && (move.color === 'w' ? 1 : -1) * best.score.value;
  if (best.score?.type === 'mate' && mine > 0) return `Kamu melewatkan mat. Yang benar ${saran}.`;
  const after = new Chess(move.after);
  let r;
  try { if (reply) r = after.move({ from: reply.from, to: reply.to, promotion: reply.promotion }); } catch { /* tanpa balasan */ }
  if (r && after.isCheckmate()) return `Langkah ini membiarkan skakmat ${r.san}. Lebih baik ${saran}.`;
  if (r?.captured) return `${NAMA[r.captured]} di ${r.to} bisa dimakan lewat ${r.san}. Lebih baik ${saran}.`;
  if (r) return `Lawan bisa menjawab ${r.san}. Lebih baik ${saran}.`;
  return `Ada langkah lebih baik: ${saran}.`;
}

export function editor({ $, settings }) {
  let alive = true, chosen = 'wq';
  const game = new Chess();
  const tools = c => ['k', 'q', 'r', 'b', 'n', 'p'].map(t => `<button class="pick" data-p="${c}${t}" aria-pressed="${c + t === 'wq'}" aria-label="${NAMA[t]} ${c === 'w' ? 'putih' : 'hitam'}">${piece({ color: c, type: t })}</button>`).join('');
  $('#view').innerHTML = `<h1>Editor papan</h1><p class="muted">Pilih bidak, lalu ketuk petak. Ketuk bidak yang sama untuk menghapus.</p>
    <div class="palette">${tools('w')}${tools('b')}</div><div id="board"></div>
    <label class="field">Giliran <select id="side"><option value="w">Putih</option><option value="b">Hitam</option></select></label>
    <div class="row"><button id="start">Posisi awal</button><button id="clear">Kosongkan</button><button id="eval">Nilai posisi</button><button id="bot">Lawan bot</button></div>
    <p class="status" role="status"></p>
    <details><summary>Foto papan sebagai contekan</summary><p class="muted">Foto hanya ditampilkan untuk kamu tiru, tidak dibaca otomatis.</p><input type="file" id="photo" accept="image/*" aria-label="Foto papan"><img id="ref" alt="Foto papan" hidden></details>`;
  const board = createBoard($('#board'), { game, settings, canMove: () => false, onMove() {} });
  // pointerup untuk sentuh/mouse (board.js menggambar ulang saat pointerdown), click detail 0 untuk keyboard.
  const tap = e => {
    const sq = e.target.closest('.sq');
    if (!sq || (e.type === 'click' ? e.detail !== 0 : e.button !== 0)) return;
    const name = sq.dataset.sq, old = game.get(name), [color, type] = chosen;
    game.remove(name);
    $('.status').textContent = '';
    if (!(old && old.color === color && old.type === type) && !game.put({ color, type }, name)) {
      if (old) game.put(old, name);
      $('.status').textContent = 'Raja cuma boleh satu per warna.';
    }
    board.hint(null);
  };
  $('#board').addEventListener('pointerup', tap);
  $('#board').addEventListener('click', tap);
  const position = () => {
    const side = $('#side').value, value = `${game.fen().split(' ')[0]} ${side} - - 0 1`;
    try {
      const test = new Chess(value);
      // Pihak yang tidak jalan tidak boleh sedang diskak.
      const other = new Chess(value.replace(` ${side} `, side === 'w' ? ' b ' : ' w '), { skipValidation: true });
      if (other.inCheck() || [...test.board()[0], ...test.board()[7]].some(p => p?.type === 'p')) throw new Error('tidak sah');
      if (test.isGameOver()) { $('.status').textContent = 'Posisi ini sudah selesai (mat atau remis).'; return null; }
      return value;
    } catch { $('.status').textContent = 'Posisi tidak sah: butuh dua raja, tanpa pion di baris ujung, lawan tidak sedang skak.'; return null; }
  };
  document.querySelectorAll('.palette .pick').forEach(b => b.onclick = () => {
    chosen = b.dataset.p;
    document.querySelectorAll('.palette .pick').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('#start').onclick = () => { game.reset(); board.reset(); };
  $('#clear').onclick = () => { game.clear(); board.reset(); };
  $('#eval').onclick = async () => {
    const value = position();
    if (!value) return;
    $('.status').textContent = 'Menghitung...';
    try {
      const r = await analyse(value, 700);
      if (!alive) return;
      const s = r.score;
      $('.status').textContent = `${s.type === 'mate' ? `${s.value > 0 ? 'Putih' : 'Hitam'} mat dalam ${Math.abs(s.value)}` : `Nilai ${(s.value / 100).toFixed(1)}`}. Saran: ${r.from}-${r.to}`;
      board.hint(r);
    } catch { if (alive) $('.status').textContent = 'Mesin catur gagal.'; }
  };
  $('#bot').onclick = () => {
    const value = position();
    if (!value) return;
    sessionStorage.removeItem('ax-start');
    sessionStorage.setItem('ax-fen', value);
    sessionStorage.setItem('ax-bot', JSON.stringify({ name: 'Axac', elo: 0, color: $('#side').value }));
    location.hash = '#/lawan';
  };
  $('#photo').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { $('#ref').src = reader.result; $('#ref').hidden = false; };
    reader.readAsDataURL(file);
  };
  board.render();
  return () => { alive = false; };
}

// Salin PGN ke papan klip, tombolnya memberi tahu hasilnya.
export async function salin(text, button) {
  const label = button.dataset.label ||= button.textContent;
  try {
    if (!text) throw new Error('kosong');
    await navigator.clipboard.writeText(text);
    button.textContent = 'Tersalin';
  } catch { button.textContent = text ? 'Gagal menyalin' : 'Belum ada langkah'; }
  setTimeout(() => { button.textContent = label; }, 1500);
}
