// Profil sendiri (kartu, edit, paket VIP) dan profil pemain lain.
import { request, session, stored, profiles } from './auth.js';
import { account } from './account.js';
import { lencana } from './gelar.js';
import { dompet, beli } from './koin.js';
import { setPieces } from './themes.js';
import { PAKET, AVATAR, gayaSaya, simpanGayaLokal, adaGaya, setVip, punyaPaket, kodeDari, kodeLokal, avatar, namaBergaya, lapisanEfek, srcAvatar } from './gaya.js';
import { play, confetti } from './fx.js';
import { summary } from './missions.js';

const rpc = async (fn, args) => request(`/rest/v1/rpc/${fn}`, { token: stored() ? (await session())?.access_token : undefined, body: args });
const akunGoogle = () => { const s = stored(); return !!s && !s.user.is_anonymous; };
export const profilPublik = async cari => (await rpc('profil_publik', { cari }))?.[0] || null;

function kartu({ nama, username, title, kode, elo, main, menang, gaya, vip, dibuat }) {
  const el = document.createElement('article');
  el.className = 'kartu-profil';
  const isi = document.createElement('div');
  isi.className = 'isi';
  const judul = document.createElement('h2');
  judul.append(namaBergaya(nama, gaya));
  if (title) judul.insertAdjacentHTML('afterbegin', lencana(title));
  const sub = Object.assign(document.createElement('p'), { className: 'muted', textContent: [username && `@${username}`, kode, vip && 'VIP'].filter(Boolean).join(' · ') });
  const bio = Object.assign(document.createElement('p'), { className: 'bio', textContent: gaya.bio || 'Belum ada bio.' });
  const angka = document.createElement('dl');
  angka.className = 'stats';
  for (const [t, v] of [['Elo', elo], ['Mabar', main], ['Menang', menang], ['Sejak', dibuat && new Date(dibuat).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })]]) {
    if (v === undefined || v === null || v === '') continue;
    const kotak = document.createElement('div');
    kotak.append(Object.assign(document.createElement('dt'), { textContent: t }), Object.assign(document.createElement('dd'), { textContent: v }));
    angka.append(kotak);
  }
  isi.append(avatar(gaya, 84), judul, sub, bio, angka);
  el.append(isi, lapisanEfek(gaya));
  return el;
}

