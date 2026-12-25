// Misi harian, XP, streak, dan pencapaian. Disimpan di perangkat ini.
const POOL = [
  ['win', 1, 50, 'Menang 1 kali lawan bot'],
  ['game', 2, 30, 'Selesaikan 2 game'],
  ['move', 20, 20, 'Jalankan 20 langkah lawan bot'],
  ['puzzle', 3, 40, 'Pecahkan 3 puzzle'],
  ['review', 1, 30, 'Ulas semua langkah 1 game'],
  ['opening', 3, 20, 'Pelajari 3 pembukaan'],
];
const PRESTASI = [
  ['Langkah pertama', 'Selesaikan 1 game', s => s.total.game >= 1],
  ['Pemburu mat', 'Pecahkan 10 puzzle', s => s.total.puzzle >= 10],
  ['Penakluk bot', 'Menang 10 kali lawan bot', s => s.total.win >= 10],
  ['Kutu buku', 'Pelajari 25 pembukaan', s => s.total.opening >= 25],
  ['Rajin', 'Streak 7 hari', s => s.best >= 7],
  ['Legenda', 'Streak 30 hari', s => s.best >= 30],
];
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

function read() {
  let s;
  try { s = JSON.parse(localStorage.getItem('ax-misi')); } catch { /* baru */ }
  s = { day: 0, count: {}, total: {}, xp: 0, streak: 0, best: 0, active: 0, ...s };
  if (s.day !== today()) { s.day = today(); s.count = {}; }
  if (s.active < today() - 1) s.streak = 0;
  return s;
}
const write = s => { try { localStorage.setItem('ax-misi', JSON.stringify(s)); } catch { /* diblokir */ } };
const picks = () => [0, 1, 3].map(k => POOL[(today() + k) % POOL.length]);

// Catat kegiatan. Mengembalikan misi yang baru saja selesai.
export function track(type) {
  const s = read(), before = s.count[type] || 0;
  s.count[type] = before + 1;
  s.total[type] = (Number(s.total[type]) || 0) + 1;
  if (s.active !== today()) { s.streak = s.active === today() - 1 ? s.streak + 1 : 1; s.active = today(); s.best = Math.max(s.best, s.streak); }
  const done = picks().find(([t, goal]) => t === type && before + 1 === goal);
  if (done) s.xp += done[2];
  write(s);
  return done?.[3];
}

export function summary() {
  const s = read();
  return {
    xp: Number(s.xp) || 0,
    level: Math.floor((Number(s.xp) || 0) / 100) + 1,
    streak: Number(s.streak) || 0,
    missions: picks().map(([type, goal, xp, text]) => ({ text, goal, xp, count: Math.min(goal, Number(s.count[type]) || 0) })),
    badges: PRESTASI.map(([name, text, test]) => ({ name, text, got: test(s) })),
  };
}
