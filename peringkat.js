// Papan peringkat dan grafik Elo sendiri.
import { request, session, stored } from './auth.js';
import { lencana } from './gelar.js';
import { hiasDaftar } from './profil.js';

export function grafik(nilai) {
  if (nilai.length < 2) return '<p class="muted">Grafik muncul setelah Elo kamu berubah lewat mabar.</p>';
  const min = Math.min(...nilai) - 20, max = Math.max(...nilai) + 20;
  const titik = nilai.map((v, i) => `${(i / (nilai.length - 1) * 300).toFixed(1)},${(100 - (v - min) / (max - min) * 100).toFixed(1)}`).join(' ');
  return `<svg class="grafik" viewBox="-4 -4 308 108" role="img" aria-label="Elo dari ${nilai[0]} ke ${nilai.at(-1)}"><polyline points="${titik}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
    <p class="muted">Terendah ${Math.min(...nilai)} | tertinggi ${Math.max(...nilai)} | sekarang ${nilai.at(-1)}</p>`;
}

export function peringkat({ $ }) {
  let alive = true;
  $('#view').innerHTML = `<h1>Papan peringkat</h1><div id="elo"></div><p class="status loading" role="status">Memuat...</p>
    <table class="standings" hidden><thead><tr><th>#</th><th>Pemain</th><th>Elo</th><th>Game</th></tr></thead><tbody></tbody></table>
    <p class="muted">Hanya akun Google yang sudah pernah menyelesaikan mabar.</p>`;
  (async () => {
    const s = stored() ? await session() : null;
    const rows = await request('/rest/v1/rpc/peringkat', { token: s?.access_token, body: {} });
    if (!alive) return;
    $('.status').classList.remove('loading');
    $('.status').textContent = rows.length ? '' : 'Belum ada yang masuk peringkat. Jadilah yang pertama lewat mabar.';
    $('.standings').hidden = !rows.length;
    $('.standings tbody').replaceChildren(...rows.map((r, i) => {
      const tr = document.createElement('tr');
      tr.append(...[i + 1, r.display_name || r.username, r.elo, r.main].map(v => Object.assign(document.createElement('td'), { textContent: v })));
      tr.children[1].insertAdjacentHTML('afterbegin', lencana(r.title));
      return tr;
    }));
    hiasDaftar([...$('.standings tbody').children].map((tr, i) => {
      const el = document.createElement('span');
      el.textContent = tr.children[1].lastChild.textContent;
      tr.children[1].lastChild.replaceWith(el);
      return { username: rows[i].username, el };
    })).catch(() => { /* tanpa hiasan */ });
    if (!s) return;
    const riwayat = await request(`/rest/v1/elo_history?user_id=eq.${s.user.id}&select=elo&order=id.desc&limit=60`, { token: s.access_token });
    if (alive && riwayat.length) $('#elo').innerHTML = `<h2>Elo kamu</h2>${grafik(riwayat.map(r => Number(r.elo)).reverse())}`;
  })().catch(() => { if (alive) { $('.status').classList.remove('loading'); $('.status').textContent = 'Peringkat gagal dimuat. Cek internet lalu buka lagi.'; } });
  return () => { alive = false; };
}