export function profil(tools) {
  const { $, profile, settings, save, applySettings, load } = tools;
  let alive = true, saya = { nama: profile.name, kode: kodeLokal() }, gaya = gayaSaya();
  $('#view').innerHTML = `<h1>Profil</h1><div id="kartu"></div>
    <div class="row"><button type="button" id="salin">Salin ID</button></div>
    <details id="edit"><summary>Edit profil</summary>
      <label class="field">Nama di HP ini <input id="name" maxlength="20" autocomplete="nickname"></label>
      <label class="field">Bio <input id="bio" maxlength="80" placeholder="Maksimal 80 huruf"></label>
      <p id="t-ava">Avatar</p><div id="pilih-ava" class="pilih-ava" role="group" aria-labelledby="t-ava"></div>
      <label class="field">Bingkai <select data-hias="bingkai"></select></label>
      <label class="field">Efek nama <select data-hias="nama"></select></label>
      <label class="field">Efek profil <select data-hias="efek"></select></label>
      <div class="row"><button type="button" id="simpan-gaya" class="go">Simpan profil</button></div></details>
    <p class="status" role="status"></p>
    <h2>Paket VIP</h2><p class="muted">Satu paket berisi bingkai, efek nama, dan efek profil. Berlian dan Drip The Rich juga membawa set bidak dan papannya sendiri. Dibeli pakai koin, bukan uang. Koinmu: <b id="koin-saya"></b></p><div id="paket" class="paket"></div>
    <h2>Cek profil pemain</h2>
    <form id="cek" class="search-form"><input id="cek-q" maxlength="20" placeholder="Username atau AX-123ABC" aria-label="Username atau ID pemain" autocomplete="off"><button>Lihat</button></form>
    <h2>Di perangkat ini</h2>
    <dl class="stats"><div><dt>Menang</dt><dd>${profile.menang}</dd></div><div><dt>Kalah</dt><dd>${profile.kalah}</dd></div><div><dt>Remis</dt><dd>${profile.remis}</dd></div><div><dt>Rating puzzle</dt><dd>${Math.round(Number(load('ax-rating', 600))) || 600}</dd></div></dl>
    <h2>Pencapaian <small id="n-capai"></small></h2><p id="capai" class="capai"></p><div class="row tautan"><a href="#/misi">Misi dan hadiah</a></div>
    <section id="account"></section>`;
  const say = t => { if (alive) $('.status').textContent = t; };
  const lihat = () => $('#kartu').replaceChildren(kartu({ ...saya, gaya }));

  const isiPilihan = () => {
    $('#pilih-ava').replaceChildren(...AVATAR.map(a => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', gaya.avatar === a);
      b.setAttribute('aria-label', a ? `Avatar ${a.replace('-', ' ')}` : 'Avatar maskot');
      b.append(Object.assign(document.createElement('img'), { src: srcAvatar(a), alt: '', width: 40, height: 40, loading: 'lazy' }));
      b.onclick = () => { gaya = { ...gaya, avatar: a }; lihat(); isiPilihan(); };
      return b;
    }));
    document.querySelectorAll('[data-hias]').forEach(sel => {
      const kunci = sel.dataset.hias;
      sel.replaceChildren(new Option('Tanpa', ''), ...PAKET.map(p => {
        const o = new Option(punyaPaket(p.id) ? p.nama : `${p.nama} (terkunci)`, p.id);
        o.disabled = !punyaPaket(p.id);
        return o;
      }));
      sel.value = gaya[kunci];
      sel.onchange = () => { gaya = { ...gaya, [kunci]: sel.value }; lihat(); };
    });
  };

  const simpan = async () => {
    gaya = { ...gaya, bio: $('#bio').value.trim().slice(0, 80) };
    simpanGayaLokal(gaya);
    lihat();
    if (!akunGoogle()) return say('Disimpan di HP ini. Masuk dengan Google supaya pemain lain bisa melihatnya.');
    say('Menyimpan...');
    try { await rpc('simpan_gaya', { data: gaya }); say('Profil disimpan.'); }
    catch (e) { say(`Disimpan di HP ini, tapi gagal ke server: ${e.message}`); }
  };

  const toko = () => {
    const d = dompet();
    $('#koin-saya').textContent = d.koin;
    $('#paket').replaceChildren(...PAKET.map(p => {
      const el = document.createElement('div'), punya = punyaPaket(p.id), contoh = { avatar: `${p.set}-wK`, bingkai: p.id, nama: p.id, efek: p.id };
      el.className = 'vip';
      const teks = document.createElement('div'), b = Object.assign(document.createElement('button'), { type: 'button' });
      teks.append(namaBergaya(p.nama, contoh), Object.assign(document.createElement('small'), { textContent: `${punya ? 'Sudah punya' : `${p.harga} koin`}${p.papan ? ', termasuk bidak dan papan' : ''}` }));
      b.textContent = punya ? 'Pakai' : 'Beli';
      b.disabled = !punya && d.koin < p.harga;
      b.onclick = () => {
        if (!punya) {
          if (!confirm(`Beli ${p.nama} seharga ${p.harga} koin?`) || !beli(`vip-${p.id}`)) return;
          play('win', settings);
          confetti(settings);
        }
        gaya = { ...gaya, bingkai: p.id, nama: p.id, efek: p.id };
        if (p.papan) {
          Object.assign(settings, { bidak: p.set, theme: p.papan });
          save('ax-settings', settings);
          applySettings();
          setPieces(p.set);
        }
        isiPilihan(); toko(); simpan();
      };
      el.append(avatar(contoh, 52), teks, b, lapisanEfek(contoh));
      return el;
    }));
  };

  $('#name').value = profile.name;
  $('#name').oninput = e => {
    profile.name = e.target.value.trim() || 'Tamu';
    save('ax-profile', profile);
    applySettings();
    if (!saya.username) { saya.nama = profile.name; lihat(); }
  };
  $('#bio').value = gaya.bio;
  $('#salin').onclick = () => navigator.clipboard.writeText(saya.kode).then(() => say(`ID ${saya.kode} disalin.`), () => say(`ID kamu: ${saya.kode}`));
  $('#simpan-gaya').onclick = () => simpan().then(applySettings);
  $('#cek').onsubmit = e => {
    e.preventDefault();
    const q = $('#cek-q').value.trim().replace(/^@/, '');
    if (!/^(AX-[0-9A-Fa-f]{6}|[A-Za-z0-9_]{3,20})$/i.test(q)) return say('Isi username atau ID seperti AX-123ABC.');
    location.hash = `#/pemain/${q}`;
  };
  const capai = summary().badges, didapat = capai.filter(x => x.got);
  $('#n-capai').textContent = `${didapat.length}/${capai.length}`;
  $('#capai').replaceChildren(...(didapat.length ? didapat.map(x => Object.assign(document.createElement('span'), { textContent: x.name, title: x.text })) : ['Belum ada. Main satu game untuk yang pertama.']));
  lihat(); isiPilihan(); toko();
  account($('#account'));

  // Ambil data dari server: ID akun, Elo, status VIP, dan hiasan yang tersimpan.
  (async () => {
    if (!stored()) return;
    const s = await session();
    if (!s) return;
    const [me] = await profiles([s.user.id]);
    if (!me || !alive) return;
    saya = { nama: me.display_name || me.username, username: me.username, title: me.title, elo: me.elo, kode: kodeDari(s.user.id) };
    lihat();
    const publik = await profilPublik(me.username);
    if (!publik || !alive) return;
    setVip(publik.vip);
    Object.assign(saya, { vip: publik.vip, main: publik.main, menang: publik.menang, dibuat: publik.dibuat });
    if (!adaGaya() && publik.gaya && Object.keys(publik.gaya).length) { simpanGayaLokal(publik.gaya); gaya = gayaSaya(); $('#bio').value = gaya.bio; }
    lihat(); isiPilihan(); toko();
  })().catch(() => { /* tanpa internet: kartu lokal tetap tampil */ });
  return () => { alive = false; };
}

