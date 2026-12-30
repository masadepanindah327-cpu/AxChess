// Teman: cari lewat username atau nama tampilan, minta, terima, dan tantang. Server yang memeriksa semuanya.
import { request, session, stored, google } from './auth.js';
import { call } from './online.js';
import { lencana } from './gelar.js';
import { hiasDaftar } from './profil.js';

const rpc = async (fn, args = {}) => request(`/rest/v1/rpc/${fn}`, { token: (await session())?.access_token, body: args });
export const punyaAkun = () => { const s = stored(); return !!s && !s.user.is_anonymous; };
export const daftarTeman = () => rpc('teman_daftar');

// Nama diisi sebagai teks, tidak pernah sebagai HTML.
function baris(p, tombol) {
  const li = document.createElement('li');
  li.innerHTML = '<span class="who-friend"><b></b><small></small></span><span class="acts"></span>';
  li.querySelector('b').textContent = p.display_name || p.username;
  li.querySelector('b').insertAdjacentHTML('beforebegin', lencana(p.title));
  li.querySelector('small').textContent = `@${p.username} | Elo ${p.elo}${p.aktif ? ' | aktif' : ''}`;
  li.classList.toggle('on', !!p.aktif);
  li.querySelector('.acts').append(...tombol.map(([label, action, kelas]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (kelas) b.className = kelas;
    b.disabled = !action;
    b.onclick = async () => { b.disabled = true; await action(); b.disabled = false; };
    return b;
  }));
  return li;
}

export function teman({ $ }) {
  let alive = true, timer;
  const stop = () => { alive = false; clearInterval(timer); };
  if (!punyaAkun()) {
    $('#view').innerHTML = '<h1>Teman</h1><p class="muted">Fitur teman butuh akun Google.</p><div class="row"><button type="button" id="masuk">Masuk dengan Google</button></div><p class="status" role="status"></p>';
    $('#masuk').onclick = () => google().catch(e => { $('.status').textContent = e.message; });
    return stop;
  }
  $('#view').innerHTML = `<h1>Teman</h1>
    <form id="cari" class="search-form"><input id="q" maxlength="30" placeholder="Username atau nama" aria-label="Cari pemain" autocomplete="off"><button>Cari</button></form>
    <p class="status loading" role="status">Memuat...</p>
    <ul id="hasil" class="friends"></ul>
    <label class="field">Jam untuk tantangan <select id="tc"><option value="3">3 menit</option><option value="5" selected>5 menit</option><option value="10">10 menit</option></select></label>
    <h2>Temanmu</h2><p class="muted" id="kosong" hidden>Belum ada teman. Cari username temanmu di atas.</p><ul id="daftar" class="friends"></ul>`;
  const say = text => { if (alive) { $('.status').classList.remove('loading'); $('.status').textContent = text; } };
  let signature, kata = '';
  const coba = async (fn, args, done) => {
    try { await rpc(fn, args); say(done); await muat(); if (kata) await cari(); }
    catch (e) { say(e.message); }
  };

  async function tantang(p) {
    try {
      const { game } = await call({ action: 'create', minutes: Number($('#tc').value) });
      await rpc('teman_tantang', { nama: p.username, game: game.id });
      location.hash = `#/online/${game.id}`;
    } catch (e) { say(e.message); }
  }

  async function muat() {
    const rows = await daftarTeman();
    if (!alive) return;
    if ($('.status').classList.contains('loading')) { $('.status').classList.remove('loading'); say(''); }
    const next = JSON.stringify(rows);
    if (next === signature) return; // tidak digambar ulang kalau sama, supaya tombol tidak meloncat
    signature = next;
    $('#kosong').hidden = rows.length > 0;
    const hiasi = () => hiasDaftar(rows.map((p, i) => ({ username: p.username, el: $('#daftar').children[i]?.querySelector('b') })).filter(x => x.el)).catch(() => {});
    queueMicrotask(hiasi);
    $('#daftar').replaceChildren(...rows.map(p => {
      const nama = { nama: p.username };
      if (p.hubungan === 'masuk') return baris(p, [['Terima', () => coba('teman_terima', nama, 'Sekarang kalian berteman.'), 'go'], ['Tolak', () => coba('teman_hapus', nama, 'Ditolak.')]]);
      if (p.hubungan === 'keluar') return baris(p, [['Batalkan', () => coba('teman_hapus', nama, 'Permintaan dibatalkan.')]]);
      const main = p.tantangan ? ['Terima tantangan', () => { location.hash = `#/online/${p.tantangan}`; }, 'go'] : ['Tantang', () => tantang(p)];
      return baris(p, [main, ['Hapus', async () => { if (confirm(`Hapus ${p.username} dari teman?`)) await coba('teman_hapus', nama, 'Teman dihapus.'); }]]);
    }));
  }

  async function cari() {
    const rows = await rpc('cari_pemain', { q: kata });
    if (!alive) return;
    if (!rows.length) say('Pemain tidak ditemukan. Akun tamu tidak muncul di pencarian.');
    $('#hasil').replaceChildren(...rows.map(p => baris(p, [
      p.hubungan === 'teman' ? ['Sudah teman'] : p.hubungan === 'keluar' ? ['Terkirim']
        : [p.hubungan === 'masuk' ? 'Terima' : 'Tambah', () => coba('teman_minta', { nama: p.username }, p.hubungan === 'masuk' ? 'Sekarang kalian berteman.' : 'Permintaan terkirim.'), 'go']])));
    hiasDaftar(rows.map((p, i) => ({ username: p.username, el: $('#hasil').children[i].querySelector('b') }))).catch(() => {});
  }

  $('#cari').onsubmit = async e => {
    e.preventDefault();
    kata = $('#q').value.trim().replace(/^@/, '');
    if (kata.length < 2) return say('Ketik minimal 2 huruf.');
    say('');
    try { await cari(); } catch (err) { say(err.message); }
  };
  muat().catch(e => say(e.message));
  timer = setInterval(() => { if (!document.hidden) muat().catch(() => {}); }, 6000);
  return stop;
}
