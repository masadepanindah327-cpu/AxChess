// Mabar online. Server (Edge Function "game") yang memutuskan semua langkah, jam, dan Elo.
import { Chess } from './vendor/chess.js';
import { createBoard } from './board.js';
import { moveSound, play, confetti } from './fx.js';
import { request, session, stored, profiles } from './auth.js';
import { loginChoice } from './account.js';

const call = async body => request('/functions/v1/game', { token: (await session())?.access_token, body });

export function online(tools, id) {
  if (stored()) return room(tools, id);
  let stop = () => {}, alive = true;
  tools.$('#view').innerHTML = '<h1>Mabar online</h1><div id="login"></div>';
  loginChoice(tools.$('#login'), () => { if (alive) stop = room(tools, id); });
  return () => { alive = false; stop(); };
}

function room({ $, settings, mission }, id) {
  let alive = true, poll, clock, names;
  const stop = () => { alive = false; clearTimeout(poll); clearInterval(clock); };
  if (!id) {
    $('#view').innerHTML = `<h1>Mabar online</h1><p class="muted">Buat ruang, lalu kirim tautannya ke teman. Akun diatur di layar Profil.</p>
      <label class="field">Jam <select id="tc"><option value="3">3 menit</option><option value="5" selected>5 menit</option><option value="10">10 menit</option></select></label>
      <div class="row"><button id="create">Buat ruang</button></div><p class="status" role="status"></p>`;
    $('#create').onclick = async () => {
      $('#create').disabled = true;
      $('.status').textContent = 'Membuat ruang...';
      try {
        const { game } = await call({ action: 'create', minutes: Number($('#tc').value) });
        if (alive) location.hash = `#/online/${game.id}`;
      } catch (e) { if (alive) { $('.status').textContent = e.message; $('#create').disabled = false; } }
    };
    return stop;
  }

  const chess = new Chess();
  let row, me, uid, skew = 0, sending = false, shown = false, fails = 0;
  $('#view').innerHTML = `<div class="clocks"><span id="opp"></span><span id="own"></span></div><p class="status" role="status">Menyambung...</p><div id="board"></div>
    <div class="row"><button id="copy">Salin tautan</button><button id="resign" disabled>Menyerah</button></div><ol class="moves"></ol>`;
  const board = createBoard($('#board'), { game: chess, settings, engine: false, canMove: () => row?.status === 'playing' && !sending && chess.turn() === me, async onMove(from, to, promotion) {
    moveSound(chess, chess.move({ from, to, promotion }), settings);
    board.render();
    await send({ action: 'move', from, to, promotion });
  } });

  function apply(game, now) {
    if (!alive) return;
    if (row && game.ply < row.ply) return; // jawaban lama
    if (now) skew = new Date(now) - Date.now();
    const changed = game.pgn !== chess.pgn() && !(game.ply === 0);
    if (!row && game.status === 'finished') shown = true; // ruang lama dibuka lagi
    row = game;
    me = game.white_id === uid ? 'w' : 'b';
    if (changed) {
      const before = chess.history().length;
      chess.loadPgn(game.pgn);
      const history = chess.history({ verbose: true });
      if (history.length > before && history.at(-1).color !== me) moveSound(chess, history.at(-1), settings);
    } else if (!game.pgn) chess.reset();
    board.flip(me === 'b');
    $('.moves').innerHTML = chess.history().map(m => `<li>${m}</li>`).join('');
    $('#resign').disabled = game.status !== 'playing';
    const won = game.result === (me === 'w' ? '1-0' : '0-1');
    $('.status').textContent = game.status === 'waiting' ? 'Menunggu lawan. Salin tautan dan kirim ke teman.'
      : game.status === 'finished' ? (game.result === '1/2-1/2' ? 'Remis.' : won ? 'Kamu menang!' : 'Kamu kalah.')
      : chess.turn() === me ? 'Giliran kamu' : 'Giliran lawan';
    if (game.status === 'finished' && !shown) {
      shown = true;
      mission('game');
      play(won ? 'win' : 'lose', settings);
      if (won) confetti(settings);
    }
    times();
    if (!names && game.white_id && game.black_id) loadNames(game);
  }

  async function loadNames(game) {
    names = {};
    try {
      for (const p of await profiles([game.white_id, game.black_id])) names[p.id === game.white_id ? 'w' : 'b'] = `${p.title ? `${p.title} ` : ''}${p.username} (${p.elo})`;
      if (alive) times();
    } catch { names = null; }
  }

  function times() {
    if (!row) return;
    const fmt = c => {
      let ms = c === 'w' ? row.white_ms : row.black_ms;
      if (row.status === 'playing' && chess.turn() === c) ms -= Date.now() + skew - new Date(row.last_move_at);
      const s = Math.max(0, Math.ceil(ms / 1000));
      if (s === 0 && row.status === 'playing' && !sending) send({ action: 'claim' });
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    const enemy = me === 'w' ? 'b' : 'w';
    $('#own').textContent = `${names?.[me] || 'Kamu'} ${fmt(me)}`;
    $('#opp').textContent = `${names?.[enemy] || 'Lawan'} ${fmt(enemy)}`;
  }

  async function send(body) {
    sending = true;
    try {
      const { game, now } = await call({ id, ...body });
      apply(game, now);
    } catch (e) {
      // Server menolak: kembali ke keadaan server.
      if (alive) { $('.status').textContent = e.message; if (row) { chess.reset(); if (row.pgn) chess.loadPgn(row.pgn); board.reset(); } }
    } finally { sending = false; }
  }

  async function refresh() {
    try {
      const rows = await request(`/rest/v1/games?id=eq.${encodeURIComponent(id)}&select=*`, { token: (await session())?.access_token });
      if (rows[0] && !sending) apply(rows[0]);
      fails = 0;
    } catch { if (alive && ++fails > 3) $('.status').textContent = 'Koneksi terputus, mencoba lagi...'; }
    if (alive && row?.status !== 'finished') poll = setTimeout(refresh, 1500);
  }

  (async () => {
    try {
      uid = (await session())?.user.id;
      if (!uid) throw new Error('Sesi habis. Buka Profil lalu masuk lagi.');
      const { game, now } = await call({ action: 'join', id });
      if (!alive) return;
      apply(game, now);
      clock = setInterval(times, 500);
      refresh();
    } catch (e) { if (alive) $('.status').textContent = e.message; }
  })();
  $('#resign').onclick = () => send({ action: 'resign' });
  $('#copy').onclick = async e => {
    try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Tersalin'; }
    catch { $('.status').textContent = location.href; }
  };
  return stop;
}