export function pemain({ $ }) {
  let alive = true;
  const cari = (location.hash.split('/')[2] || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
  $('#view').innerHTML = '<h1>Profil pemain</h1><div id="kartu"></div><p class="status loading" role="status">Memuat...</p><div class="row tautan"><a href="#/profil">Profil saya</a><a href="#/peringkat">Peringkat</a></div>';
  const selesai = teks => { if (alive) { $('.status').classList.remove('loading'); $('.status').textContent = teks; } };
  profilPublik(cari).then(p => {
    if (!alive) return;
    if (!p) return selesai('Pemain tidak ditemukan. Akun tamu tidak punya profil publik.');
    selesai('');
    $('#kartu').replaceChildren(kartu({ ...p, nama: p.display_name || p.username, gaya: p.gaya || {} }));
  }).catch(() => selesai('Profil gagal dimuat. Cek internet lalu buka lagi.'));
  return () => { alive = false; };
}

// Tambahkan avatar, efek nama, dan tautan profil pada daftar nama dari server.
export async function hiasDaftar(items) {
  const nama = [...new Set(items.map(x => x.username).filter(n => /^[A-Za-z0-9_]{3,20}$/.test(n)))];
  if (!nama.length) return;
  const rows = await request(`/rest/v1/profiles?username=in.(${nama.join(',')})&select=username,gaya`, { token: stored() ? (await session())?.access_token : undefined });
  const peta = new Map((Array.isArray(rows) ? rows : []).map(r => [r.username, r.gaya]));
  for (const { username, el } of items) {
    if (!el.isConnected || !peta.has(username)) continue;
    const g = peta.get(username) || {}, a = document.createElement('a');
    a.href = `#/pemain/${username}`;
    a.className = 'ke-profil';
    a.append(avatar(g, 28), namaBergaya(el.textContent, g));
    el.replaceChildren(a);
  }
}
