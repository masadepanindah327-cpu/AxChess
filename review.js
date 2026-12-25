// Penilaian langkah untuk analisis. Ambang angkanya buatan sendiri (perkiraan).
import { Chess } from './vendor/chess.js';

const NILAI = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const LENCANA = {
  brilliant: ['!!', 'Brilian'], great: ['!', 'Hebat'], book: ['📖', 'Buku'], best: ['★', 'Terbaik'],
  excellent: ['✓', 'Sangat bagus'], good: ['+', 'Bagus'], inaccuracy: ['?!', 'Kurang teliti'],
  mistake: ['?', 'Salah'], miss: ['✕', 'Peluang hilang'], blunder: ['??', 'Blunder'],
};

// Skor mesin (sudut pandang putih) jadi angka centipawn.
export const points = s => s.type === 'mate' ? Math.sign(s.value) * (10000 - Math.abs(s.value)) : s.value;

// Material bersih yang bisa direbut pihak yang jalan lewat rangkaian makan di satu petak.
function exchange(game, square) {
  const takes = game.moves({ verbose: true }).filter(m => m.to === square && m.captured)
    .sort((a, b) => NILAI[a.piece] - NILAI[b.piece]);
  if (!takes.length) return 0;
  game.move(takes[0]);
  const gain = Math.max(0, NILAI[takes[0].captured] - exchange(game, square));
  game.undo();
  return gain;
}

export function isSacrifice(move) {
  const after = new Chess(move.after);
  const flipped = move.before.split(' ');
  flipped[1] = flipped[1] === 'w' ? 'b' : 'w';
  flipped[3] = '-';
  const before = new Chess(flipped.join(' '), { skipValidation: true });
  return after.board().flat().some(p => {
    if (!p || p.color !== move.color || p.type === 'p' || p.type === 'k') return false;
    const lost = exchange(after, p.square) - (move.captured ? NILAI[move.captured] : 0);
    // Hitung hanya korban baru: bidak yang dijalankan, atau yang tadinya aman.
    return lost >= 2 && (p.square === move.to || exchange(before, p.square) === 0);
  });
}

// before/after: hasil mesin sebelum dan sesudah langkah. prev: angka sebelum langkah lawan.
export function classify({ move, last, before, after, prev, book }) {
  const sign = move.color === 'w' ? 1 : -1;
  const top = points(before.score) * sign, now = after * sign;
  const best = before.from === move.from && before.to === move.to;
  // Di atas +-1000 posisi sudah diputuskan, selisihnya tidak penting.
  const cap = v => Math.max(-1000, Math.min(1000, v));
  const loss = best ? 0 : Math.max(0, cap(top) - cap(now));
  const forced = new Chess(move.before).moves().length === 1;
  if (loss < 30 && !forced && now >= -50 && top < 700 && isSacrifice(move)) return 'brilliant';
  if (book) return 'book';
  const recapture = last?.captured && last.to === move.to;
  if (best && !forced && !recapture && before.second && top - points(before.second) * sign >= 150 && now >= -50) return 'great';
  if (best) return 'best';
  if (loss < 20) return 'excellent';
  if (loss < 50) return 'good';
  // Lawan baru saja blunder, tapi kesempatannya tidak diambil.
  if (prev !== undefined && cap(top) - cap(prev * sign) >= 200 && loss >= 150 && now > -150) return 'miss';
  if (loss < 100) return 'inaccuracy';
  if (loss < 250) return 'mistake';
  return 'blunder';
}

// Rumus akurasi ala Lichess: dari turunnya peluang menang.
export function accuracy(beforeCp, afterCp) {
  const win = cp => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp))));
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, win(beforeCp) - win(afterCp))) - 3.1669));
}
