// Mode seru: aturan tambahan di atas catur biasa. Tidak masuk statistik Elo.
import { Chess } from './vendor/chess.js';
import { createBoard, piece } from './board.js';
import { botMove } from './engine.js';
import { moveSound, play } from './fx.js';

export const MODE = {
  skak3: ['Tiga Skak', 'q', 'Skak raja lawan tiga kali, langsung menang.'],
  bukit: ['Raja Bukit', 'k', 'Bawa rajamu ke d4, e4, d5, atau e5 untuk menang.'],
  kabut: ['Papan Gelap', 'b', 'Kamu cuma melihat petak yang bisa dicapai bidakmu. Bot melihat semuanya.'],
  acak: ['Pasukan Acak', 'n', 'Barisan belakang diacak, nilainya tetap seimbang.'],
};
const TENGAH = ['d4', 'e4', 'd5', 'e5'];
const TINGKAT = [[400, 'Santai'], [1000, 'Sedang'], [1800, 'Sulit'], [-1, 'Berdua (satu HP)']];

// Tujuh bidak selain raja, total nilai 31 seperti catur biasa, dicerminkan untuk Hitam.
export function pasukanAcak() {
  const nilai = { q: 9, r: 5, b: 3, n: 3 };
  let isi;
  do isi = Array.from({ length: 7 }, () => 'qrbn'[Math.random() * 4 | 0]);
  while (isi.reduce((a, p) => a + nilai[p], 0) !== 31);
  isi.splice(4, 0, 'k');
  const baris = isi.join('');
  return `${baris}/pppppppp/8/8/8/8/PPPPPPPP/${baris.toUpperCase()} w - - 0 1`;
}

export const rajaDiBukit = (game, warna) => TENGAH.some(s => { const p = game.get(s); return p?.type === 'k' && p.color === warna; });

// Apakah langkah ini langsung memenangkan aturan tambahan?
export function langkahMenang(mode, game, move, skak) {
  if (mode === 'bukit') return move.piece === 'k' && TENGAH.includes(move.to);
  if (mode === 'skak3') return skak[game.turn()] >= 2 && /[+#]$/.test(move.san);
  return false;
}

// Petak yang terlihat: bidak sendiri dan semua tujuan langkahnya.
export function terlihat(game, warna) {
  const bagian = game.fen().split(' ');
  bagian[1] = warna; bagian[3] = '-';
  const tiruan = new Chess();
  tiruan.load(bagian.join(' '), { skipValidation: true });
  const petak = new Set(tiruan.moves({ verbose: true }).map(m => m.to));
  tiruan.board().flat().forEach(p => { if (p?.color === warna) petak.add(p.square); });
  return petak;
}

export async function pilihBot(mode, game, elo, skak) {
  const semua = game.moves({ verbose: true });
  const menang = semua.find(m => langkahMenang(mode, game, m, skak));
  if (menang) return menang;
  const m = await botMove(game, elo);
  // Jangan memberi lawan kesempatan menang di langkah berikutnya kalau masih ada pilihan lain.
  const bahaya = x => {
    game.move({ from: x.from, to: x.to, promotion: x.promotion });
    const hasil = game.moves({ verbose: true }).some(y => langkahMenang(mode, game, y, skak));
    game.undo();
    return hasil;
  };
  if (mode !== 'skak3' && mode !== 'bukit') return m;
  if (!bahaya(m)) return m;
  const aman = semua.filter(x => !bahaya(x));
  return aman.length ? aman[Math.random() * aman.length | 0] : m;
}

export function daftarMode({ $, load, save }) {
  const elo = Number(load('ax-mode-elo', 400));
  $('#view').innerHTML = `<h1>Mode seru</h1><p class="muted">Aturan baru biar tidak bosan.</p>
    <label class="field">Lawan <select id="lawan">${TINGKAT.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    ${Object.entries(MODE).map(([id, [judul, bidak, teks]]) => `<a class="card mode-kartu mode-${id}" href="#/mode/${id}"><i class="ico">${piece({ color: 'w', type: bidak })}</i><span><b>${judul}</b><small>${teks}</small></span></a>`).join('')}`;
  $('#lawan').value = TINGKAT.some(([v]) => v === elo) ? elo : 400;
  $('#lawan').onchange = e => save('ax-mode-elo', Number(e.target.value));
}

export function mainMode({ $, settings, load, mission, announce, ulang }, id) {
  const [judul, , teks] = MODE[id];
  let elo = Number(load('ax-mode-elo', 400));
  if (id === 'kabut' && elo < 0) elo = 400; // satu HP tidak bisa saling sembunyi
  const duaPemain = elo < 0, game = new Chess(id === 'acak' ? pasukanAcak() : undefined);
  const skak = { w: 0, b: 0 };
  let alive = true, berpikir = false, selesai = '';
  $('#view').innerHTML = `<h1>${judul}</h1><p class="muted">${teks}</p><p class="status" role="status"></p><div id="board"></div>
    <div class="row"><button type="button" id="baru">Ulang</button><button type="button" id="serah">Menyerah</button></div>`;
  const board = createBoard($('#board'), {
    game, settings: { ...settings }, engine: false,
    canMove: () => !selesai && !berpikir && (duaPemain || game.turn() === 'w'),
    kabut: id === 'kabut' ? () => (selesai ? null : terlihat(game, 'w')) : undefined,
    onMove: (from, to, promotion) => { jalan({ from, to, promotion }); balas(); },
  });
  const nama = c => (c === 'w' ? 'Putih' : 'Hitam');
  function tampil() {
    board.render();
    const skor = id === 'skak3' ? ` · Skak: Putih ${skak.w}/3, Hitam ${skak.b}/3` : '';
    $('.status').textContent = (selesai || (berpikir ? 'Bot berpikir...' : `Giliran ${nama(game.turn())}${game.inCheck() ? ', skak!' : ''}`)) + skor;
    $('#serah').disabled = !!selesai;
  }
  function tamat(text, pemenang) {
    selesai = text;
    const won = duaPemain || !pemenang ? null : pemenang === 'w';
    mission('game'); if (won) mission('win');
    tampil();
    announce(text, won, ulang);
  }
  function jalan(x) {
    const move = game.move({ from: x.from, to: x.to, promotion: x.promotion });
    moveSound(game, move, settings);
    if (game.inCheck()) skak[move.color]++;
    if (id === 'skak3' && skak[move.color] >= 3) return tamat(`Tiga skak! ${nama(move.color)} menang.`, move.color);
    if (id === 'bukit' && rajaDiBukit(game, move.color)) return tamat(`Raja sampai di bukit. ${nama(move.color)} menang.`, move.color);
    if (game.isCheckmate()) return tamat(`Skakmat. ${nama(move.color)} menang.`, move.color);
    if (game.isDraw()) return tamat('Remis.', null);
    tampil();
  }
  async function balas() {
    if (duaPemain || selesai || game.turn() !== 'b') return;
    berpikir = true; tampil();
    try {
      const m = await pilihBot(id, game, elo, skak);
      if (!alive || selesai) return;
      berpikir = false;
      jalan(m);
    } catch {
      berpikir = false;
      if (alive) { tampil(); $('.status').textContent = 'Mesin catur gagal. Tekan Ulang.'; }
    }
  }
  $('#baru').onclick = ulang;
  $('#serah').onclick = () => { if (confirm('Yakin menyerah?')) tamat(`${nama(duaPemain ? game.turn() : 'w')} menyerah.`, duaPemain ? null : 'b'); };
  play('start', settings);
  tampil();
  return () => { alive = false; };
}
