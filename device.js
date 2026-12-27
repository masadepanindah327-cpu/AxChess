// Kenali perangkat hanya untuk tampilan. Laptop dan PC tidak bisa dibedakan dari web, jadi satu "Komputer".
export const PERANGKAT = {
  android: ['HP Android', 'hp'], 'android-tab': ['Tablet Android', 'tablet'],
  iphone: ['iPhone', 'hp'], ipad: ['iPad', 'tablet'],
  mac: ['Mac', 'desktop'], windows: ['PC Windows', 'desktop'], linux: ['PC Linux', 'desktop'], lain: ['Perangkat lain', 'hp'],
};

function detect() {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  if (/android/i.test(ua)) return /mobile/i.test(ua) ? 'android' : 'android-tab';
  if (/iphone|ipod/i.test(ua)) return 'iphone';
  if (/ipad/i.test(ua) || (/macintosh/i.test(ua) && touch)) return 'ipad';
  if (/macintosh/i.test(ua)) return 'mac';
  if (/windows/i.test(ua)) return 'windows';
  return /linux|cros/i.test(ua) ? 'linux' : 'lain';
}

// Room admin bisa menyamar jadi perangkat lain untuk tes tampilan.
export function device() {
  try { const test = localStorage.getItem('ax-uji-device'); if (PERANGKAT[test]) return test; } catch { /* diblokir */ }
  return detect();
}

// Simbol buatan sendiri (bukan logo merek): bentuk alat plus huruf penanda.
const HP = '<rect x="6" y="2" width="12" height="20" rx="3"/>';
const TAB = '<rect x="3" y="3" width="18" height="18" rx="3"/>';
const PC = '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>';
const huruf = (t, y) => `<text x="12" y="${y}" text-anchor="middle" font="700 8px system-ui" font-size="8" font-weight="700" fill="currentColor" stroke="none">${t}</text>`;
const GAMBAR = {
  android: HP + huruf('A', 15), 'android-tab': TAB + huruf('A', 15),
  iphone: HP + '<path d="M10 4.5h4"/>' + huruf('i', 16), ipad: TAB + huruf('i', 15),
  mac: PC + huruf('M', 13), windows: PC + huruf('W', 13), linux: PC + huruf('L', 13), lain: HP,
  bot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M9 12v2M15 12v2M9 17h6"/>',
};
export const symbol = (name, label = PERANGKAT[name]?.[0] || 'Bot') => GAMBAR[name]
  ? `<svg class="dev" viewBox="0 0 24 24" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">${GAMBAR[name]}</svg>`
  : '';
