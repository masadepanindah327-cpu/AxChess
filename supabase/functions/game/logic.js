// Aturan mabar di server. Murni (tanpa jaringan) supaya bisa dites.
export const MENIT = [3, 5, 10];
export class Ditolak extends Error {}

// Jenis perangkat hanya hiasan (bisa dipalsukan klien), jadi cukup dibatasi daftarnya.
const DEVICES = ['android', 'android-tab', 'iphone', 'ipad', 'mac', 'windows', 'linux', 'lain'];
export const cleanDevice = d => DEVICES.includes(d) ? d : null;

// Kode ruang = 6 karakter awal id. Dicari sebagai rentang uuid, jadi tidak perlu kolom baru.
export const codeRange = code => {
  const c = String(code).trim().toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(c)) throw new Ditolak('Kode ruang tidak sah');
  return [`${c}00-0000-0000-0000-000000000000`, `${c}ff-ffff-ffff-ffff-ffffffffffff`];
};

// Ruang tunggu turnamen yang pemiliknya masih ada, dan belum dua kali melawan dia.
// mine = ruang tunggu sendiri: hanya boleh pindah ke ruang yang lebih lama, supaya dua orang tidak saling masuk.
export function pickRoom(rooms, uid, played, mine, now) {
  const older = r => !mine || r.created_at < mine.created_at || (r.created_at === mine.created_at && r.id < mine.id);
  return rooms.filter(r => r.white_id !== uid && now - new Date(r.last_move_at) < 15000 && (played[r.white_id] || 0) < 2 && older(r))
    .sort((a, b) => a.created_at < b.created_at ? -1 : 1)[0] || null;
}

export function createGame(uid, input) {
  if (!MENIT.includes(input.minutes)) throw new Ditolak('Pilihan jam tidak sah');
  const ms = input.minutes * 60000;
  return { white_id: uid, status: 'waiting', white_ms: ms, black_ms: ms, white_device: cleanDevice(input.device) };
}

export function joinGame(game, uid, now, device) {
  if (game.white_id === uid || game.black_id === uid) return null;
  if (game.status !== 'waiting') throw new Ditolak('Ruang sudah penuh');
  if (game.tournament_id) throw new Ditolak('Ruang turnamen hanya lewat menu Turnamen');
  return { black_id: uid, status: 'playing', last_move_at: now.toISOString(), black_device: cleanDevice(device) };
}

// Mengembalikan perubahan untuk baris games. Klien tidak pernah menentukan jam, hasil, atau FEN.
export function act(Chess, game, uid, input, now) {
  const me = game.white_id === uid ? 'w' : game.black_id === uid ? 'b' : null;
  if (!me) throw new Ditolak('Kamu bukan pemain di game ini');
  if (game.status === 'finished') throw new Ditolak('Game sudah selesai');
  const win = color => color === 'w' ? '1-0' : '0-1', enemy = me === 'w' ? 'b' : 'w';
  if (game.status === 'waiting') throw new Ditolak('Lawan belum masuk');
  if (input.action === 'resign') return { status: 'finished', result: win(enemy) };

  const chess = new Chess();
  if (game.pgn) chess.loadPgn(game.pgn);
  const turn = chess.turn(), column = turn === 'w' ? 'white_ms' : 'black_ms';
  const left = game[column] - (now - new Date(game.last_move_at));
  if (left <= 0) {
    // Waktu habis: remis kalau lawan tidak punya cukup bidak untuk mematkan.
    const rest = chess.board().flat().filter(p => p && p.color !== turn && p.type !== 'k');
    const lone = !rest.length || (rest.length === 1 && 'nb'.includes(rest[0].type));
    return { status: 'finished', [column]: 0, result: lone ? '1/2-1/2' : win(turn === 'w' ? 'b' : 'w') };
  }
  if (input.action === 'claim') throw new Ditolak('Waktu belum habis');
  if (input.action !== 'move') throw new Ditolak('Aksi tidak dikenal');
  if (turn !== me) throw new Ditolak('Bukan giliranmu');
  try {
    chess.move({ from: String(input.from), to: String(input.to), promotion: input.promotion ? String(input.promotion) : undefined });
  } catch { throw new Ditolak('Langkah tidak sah'); }
  const patch = { fen: chess.fen(), pgn: chess.pgn(), ply: chess.history().length, [column]: left, last_move_at: now.toISOString() };
  if (chess.isGameOver()) Object.assign(patch, { status: 'finished', result: chess.isCheckmate() ? win(me) : '1/2-1/2' });
  return patch;
}

// Perubahan Elo putih; hitam kebalikannya.
export function eloDelta(white, black, result) {
  const score = result === '1-0' ? 1 : result === '0-1' ? 0 : .5;
  return Math.round(32 * (score - 1 / (1 + 10 ** ((black - white) / 400))));
}

export function newElo(white, black, result) {
  const delta = eloDelta(white, black, result);
  return [Math.max(100, white + delta), Math.max(100, black - delta)];
}
