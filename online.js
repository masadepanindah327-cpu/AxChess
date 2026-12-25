// Mabar online. Server (Edge Function "game") yang memutuskan semua langkah, jam, dan Elo.
import { Chess } from './vendor/chess.js';
import { createBoard } from './board.js';
import { moveSound, play, confetti } from './fx.js';

const URL_ = 'https://nbtbrpxwspxpcbvohndu.supabase.co';
const KEY = 'sb_publishable_upRKX5srW_vkuZVi-le_Nw__6bNas7m'; // kunci publik, aman ada di web

async function request(path, { token, body, method = body ? 'POST' : 'GET' } = {}) {
  const res = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_code === 'anonymous_provider_disabled' ? 'Login tamu belum dinyalakan di Supabase.'
    : data.error_code === 'captcha_failed' ? 'CAPTCHA masih nyala di Supabase. Matikan dulu.'
    : data.error || data.msg || data.message || `Server menolak (${res.status})`);
  return data;
}

// Login tamu, disimpan supaya tetap jadi pemain yang sama.
async function session() {
  let s;
  try { s = JSON.parse(localStorage.getItem('ax-session')); } catch { /* belum ada */ }
  if (s && s.expires_at * 1000 > Date.now() + 60000) return s;
  if (s?.refresh_token) {
    try { s = await request('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh_token } }); }
    catch { s = null; }
  }
  s ||= await request('/auth/v1/signup', { body: { data: {} } });
  try { localStorage.setItem('ax-session', JSON.stringify(s)); } catch { /* diblokir */ }
  return s;
}

const call = async body => request('/functions/v1/game', { token: (await session()).access_token, body });

export function online({ $, settings, mission }, id) {
  let alive = true, poll, clock;
  const stop = () => { alive = false; clearTimeout(poll); clearInterval(clock); };
  if (!id) {
    $('#view').innerHTML = `<h1>Mabar online</h1><p class="muted">Buat ruang, lalu kirim tautannya ke teman. Kamu masuk sebagai tamu.</p>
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
  const board = createBoard($('#board'), { game: chess, settings, canMove: () => row?.status === 'playing' && !sending && chess.turn() === me, async onMove(from, to, promotion) {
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
    $('#own').textContent = `Kamu ${fmt(me)}`;
    $('#opp').textContent = `Lawan ${fmt(me === 'w' ? 'b' : 'w')}`;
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
      const rows = await request(`/rest/v1/games?id=eq.${encodeURIComponent(id)}&select=*`, { token: (await session()).access_token });
      if (rows[0] && !sending) apply(rows[0]);
      fails = 0;
    } catch { if (alive && ++fails > 3) $('.status').textContent = 'Koneksi terputus, mencoba lagi...'; }
    if (alive && row?.status !== 'finished') poll = setTimeout(refresh, 1500);
  }

  (async () => {
    try {
      uid = (await session()).user.id;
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
