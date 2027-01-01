// Stockfish 16 (GPL-3.0) di Web Worker. Bot dan analisis tanpa NNUE supaya ringan; level Dewa admin memakai NNUE (40 MB).
// Dua mesin terpisah: yang ber-NNUE baru dimuat kalau admin memakainya.
const mesin = nnue => ({ nnue, worker: null, listener: null, siap: false, queue: Promise.resolve() });
const biasa = mesin(false), dewa = mesin(true);

function start(m) {
  m.worker = new Worker('vendor/stockfish/stockfish-nnue-16-single.js');
  m.worker.onmessage = e => m.listener?.(String(e.data));
  m.worker.postMessage('uci');
  m.worker.postMessage(`setoption name Use NNUE value ${m.nnue}`);
  if (m.nnue) m.worker.postMessage('setoption name Hash value 64');
}

function search(fen, options, go, m = biasa) {
  const job = m.queue.then(() => new Promise((resolve, reject) => {
    if (!m.worker) start(m);
    let score = null, second = null;
    const lines = [];
    const buang = pesan => { clearTimeout(timer); m.worker?.terminate(); m.worker = null; m.siap = false; reject(new Error(pesan)); };
    // Pemakaian pertama level Dewa harus mengunduh jaringan 40 MB dulu.
    const timer = setTimeout(() => buang('Mesin catur tidak merespons'), m.nnue && !m.siap ? 240000 : 20000);
    m.worker.onerror = () => buang('Mesin catur gagal dimuat');
    m.listener = line => {
      const pv = line.match(/ pv ([a-h][1-8])([a-h][1-8])/);
      if (pv) lines[Number(line.match(/ multipv (\d)/)?.[1] || 1) - 1] = { from: pv[1], to: pv[2] };
      const s = line.match(/score (cp|mate) (-?\d+)/);
      if (s) {
        const value = { type: s[1], value: Number(s[2]) * (fen.split(' ')[1] === 'w' ? 1 : -1) };
        if (line.includes(' multipv 2 ')) second = value; else score = value;
      }
      if (line.startsWith('bestmove')) {
        clearTimeout(timer);
        m.siap = true;
        const u = line.split(' ')[1];
        resolve({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4], score, second, lines: lines.filter(Boolean) });
      }
    };
    for (const [name, value] of Object.entries({ MultiPV: 1, ...options })) m.worker.postMessage(`setoption name ${name} value ${value}`);
    m.worker.postMessage(`position fen ${fen}`);
    m.worker.postMessage(go);
  }));
  m.queue = job.catch(() => {});
  return job;
}

// elo 0 = kekuatan penuh. Angka Elo hanya perkiraan, belum diukur lawan pemain sungguhan.
export async function botMove(game, elo) {
  const legal = game.moves({ verbose: true });
  if (elo && elo < 1320 && Math.random() < (1320 - elo) / 3800) return legal[Math.floor(Math.random() * legal.length)];
  if (!elo) return search(game.fen(), { UCI_LimitStrength: false, 'Skill Level': 20 }, 'go movetime 1500');
  if (elo < 1320) return search(game.fen(), { UCI_LimitStrength: false, 'Skill Level': 4 }, `go depth ${3 + Math.floor(elo / 300)}`);
  return search(game.fen(), { 'Skill Level': 20, UCI_LimitStrength: true, UCI_Elo: Math.min(3190, elo + 450) }, 'go movetime 600');
}

// ms 0 = level Dewa (NNUE). Kalau jaringannya gagal diunduh, turun ke mesin biasa.
export function analyse(fen, ms, count = 2) {
  const options = { UCI_LimitStrength: false, 'Skill Level': 20, MultiPV: count };
  if (ms) return search(fen, options, `go movetime ${ms}`);
  return search(fen, options, 'go movetime 4000', dewa).catch(() => search(fen, options, 'go movetime 8000'));
}
