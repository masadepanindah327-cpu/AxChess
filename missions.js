// Misi harian, XP, streak, pencapaian, event, dan roda. Disimpan di perangkat ini.
import { tambahKoin } from './koin.js';
import { faseRamadhan, tanggalRamadhan } from './ramadhan.js';
const POOL = [
  ['win', 1, 50, 'Menang 1 kali lawan bot'],
  ['game', 2, 30, 'Selesaikan 2 game'],
  ['move', 20, 20, 'Jalankan 20 langkah lawan bot'],
  ['puzzle', 3, 40, 'Pecahkan 3 puzzle'],
  ['review', 1, 30, 'Ulas semua langkah 1 game'],
  ['opening', 3, 20, 'Pelajari 3 pembukaan'],
];
// [id, nama, keterangan, target, koin, hitungan]
const PRESTASI = [
  ['game1', 'Langkah pertama', 'Selesaikan 1 game', 1, 20, s => s.total.game],
  ['game50', 'Jam terbang', 'Selesaikan 50 game', 50, 150, s => s.total.game],
  ['win10', 'Penakluk bot', 'Menang 10 kali lawan bot', 10, 80, s => s.total.win],
  ['win50', 'Raja bot', 'Menang 50 kali lawan bot', 50, 300, s => s.total.win],
  ['pz10', 'Pemburu mat', 'Pecahkan 10 puzzle', 10, 50, s => s.total.puzzle],
  ['pz100', 'Mata elang', 'Pecahkan 100 puzzle', 100, 200, s => s.total.puzzle],
  ['pz500', 'Mesin taktik', 'Pecahkan 500 puzzle', 500, 600, s => s.total.puzzle],
  ['buka25', 'Kutu buku', 'Pelajari 25 pembukaan', 25, 80, s => s.total.opening],
  ['ulas5', 'Kritikus', 'Ulas semua langkah 5 game', 5, 60, s => s.total.review],
  ['jalan500', 'Pejalan jauh', 'Jalankan 500 langkah lawan bot', 500, 120, s => s.total.move],
  ['rajin7', 'Rajin', 'Streak 7 hari', 7, 150, s => s.best],
  ['rajin30', 'Legenda', 'Streak 30 hari', 30, 500, s => s.best],
];
// Event Tahun Baru, 30 Desember sampai 7 Januari. [jenis, target, koin, keterangan]
const EVENT = [
  ['win', 3, 150, 'Menang 3 kali lawan bot'],
  ['puzzle', 20, 150, 'Pecahkan 20 puzzle'],
  ['game', 10, 100, 'Selesaikan 10 game'],
  ['opening', 5, 50, 'Pelajari 5 pembukaan'],
];
// Tahun yang disambut, atau 0 kalau di luar masa event.
export const tahunEvent = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 30 ? d.getFullYear() + 1 : d.getMonth() === 0 && d.getDate() <= 7 ? d.getFullYear() : 0;
// Event puasa, sepanjang Ramadhan.
const EVENT_PUASA = [
  ['win', 15, 250, 'Menang 15 kali lawan bot'],
  ['puzzle', 100, 300, 'Pecahkan 100 puzzle'],
  ['game', 30, 200, 'Selesaikan 30 game'],
  ['opening', 15, 100, 'Pelajari 15 pembukaan'],
];
function acara() {
  const tahun = tahunEvent();
  if (tahun) return { kunci: tahun, nama: `Event Tahun Baru ${tahun}`, ket: 'Berlaku 30 Desember sampai 7 Januari.', daftar: EVENT };
  if (faseRamadhan() !== 'puasa') return null;
  return { kunci: `r${tanggalRamadhan().slice(0, 4)}`, nama: 'Event Ramadhan', ket: 'Berlaku selama bulan puasa.', daftar: EVENT_PUASA };
}
export const RODA = [10, 40, 15, 100, 20, 30]; // tiap bagian peluangnya sama
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

function read() {
  let s;
  try { s = JSON.parse(localStorage.getItem('ax-misi')); } catch { /* baru */ }
  s = { day: 0, count: {}, total: {}, xp: 0, streak: 0, best: 0, active: 0, klaim: [], roda: 0, ...s };
  if (!Array.isArray(s.klaim)) s.klaim = [];
  const kunci = acara()?.kunci;
  if (kunci && s.event?.tahun !== kunci) s.event = { tahun: kunci, count: {}, klaim: [] };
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
  if (acara()) s.event.count[type] = (s.event.count[type] || 0) + 1;
  write(s);
  return done?.[3];
}

export function summary() {
  const s = read(), a = acara();
  return {
    xp: Number(s.xp) || 0,
    level: Math.floor((Number(s.xp) || 0) / 100) + 1,
    streak: Number(s.streak) || 0,
    missions: picks().map(([type, goal, xp, text]) => ({ text, goal, xp, count: Math.min(goal, Number(s.count[type]) || 0) })),
    badges: PRESTASI.map(([id, name, text, goal, koin, hitung]) => {
      const count = Math.min(goal, Number(hitung(s)) || 0);
      return { id, name, text, goal, koin, count, got: count >= goal, diambil: s.klaim.includes(id) };
    }),
    event: a ? { nama: a.nama, ket: a.ket, tugas: a.daftar.map(([type, goal, koin, text]) => {
      const count = Math.min(goal, Number(s.event.count[type]) || 0);
      return { id: type, text, goal, koin, count, got: count >= goal, diambil: s.event.klaim.includes(type) };
    }) } : null,
    bisaRoda: s.roda !== today(),
  };
}

export const bisaDiambil = () => { const m = summary(); return [...m.badges, ...(m.event?.tugas || [])].filter(x => x.got && !x.diambil).length; };

// Ambil hadiah sekali. Mengembalikan jumlah koin, 0 kalau belum berhak.
export function klaim(id, event = false) {
  const m = summary(), x = (event ? m.event?.tugas : m.badges)?.find(y => y.id === id);
  if (!x || !x.got || x.diambil) return 0;
  const s = read();
  (event ? s.event.klaim : s.klaim).push(id);
  write(s);
  tambahKoin(x.koin);
  return x.koin;
}

// Sekali sehari. Mengembalikan nomor bagian yang kena, atau -1.
export function putarRoda(acak = Math.random()) {
  const s = read();
  if (s.roda === today()) return -1;
  s.roda = today();
  write(s);
  const i = Math.min(RODA.length - 1, Math.floor(acak * RODA.length));
  tambahKoin(RODA[i]);
  return i;
}
