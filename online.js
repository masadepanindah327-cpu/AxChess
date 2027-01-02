// Mabar online. Server (Edge Function "game") yang memutuskan semua langkah, jam, dan Elo.
import { Chess } from './vendor/chess.js';
import { createBoard } from './board.js';
import { moveSound, play, confetti } from './fx.js';
import { request, session, stored, profiles } from './auth.js';
import { loginChoice } from './account.js';
import { device, symbol, PERANGKAT } from './device.js';
import { salin } from './extra.js';
import { lencana } from './gelar.js';
import { avatar, namaBergaya } from './gaya.js';
import { benderaAman, gambarBendera } from './bendera.js';
import { listen } from './realtime.js';

// Urutan jangan diubah: lawan hanya mengirim nomornya.
export const EMOTE = [['halo', 'Halo'], ['bagus', 'Bagus'], ['wah', 'Wah'], ['aduh', 'Aduh'], ['gg', 'GG'], ['api', 'Keren'], ['hmm', 'Hmm'], ['hore', 'Hore']];
// Emoji 3D: Fluent Emoji (MIT).
const muka = n => `<img src="assets/emoji/${n}.webp" alt="" width="28" height="28">`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const call = async body => request('/functions/v1/game', { token: (await session())?.access_token, body: { ...body, device: device() } });

export function online(tools, id) {
  if (stored()) return room(tools, id);
  let stop = () => {}, alive = true;
  tools.$('#view').innerHTML = '<h1>Mabar online</h1><div id="login"></div>';
  loginChoice(tools.$('#login'), () => { if (alive) stop = room(tools, id); });
  return () => { alive = false; stop(); };
}

