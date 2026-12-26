// Stockfish 16 (GPL-3.0) di Web Worker, tanpa berkas NNUE supaya ringan.
let worker, listener, queue = Promise.resolve();

function start() {
  worker = new Worker('vendor/stockfish/stockfish-nnue-16-single.js');
  worker.onmessage = e => listener?.(String(e.data));
  worker.postMessage('uci');
  worker.postMessage('setoption name Use NNUE value false');
}

function search(fen, options, go) {
  const job = queue.then(() => new Promise((resolve, reject) => {
    if (!worker) start();
    let score = null, second = null;
    const lines = [];
    const timer = setTimeout(() => { worker.terminate(); worker = null; reject(new Error('Mesin catur tidak merespons')); }, 20000);
    listener = line => {
      const pv = line.match(/ pv ([a-h][1-8])([a-h][1-8])/);
      if (pv) lines[Number(line.match(/ multipv (\d)/)?.[1] || 1) - 1] = { from: pv[1], to: pv[2] };
      const m = line.match(/score (cp|mate) (-?\d+)/);
      if (m) {
        const value = { type: m[1], value: Number(m[2]) * (fen.split(' ')[1] === 'w' ? 1 : -1) };
        if (line.includes(' multipv 2 ')) second = value; else score = value;
      }
      if (line.startsWith('bestmove')) {
        clearTimeout(timer);
        const u = line.split(' ')[1];
        resolve({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4], score, second, lines: lines.filter(Boolean) });
      }
    };
    for (const [name, value] of Object.entries({ MultiPV: 1, ...options })) worker.postMessage(`setoption name ${name} value ${value}`);
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(go);
  }));
  queue = job.catch(() => {});
  return job;
}

// elo 0 = kekuatan penuh. Angka Elo hanya perkiraan, belum diukur lawan pemain sungguhan.
export async function botMove(game, elo) {
  const legal = game.moves({ verbose: true });
  if (elo && elo < 1320 && Math.random() < (1320 - elo) / 2800) return legal[Math.floor(Math.random() * legal.length)];
  if (!elo) return search(game.fen(), { UCI_LimitStrength: false, 'Skill Level': 20 }, 'go movetime 2000');
  if (elo < 1320) return search(game.fen(), { UCI_LimitStrength: false, 'Skill Level': 2 }, `go depth ${2 + Math.floor(elo / 300)}`);
  return search(game.fen(), { 'Skill Level': 20, UCI_LimitStrength: true, UCI_Elo: Math.min(3190, elo + 300) }, 'go movetime 1000');
}

export const analyse = (fen, ms, count = 2) => search(fen, { UCI_LimitStrength: false, 'Skill Level': 20, MultiPV: count }, `go movetime ${ms}`);
