// Turnamen buatan admin. Server yang memasangkan lawan dan menghitung poin.
import { request, session, stored } from './auth.js';
import { loginChoice } from './account.js';
import { call } from './online.js';
import { play } from './fx.js';
import { lencana } from './gelar.js';
import { createBoard } from './board.js';
import { Chess } from './vendor/chess.js';

const rpc = async (fn, args) => request(`/rest/v1/rpc/${fn}`, { token: (await session())?.access_token, body: args });
export const list = async () => request('/rest/v1/tournaments?select=*&order=starts_at.desc&limit=20', { token: (await session())?.access_token });
export const tahap = (t, now = Date.now()) => now < new Date(t.starts_at) ? 'akan' : now < new Date(t.ends_at) ? 'jalan' : 'selesai';
const waktu = t => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sisa = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return `${h ? `${h} jam ` : ''}${Math.floor(s / 60) % 60} mnt ${h ? '' : `${s % 60} dtk`}`; };
const LABEL = { akan: 'Segera', jalan: 'Berlangsung', selesai: 'Selesai' };

export function turnamen({ $, settings }, id) {
  let alive = true, timer, seek, refresh;
  const stop = () => { alive = false; clearInterval(timer); clearTimeout(seek); clearInterval(refresh); };
  $('#view').innerHTML = `<h1>Turnamen</h1><p class="status loading" role="status">Memuat...</p><div id="tlist"></div>`;
  const gagal = e => { if (alive) $('.status').classList.remove('loading'), $('.status').textContent = e.message || 'Gagal memuat turnamen.'; };

  async function overview() {
    const rows = await list();
    if (!alive) return;
    $('.status').classList.remove('loading');
    $('.status').textContent = rows.length ? '' : 'Belum ada turnamen. Tunggu pengumuman dari admin.';
    $('#tlist').replaceChildren(...rows.map(t => {
      const a = document.createElement('a');
      a.className = `card trophy ${tahap(t)}`;
      a.href = `#/turnamen/${t.id}`;
      a.innerHTML = '<span><b></b><small></small><small class="prize"></small></span>';
      a.querySelector('b').textContent = t.name;
      a.querySelector('small').textContent = `${LABEL[tahap(t)]} | ${t.minutes} menit | ${waktu(t.starts_at)}`;
      a.querySelector('.prize').textContent = `Hadiah: ${t.prize}`;
      return a;
    }));
  }

  async function detail() {
    const t = (await list()).find(x => x.id === id);
    if (!alive) return;
    if (!t) { $('.status').textContent = 'Turnamen tidak ditemukan.'; return; }
    $('#view').innerHTML = `<h1 id="tname"></h1><p class="prize-box"><small>Hadiah dari admin</small><b id="prize"></b></p>
      <p class="muted" id="when"></p><p class="status" role="status"></p>
      <div class="row"><button id="ikut">Ikut turnamen</button><button id="cari" hidden>Cari lawan</button></div>
      <div id="login"></div><h2>Klasemen</h2><table class="standings"><thead><tr><th>#</th><th>Pemain</th><th>Poin</th><th>Menang</th><th>Main</th></tr></thead><tbody></tbody></table>
      <h2>Tonton</h2><p class="muted" id="tv-kosong">Belum ada game untuk ditonton.</p><div id="tv-list"></div><div id="tv" hidden><p id="tv-nama"></p><div id="tv-board"></div></div>
      <p class="muted">Gratis. Menang 1 poin, remis 0,5. Maksimal 2 game dengan lawan yang sama. Harus login Google. Hadiah diserahkan admin.</p>`;
    $('#tname').textContent = t.name;
    $('#prize').textContent = t.prize;
    let joined = false, searching = false;
    const clock = () => {
      const phase = tahap(t);
      $('#when').textContent = phase === 'akan' ? `Mulai ${waktu(t.starts_at)}, ${sisa(new Date(t.starts_at) - Date.now())} lagi`
        : phase === 'jalan' ? `Sisa ${sisa(new Date(t.ends_at) - Date.now())} | ${t.minutes} menit per pemain` : `Selesai ${waktu(t.ends_at)}`;
      $('#ikut').hidden = joined || phase === 'selesai';
      $('#cari').hidden = !joined || phase !== 'jalan';
      if (searching && phase !== 'jalan') cancel('Turnamen sudah selesai.');
    };
    const standings = async () => {
      const rows = await rpc('turnamen_klasemen', { tid: t.id });
      if (!alive) return;
      $('.standings tbody').replaceChildren(...rows.map((r, i) => {
        const tr = document.createElement('tr');
        tr.append(...[i + 1, r.username, Number(r.poin), r.menang, r.main].map(v => Object.assign(document.createElement('td'), { textContent: v })));
        tr.children[1].insertAdjacentHTML('afterbegin', lencana(r.title));
        return tr;
      }));
    };
    // Menonton: papan baca saja, disegarkan tiap 4 detik.
    const chess = new Chess();
    let watch = null, board = null, sibuk = false;
    const tonton = async () => {
      if (sibuk) return;
      sibuk = true;
      try {
        const rows = await rpc('turnamen_tonton', { tid: t.id });
        if (!alive) return;
        $('#tv-kosong').hidden = rows.length > 0;
        $('#tv-list').replaceChildren(...rows.map(g => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'bot';
          b.textContent = `${g.putih} lawan ${g.hitam}`;
          b.append(Object.assign(document.createElement('small'), { textContent: g.status === 'playing' ? 'Langsung' : g.result }));
          b.setAttribute('aria-pressed', g.id === watch);
          b.onclick = () => { watch = g.id; tonton(); };
          return b;
        }));
        const game = rows.find(g => g.id === watch);
        $('#tv').hidden = !game;
        if (!game) return;
        $('#tv-nama').textContent = `Hitam: ${game.hitam} | Putih: ${game.putih}${game.status === 'finished' ? ` | ${game.result}` : ''}`;
        if (game.pgn !== chess.pgn()) chess.loadPgn(game.pgn);
        board ||= createBoard($('#tv-board'), { game: chess, settings, engine: false, canMove: () => false, onMove() {} });
        board.render();
      } finally { sibuk = false; }
    };
    let detik = 0;
    function cancel(text) {
      searching = false;
      clearTimeout(seek);
      $('#cari').textContent = 'Cari lawan';
      $('.status').textContent = text || '';
    }
    async function look() {
      try {
        const { game } = await call({ action: 'turnamen', id: t.id });
        if (!alive || !searching) return;
        if (game?.status === 'playing') { play('start', settings); location.hash = `#/online/${game.id}`; return; }
        $('.status').textContent = 'Mencari lawan... biarkan layar ini terbuka.';
        seek = setTimeout(look, 4000 + Math.random() * 1000);
      } catch (e) { if (alive) cancel(e.message); }
    }
    $('#cari').onclick = () => {
      if (searching) return cancel();
      searching = true;
      $('#cari').textContent = 'Batal mencari';
      look();
    };
    $('#ikut').onclick = async () => {
      const s = stored();
      if (!s || s.user.is_anonymous) {
        $('.status').textContent = 'Turnamen butuh akun Google.';
        loginChoice($('#login'), () => {});
        return;
      }
      try { await rpc('turnamen_ikut', { tid: t.id }); joined = true; $('.status').textContent = 'Kamu sudah terdaftar.'; clock(); standings(); }
      catch (e) { $('.status').textContent = e.message; }
    };
    const s = stored();
    if (s && !s.user.is_anonymous) {
      const mine = await request(`/rest/v1/tournament_players?tournament_id=eq.${encodeURIComponent(t.id)}&select=user_id`, { token: (await session())?.access_token }).catch(() => []);
      if (!alive) return;
      joined = mine.length > 0;
    }
    clock();
    timer = setInterval(clock, 1000);
    refresh = setInterval(() => {
      if (document.hidden) return;
      tonton().catch(() => {});
      if (++detik % 5 === 0) standings().catch(() => {});
    }, 4000);
    tonton().catch(() => {});
    await standings();
  }
  (id ? detail() : overview()).catch(gagal);
  return stop;
}