function room({ $, settings, mission }, id) {
  let alive = true, poll, clock, names;
  let wakeOff = () => {};
  let live;
  const stop = () => { alive = false; clearTimeout(poll); clearInterval(clock); wakeOff(); live?.close(); };
  if (!id) {
    $('#view').innerHTML = `<h1>Mabar online</h1><p class="muted">Buat ruang lalu kasih kodenya ke teman, atau masukkan kode dari teman. Akun diatur di layar Profil.</p>
      <form id="by-code" class="code-form"><input id="code" maxlength="6" placeholder="KODE RUANG" aria-label="Kode ruang" autocomplete="off" autocapitalize="characters" spellcheck="false"><button>Gabung</button></form>
      <h2>Buat ruang baru</h2>
      <label class="field">Jam <select id="tc"><option value="3">3 menit</option><option value="5" selected>5 menit</option><option value="10">10 menit</option></select></label>
      <div class="row"><button id="create">Buat ruang</button></div><p class="status" role="status"></p>`;
    $('#by-code').onsubmit = async e => {
      e.preventDefault();
      const code = $('#code').value.trim().toLowerCase();
      if (!/^[0-9a-f]{6}$/.test(code)) { $('.status').textContent = 'Kode ruang 6 karakter: angka 0-9 dan huruf A-F.'; return; }
      $('.status').textContent = 'Mencari ruang...';
      try {
        const { game } = await call({ action: 'join', code });
        if (alive) location.hash = `#/online/${game.id}`;
      } catch (err) { if (alive) $('.status').textContent = err.message; }
    };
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
  let row, me, uid, skew = 0, sending = false, shown = false, started = false, fails = 0, lastClaim = 0;
  $('#view').innerHTML = `<div class="clocks"><span id="opp"></span><span id="own"></span></div><p class="status loading" role="status">Menyambung...</p>
    <p class="room-code" id="room-code" hidden><small>Kode ruang</small><b></b></p><div id="board"></div>
    <div class="row"><button id="copy">Salin tautan</button><button id="pgn">Salin PGN</button><button id="resign" disabled>Menyerah</button><button type="button" id="lapor" hidden>Lapor</button></div>
    <div class="row emotes" id="emotes" role="group" aria-label="Kirim reaksi" hidden>${EMOTE.map(([n, t], i) => `<button type="button" data-emote="${i}">${muka(n)}<span>${t}</span></button>`).join('')}</div>
    <p class="emote-pop" id="emote-pop" role="status" hidden></p>
    <div class="row" id="again-row" hidden><button type="button" id="rematch">Tanding ulang</button><button type="button" id="accept" hidden>Terima tanding ulang</button></div><ol class="moves"></ol>`;
  const board = createBoard($('#board'), { game: chess, settings, engine: false, taken: true, premoveColor: () => settings.premove && row?.status === 'playing' ? me : null, canMove: () => row?.status === 'playing' && !sending && chess.turn() === me, async onMove(from, to, promotion) {
    moveSound(chess, chess.move({ from, to, promotion }), settings);
    board.render();
    $('.status').textContent = 'Giliran lawan';
    await send({ action: 'move', from, to, promotion });
  } });

  function apply(game, now) {
    if (!alive) return;
    if (row && (game.ply < row.ply || (row.status === 'finished' && game.status !== 'finished'))) return; // jawaban lama
    if (now) skew = new Date(now) - Date.now();
    const changed = game.pgn !== chess.pgn() && !(game.ply === 0);
    if (!row && game.status === 'finished') shown = true; // ruang lama dibuka lagi
    row = game;
    $('.status').classList.remove('loading');
    $('#room-code').hidden = game.status !== 'waiting' || !!game.tournament_id;
    $('#room-code b').textContent = id.slice(0, 6).toUpperCase();
    me = game.white_id === uid ? 'w' : 'b';
    if (row === game && game.status === 'playing' && !started) { started = true; if (!game.ply) play('start', settings); }
    if (changed) {
      const before = chess.history().length;
      chess.loadPgn(game.pgn);
      const history = chess.history({ verbose: true });
      if (history.length > before && history.at(-1).color !== me) moveSound(chess, history.at(-1), settings);
    } else if (!game.pgn) chess.reset();
    board.flip(me === 'b');
    $('.moves').innerHTML = chess.history().map(m => `<li>${m}</li>`).join('');
    $('#resign').disabled = game.status !== 'playing';
    // Lapor hanya untuk akun Google (server juga menolak tamu).
    $('#lapor').hidden = !(game.white_id && game.black_id) || !stored() || !!stored().user.is_anonymous || ![game.white_id, game.black_id].includes(stored().user.id);
    $('#emotes').hidden = game.status === 'waiting';
    $('#again-row').hidden = game.status !== 'finished' || !!game.tournament_id;
    const won = game.result === (me === 'w' ? '1-0' : '0-1');
    $('.status').textContent = game.status === 'waiting' ? 'Menunggu lawan. Kasih kode ini ke teman, atau kirim tautannya.'
      : game.status === 'finished' ? (game.result === '1/2-1/2' ? 'Remis.' : won ? 'Kamu menang!' : 'Kamu kalah.')
      : chess.turn() === me ? 'Giliran kamu' : 'Giliran lawan';
    if (game.status === 'finished' && !shown) {
      shown = true;
      mission('game');
      play(game.result === '1/2-1/2' ? 'draw' : won ? 'win' : 'lose', settings);
      if (won) confetti(settings);
    }
    times();
    if (!names && game.white_id && game.black_id) loadNames(game);
    // Langkah antre dijalankan begitu langkah lawan masuk.
    if (changed && !sending && game.status === 'playing' && chess.turn() === me) board.runPremove();
    else if (game.status === 'finished') board.reset();
  }

  let popTimer, lastEmote = 0;
  function pop(text, gambar) {
    $('#emote-pop').textContent = text;
    if (gambar) $('#emote-pop').insertAdjacentHTML('afterbegin', muka(gambar));
    $('#emote-pop').hidden = false;
    clearTimeout(popTimer);
    popTimer = setTimeout(() => { if (alive) $('#emote-pop').hidden = true; }, 3000);
  }
  // Pesan dari lawan tidak dipercaya: hanya nomor reaksi dan id ruang yang bentuknya benar.
  function kabar(data) {
    if (!row) return;
    if (data.emote !== undefined) {
      const e = Number.isInteger(data.emote) && EMOTE[data.emote];
      if (settings.emote && e && Date.now() - lastEmote > 1200) { lastEmote = Date.now(); pop(`Lawan: ${e[1]}`, e[0]); }
    } else if (data.rematch !== undefined) {
      if (row.status !== 'finished' || !UUID.test(data.rematch)) return;
      $('#accept').hidden = false;
      $('#accept').onclick = () => {
        // Server menolak kalau pembuat ruang bukan lawan barusan.
        try { sessionStorage.setItem('ax-tuan', JSON.stringify({ id: data.rematch, host: me === 'w' ? row.black_id : row.white_id })); } catch { /* diblokir */ }
        location.hash = `#/online/${data.rematch}`;
      };
    } else if (row.status !== 'finished') refresh();
  }

  async function loadNames(game) {
    names = {};
    try {
      for (const p of await profiles([game.white_id, game.black_id])) names[p.id === game.white_id ? 'w' : 'b'] = { title: p.title, text: `${p.username} (${p.elo})`, gaya: p.gaya };
      if (alive) times();
    } catch { names = null; }
  }

  function times() {
    if (!row) return;
    const fmt = c => {
      let ms = c === 'w' ? row.white_ms : row.black_ms;
      if (row.status === 'playing' && chess.turn() === c) ms -= Date.now() + skew - new Date(row.last_move_at);
      const s = Math.max(0, Math.ceil(ms / 1000));
      if (s === 0 && row.status === 'playing' && !sending && Date.now() - lastClaim > 4000) claim();
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    const enemy = me === 'w' ? 'b' : 'w';
    // Simbol perangkat di depan nama. symbol() hanya mengenal daftar tetap, nama diisi sebagai teks.
    const bar = (el, c, fallback) => {
      const d = c === 'w' ? row.white_device : row.black_device, text = `${names?.[c]?.text || fallback} ${fmt(c)}`, title = names?.[c]?.title;
      const key = `${d}|${title}|${text}`;
      if (el.dataset.key === key) return;
      el.dataset.key = key;
      el.innerHTML = (PERANGKAT[d] ? symbol(d) : '') + lencana(title);
      const g = names?.[c]?.gaya;
      if (g) el.append(avatar(g, 26));
      el.append(namaBergaya(text, g));
      const negara = benderaAman(g?.bendera);
      if (negara) el.append(gambarBendera(negara));
    };
    bar($('#own'), me, 'Kamu');
    bar($('#opp'), enemy, 'Lawan');
  }

  // Jam di HP bisa lebih cepat dari server: ditolak itu wajar, jangan ulang terus-menerus.
  async function claim() {
    lastClaim = Date.now();
    try { const { game, now } = await call({ id, action: 'claim' }); apply(game, now); }
    catch { /* dicoba lagi nanti */ }
  }

  async function send(body) {
    sending = true;
    try {
      const { game, now } = await call({ id, ...body });
      apply(game, now);
      live?.ping();
    } catch (e) {
      // Server menolak: kembali ke keadaan server.
      if (alive) { $('.status').textContent = e.message; if (row) { chess.reset(); if (row.pgn) chess.loadPgn(row.pgn); board.reset(); setTimeout(() => { if (alive) apply(row); }, 3000); } }
    } finally { sending = false; schedule(); }
  }

  // Jeda cek menyesuaikan keadaan, supaya server kuat menampung banyak pemain.
  function schedule() {
    clearTimeout(poll);
    if (!alive || !row || row.status === 'finished') return;
    const wait = fails ? Math.min(30000, 2000 * 2 ** fails) : document.hidden ? 10000
      : row.status === 'waiting' ? 2500 : chess.turn() === me ? 4000 : 1000;
    poll = setTimeout(refresh, wait * (.85 + Math.random() * .3)); // diacak supaya tidak serempak
  }
  async function refresh() {
    clearTimeout(poll);
    try {
      // Hanya minta baris kalau memang sudah berubah.
      const changed = `&or=(ply.gt.${row.ply},status.neq.${row.status})`;
      const rows = await request(`/rest/v1/games?id=eq.${encodeURIComponent(id)}&select=id,white_id,black_id,pgn,ply,status,result,white_ms,black_ms,last_move_at,white_device,black_device,minutes,tournament_id${changed}`, { token: (await session())?.access_token });
      if (rows[0] && !sending) apply(rows[0]);
      else if (fails > 3 && alive) apply(row);
      fails = 0;
    } catch { if (alive && ++fails > 3) $('.status').textContent = 'Koneksi terputus, mencoba lagi...'; }
    schedule();
  }
  const wake = () => { if (!document.hidden && row && row.status !== 'finished') refresh(); };
  document.addEventListener('visibilitychange', wake);
  wakeOff = () => document.removeEventListener('visibilitychange', wake);

  async function join(tries = 0) {
    try {
      uid = (await session())?.user.id;
      if (!uid) throw new Error('Sesi habis. Buka Profil lalu masuk lagi.');
      let tuan;
      try { tuan = JSON.parse(sessionStorage.getItem('ax-tuan')); } catch { /* tidak ada */ }
      const { game, now } = await call({ action: 'join', id, ...(tuan?.id === id && { host: tuan.host }) });
      if (!alive) return;
      apply(game, now);
      clock = setInterval(times, 500);
      schedule();
      // Kabar langsung dari lawan. Isinya cuma "cek sekarang", data tetap diambil dari server.
      live = listen(`game:${id}`, kabar);
      live.ping();
    } catch (e) {
      if (!alive) return;
      $('.status').classList.remove('loading');
      $('.status').textContent = e.message;
      // Gangguan sementara (jaringan atau server sibuk): coba lagi sendiri.
      if (tries < 5 && (e.status === undefined ? uid : e.status >= 500 || e.status === 429)) poll = setTimeout(join, 2000 * 2 ** tries, tries + 1);
    }
  }
  join();
  document.querySelectorAll('[data-emote]').forEach(b => { b.onclick = () => {
    const i = Number(b.dataset.emote);
    live?.ping({ emote: i });
    pop(`Kamu: ${EMOTE[i]}`);
    document.querySelectorAll('[data-emote]').forEach(x => { x.disabled = true; });
    setTimeout(() => document.querySelectorAll('[data-emote]').forEach(x => { x.disabled = false; }), 2000);
  }; });
  $('#rematch').onclick = async () => {
    $('#rematch').disabled = true;
    try {
      const { game } = await call({ action: 'create', minutes: [3, 5, 10].includes(row.minutes) ? row.minutes : 5 });
      if (!alive) return;
      live?.ping({ rematch: game.id });
      location.hash = `#/online/${game.id}`;
    } catch (e) { if (alive) { $('.status').textContent = e.message; $('#rematch').disabled = false; } }
  };
  $('#pgn').onclick = e => salin(chess.pgn(), e.target);
  $('#resign').onclick = () => { if (confirm('Yakin menyerah?')) send({ action: 'resign' }); };
  $('#lapor').onclick = async () => {
    const alasan = prompt('Kenapa lawan ini dilaporkan? (3 sampai 300 huruf)')?.trim();
    if (!alasan) return;
    if (alasan.length < 3) { $('.status').textContent = 'Alasan terlalu pendek.'; return; }
    const saya = stored().user.id, lawan = row.white_id === saya ? row.black_id : row.white_id;
    try {
      await request('/rest/v1/reports', { token: (await session())?.access_token, body: { reported_id: lawan, reason: alasan.slice(0, 300) } });
      $('.status').textContent = 'Laporan terkirim ke admin.';
      $('#lapor').disabled = true;
    } catch (e) { $('.status').textContent = e.status === 409 ? 'Pemain ini sudah kamu laporkan.' : e.message; }
  };
  $('#copy').onclick = async e => {
    try {
      if (navigator.share) { await navigator.share({ title: 'AxChess', text: 'Ayo lawan gw di AxChess', url: location.href }); return; } await navigator.clipboard.writeText(location.href); e.target.textContent = 'Tersalin'; }
    catch { $('.status').textContent = location.href; }
  };
  return stop;
}
