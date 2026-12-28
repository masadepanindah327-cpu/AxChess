// Riwayat game: lawan bot disimpan di perangkat, mabar diambil dari server. Diputar ulang lewat layar Analisis.
import { Chess } from './vendor/chess.js';
import { request, session, stored, profiles } from './auth.js';
import { salin } from './extra.js';

const BATAS = 100;
const lokal = () => { try { const x = JSON.parse(localStorage.getItem('ax-arsip')); return Array.isArray(x) ? x : []; } catch { return []; } };

export function simpanGame(game, lawan, hasil) {
  if (!game.history().length || game.getHeaders().FEN) return;
  try { localStorage.setItem('ax-arsip', JSON.stringify([{ pgn: game.pgn(), lawan, hasil, at: Date.now() }, ...lokal()].slice(0, BATAS))); } catch { /* penuh */ }
}

// Tautan bagikan: hanya daftar langkah, dikodekan supaya aman di alamat.
export const tautan = pgn => {
  const game = new Chess();
  game.loadPgn(pgn);
  const kode = btoa(game.history().join(' ')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}#/putar/${kode}`;
};
export function bacaTautan(kode) {
  const game = new Chess();
  const langkah = atob(String(kode).slice(0, 6000).replace(/-/g, '+').replace(/_/g, '/')).split(' ').slice(0, 600);
  for (const san of langkah) game.move(san); // melempar error kalau tidak sah
  return game.pgn();
}

async function mabar() {
  if (!stored()) return [];
  const s = await session();
  if (!s) return [];
  const uid = s.user.id;
  const rows = await request(`/rest/v1/games?status=eq.finished&ply=gt.0&or=(white_id.eq.${uid},black_id.eq.${uid})&select=white_id,black_id,pgn,result,created_at&order=created_at.desc&limit=50`, { token: s.access_token });
  const ids = [...new Set(rows.map(r => r.white_id === uid ? r.black_id : r.white_id).filter(Boolean))];
  const nama = new Map(ids.length ? (await profiles(ids)).map(p => [p.id, p.username]) : []);
  return rows.map(r => {
    const putih = r.white_id === uid;
    return { pgn: r.pgn, lawan: nama.get(putih ? r.black_id : r.white_id) || 'Lawan', at: Date.parse(r.created_at), online: true,
      hasil: r.result === '1/2-1/2' ? 'remis' : (r.result === '1-0') === putih ? 'menang' : 'kalah' };
  });
}

export function riwayat({ $, save }) {
  let alive = true;
  $('#view').innerHTML = '<h1>Riwayat game</h1><p class="status loading" role="status">Memuat...</p><div id="arsip"></div>';
  const tampil = (rows, catatan) => {
    if (!alive) return;
    $('.status').classList.remove('loading');
    $('.status').textContent = catatan || (rows.length ? '' : 'Belum ada game. Mainkan satu dulu, nanti muncul di sini.');
    $('#arsip').replaceChildren(...rows.sort((a, b) => b.at - a.at).map(r => {
      const el = document.createElement('div');
      el.className = `mission arsip ${['menang', 'kalah', 'remis'].includes(r.hasil) ? r.hasil : ''}`;
      el.innerHTML = '<b></b><small></small><div class="row"><button type="button" class="putar">Putar ulang</button><button type="button" class="bagi">Salin tautan</button></div>';
      el.querySelector('b').textContent = `${r.online ? 'Mabar' : 'Bot'} lawan ${r.lawan}`;
      el.querySelector('small').textContent = `${r.hasil || 'selesai'} | ${new Date(r.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
      el.querySelector('.putar').onclick = () => { save('ax-last', r.pgn); location.hash = '#/analisis'; };
      el.querySelector('.bagi').onclick = e => salin(tautan(r.pgn), e.target);
      return el;
    }));
  };
  tampil(lokal());
  mabar().then(rows => { if (rows.length) tampil([...lokal(), ...rows]); })
    .catch(() => { if (alive) tampil(lokal(), 'Riwayat mabar belum bisa dimuat. Cek internet.'); });
  return () => { alive = false; };
}
