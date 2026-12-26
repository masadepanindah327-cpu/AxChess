// Bagian akun di layar Profil dan pilihan masuk sebelum mabar.
import { stored, session, guest, google, logout, profiles, rename, isAdmin, adminSet } from './auth.js';

export function loginChoice(el, done) {
  el.innerHTML = `<p class="muted">Masuk dulu. Tamu bisa main, tapi Elo hanya dihitung kalau dua-duanya pakai Google.</p>
    <div class="row"><button type="button" class="google">Masuk dengan Google</button><button type="button" class="guest">Main sebagai tamu</button></div>
    <p class="status" role="status"></p>`;
  const status = el.querySelector('.status');
  const run = async (action, after) => {
    const buttons = el.querySelectorAll('button');
    buttons.forEach(b => b.disabled = true);
    status.textContent = 'Sebentar...';
    try { await action(); after?.(); }
    catch (e) { status.textContent = e.message; buttons.forEach(b => b.disabled = false); }
  };
  el.querySelector('.google').onclick = () => run(google);
  el.querySelector('.guest').onclick = () => run(guest, done);
}

export async function account(el) {
  if (!stored()) return loginChoice(el, () => account(el));
  el.innerHTML = '<p class="muted">Memuat akun...</p>';
  try {
    const s = await session();
    if (!s) return loginChoice(el, () => account(el));
    const [me] = await profiles([s.user.id]);
    if (!el.isConnected) return;
    const anon = s.user.is_anonymous;
    el.innerHTML = `<h2>Akun ${anon ? 'tamu' : 'Google'}</h2>
      <p id="acc"></p>
      <label class="field">Nama online <input id="uname" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" autocomplete="username"></label>
      <div class="row"><button type="button" id="rename">Ganti nama</button><button type="button" id="logout">Keluar</button>${anon ? '<button type="button" id="upgrade">Masuk dengan Google</button>' : ''}</div>
      <p class="muted">Nama bisa diganti sekali sehari.${anon ? ' Akun tamu hilang kalau kamu keluar atau menghapus data browser.' : ''}</p>
      <p class="status" role="status"></p><div id="admin"></div>`;
    const $ = q => el.querySelector(q), say = text => { $('.status').textContent = text; };
    $('#acc').textContent = `${me.title ? `${me.title} ` : ''}${me.username} | Elo ${me.elo}`;
    $('#uname').value = me.username;
    $('#rename').onclick = async () => {
      const name = $('#uname').value.trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return say('Pakai 3 sampai 20 huruf, angka, atau garis bawah.');
      try { await rename(name); await account(el); }
      catch (e) { say(e.status === 409 ? 'Nama itu sudah dipakai.' : e.message); }
    };
    $('#logout').onclick = async () => {
      if (anon && !confirm('Akun tamu tidak bisa dipakai lagi setelah keluar. Lanjut keluar?')) return;
      await logout();
      account(el);
    };
    if (anon) $('#upgrade').onclick = () => google().catch(e => say(e.message));
    else if (await isAdmin()) adminForm($('#admin'));
  } catch (e) {
    if (el.isConnected) el.textContent = `Akun gagal dimuat: ${e.message}`;
  }
}

function adminForm(el) {
  el.innerHTML = `<h2>Admin</h2>
    <label class="field">Nama pemain <input id="who-name" maxlength="20"></label>
    <label class="field">Elo baru <input id="who-elo" type="number" min="0" max="4000" placeholder="tetap"></label>
    <label class="field">Gelar <select id="who-title"><option value="">Tanpa gelar</option>${['AxFM', 'AxIM', 'AxGM', 'FM', 'IM', 'GM'].map(t => `<option>${t}</option>`).join('')}</select></label>
    <p class="muted">FM, IM, GM hanya untuk yang gelarnya terbukti di FIDE. Gelar yang dipilih menggantikan gelar lama.</p>
    <div class="row"><button type="button" id="apply">Simpan</button></div><p class="status" role="status"></p>`;
  const $ = q => el.querySelector(q);
  $('#apply').onclick = async () => {
    const elo = $('#who-elo').value;
    try { await adminSet($('#who-name').value.trim(), elo === '' ? null : Number(elo), $('#who-title').value); $('.status').textContent = 'Tersimpan.'; }
    catch (e) { $('.status').textContent = e.message; }
  };
}
