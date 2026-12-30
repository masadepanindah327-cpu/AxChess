// Akun: Google atau tamu, lewat Supabase Auth tanpa SDK.
export const URL_ = 'https://nbtbrpxwspxpcbvohndu.supabase.co';
export const KEY = 'sb_publishable_upRKX5srW_vkuZVi-le_Nw__6bNas7m'; // kunci publik, aman ada di web

const PESAN = {
  anonymous_provider_disabled: 'Login tamu belum dinyalakan di Supabase.',
  captcha_failed: 'CAPTCHA masih nyala di Supabase, login tamu ditolak.',
  over_request_rate_limit: 'Terlalu banyak percobaan, tunggu sebentar.',
};

export async function request(path, { token, body, method = body ? 'POST' : 'GET' } = {}) {
  const res = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout?.(15000), // jangan menggantung selamanya saat server sibuk
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(PESAN[data.error_code] || data.error || data.msg || data.message || `Server menolak (${res.status})`), { status: res.status });
  return data;
}

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { value ? localStorage.setItem(key, JSON.stringify(value)) : localStorage.removeItem(key); } catch { /* diblokir */ } };
export const stored = () => read('ax-session');

let refreshing;
// Sesi yang masih berlaku, atau null kalau belum masuk.
export async function session() {
  const s = stored();
  if (!s) return null;
  if (s.expires_at * 1000 > Date.now() + 60000) return s;
  refreshing ||= request('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh_token } })
    .then(n => { write('ax-session', n); return n; })
    .catch(e => { if (e.status === 400 || e.status === 401) { write('ax-session', null); return null; } throw e; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function guest() {
  const s = await request('/auth/v1/signup', { body: { data: {} } });
  write('ax-session', s);
  return s;
}

const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function google() {
  const settings = await request('/auth/v1/settings');
  if (!settings.external?.google) throw new Error('Login Google belum dinyalakan di Supabase.');
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  write('ax-pkce', { verifier, back: location.hash });
  location.href = `${URL_}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: `${location.origin}/`, code_challenge: challenge, code_challenge_method: 's256' })}`;
}

// Dipanggil saat web dibuka kembali dari Google. Mengembalikan pesan kalau gagal.
export async function handleRedirect() {
  const query = new URLSearchParams(location.search), code = query.get('code'), failed = query.get('error_description');
  if (!code && !failed) return undefined;
  const pkce = read('ax-pkce');
  write('ax-pkce', null);
  history.replaceState(null, '', location.pathname + (pkce?.back || location.hash));
  if (failed || !pkce) return 'Login Google gagal. Coba lagi.';
  try { write('ax-session', await request('/auth/v1/token?grant_type=pkce', { body: { auth_code: code, code_verifier: pkce.verifier } })); return null; }
  catch (e) { return `Login Google gagal: ${e.message}`; }
}

export async function logout() {
  const s = stored();
  write('ax-session', null);
  if (s) await request('/auth/v1/logout', { token: s.access_token, method: 'POST' }).catch(() => {});
}

const authed = async (path, options = {}) => {
  const s = await session();
  if (!s) throw new Error('Belum masuk');
  return request(path, { ...options, token: s.access_token });
};

export const profiles = ids => authed(`/rest/v1/profiles?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,username,elo,title,display_name,gaya`);

export async function rename(name) {
  const s = await session();
  await authed(`/rest/v1/profiles?id=eq.${s.user.id}`, { method: 'PATCH', body: { username: name } });
}

export async function setDisplayName(name) {
  const s = await session();
  await authed(`/rest/v1/profiles?id=eq.${s.user.id}`, { method: 'PATCH', body: { display_name: name || null } });
}

// Keputusan admin ada di server. Di sini hanya untuk menampilkan tombol.
// null = belum bisa dipastikan (jaringan atau server), nanti dicek lagi.
export async function isAdmin() {
  try { return !!stored() && await authed('/rest/v1/rpc/saya_admin', { body: {} }) === true; }
  catch { return null; }
}

export const adminRpc = (fn, args) => authed(`/rest/v1/rpc/${fn}`, { body: args });
