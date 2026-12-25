// Data dari lichess-org/chess-openings (CC0).
let data;
export function openings() {
  data ||= fetch('assets/openings.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(rows => ({ rows, names: new Map(rows.map(r => [r[2], r[1]])) }))
    .catch(e => { data = null; throw e; });
  return data;
}

// Nama pembukaan terpanjang yang cocok dengan awal permainan.
export function openingName(names, moves) {
  for (let i = Math.min(moves.length, 40); i > 0; i--) {
    const name = names.get(moves.slice(0, i).join(' '));
    if (name) return name;
  }
  return '';
}

const BAGUS = /^(Italian Game|Ruy Lopez|Sicilian Defense|French Defense|Caro-Kann|Queen's Gambit|King's Indian Defense|Nimzo-Indian|London System|English Opening|Scotch Game|Vienna Game|Slav Defense|Semi-Slav|Catalan|Grünfeld|Scandinavian|Queen's Indian|Four Knights)/;

// Langkah buku untuk bot: makin tinggi Elo, makin panjang hafalannya.
export function bookMove(rows, moves, elo) {
  const depth = elo ? Math.floor((elo - 1000) / 100) : 20;
  if (moves.length >= depth) return null;
  const prefix = moves.length ? moves.join(' ') + ' ' : '';
  const next = rows.filter(r => BAGUS.test(r[1]) && r[2].startsWith(prefix)).map(r => r[2].slice(prefix.length).split(' ')[0]);
  return next[Math.floor(Math.random() * next.length)] || null;
}
