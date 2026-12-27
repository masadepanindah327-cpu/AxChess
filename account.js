// Bagian akun di layar Profil dan pilihan masuk sebelum mabar.
import { stored, session, guest, google, logout, profiles, rename, setDisplayName } from './auth.js';
import { lencana } from './gelar.js';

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
    if (!me) throw new Error('Profil tidak ditemukan');
    const anon = s.user.is_anonymous;
    el.innerHTML = `<h2>Akun ${anon ? 'tamu' : 'Google'}</h2>
      <p id="acc"></p>
      ${anon ? '' : '<label class="field">Nama tampilan <input id="dname" maxlength="30" autocomplete="nickname"></label><div class="row"><button type="button" id="save-dname">Simpan nama tampilan</button></div>'}
      <label class="field">Username <input id="uname" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" autocomplete="username"></label>
      <div class="row"><button type="button" id="rename">Ganti username</button><button type="button" id="logout">Keluar</button>${anon ? '<button type="button" id="upgrade">Masuk dengan Google</button>' : ''}</div>
      <p class="muted">Username bisa diganti sekali sehari.${anon ? ' Akun tamu hilang kalau kamu keluar atau menghapus data browser.' : ''}</p>
      <p class="status" role="status"></p>`;
    const $ = q => el.querySelector(q), say = text => { $('.status').textContent = text; };
    $('#acc').textContent = `${me.username} | Elo ${me.elo}`;
    $('#acc').insertAdjacentHTML('afterbegin', lencana(me.title));
    $('#uname').value = me.username;
    if (!anon) {
      $('#dname').value = me.display_name || '';
      $('#save-dname').onclick = async () => {
        try { await setDisplayName($('#dname').value.trim()); say('Nama tampilan disimpan.'); }
        catch (e) { say(e.message); }
      };
    }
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
  } catch (e) {
    if (!el.isConnected) return;
    el.innerHTML = '<p class="status" role="status"></p><div class="row"><button type="button" id="again-acc">Coba lagi</button><button type="button" id="logout">Keluar</button></div>';
    el.querySelector('.status').textContent = `Akun gagal dimuat: ${e.message || 'tidak ditemukan'}`;
    el.querySelector('#again-acc').onclick = () => account(el);
    el.querySelector('#logout').onclick = async () => {
      if (stored()?.user.is_anonymous && !confirm('Akun tamu tidak bisa dipakai lagi setelah keluar. Lanjut keluar?')) return;
      await logout();
      account(el);
    };
  }
}
