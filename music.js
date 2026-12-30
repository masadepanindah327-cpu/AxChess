// Musik latar: lagu MP3 milik pemakai, lalu lagu bawaan.
// Lagu disimpan di IndexedDB perangkat ini saja, tidak pernah dikirim ke mana pun.
let db, player, url, playing = false, volume = 0.4, index = 0, run = 0, kini = null;
const kabari = () => globalThis.document?.dispatchEvent(new Event('ax-lagu'));

function store(mode, work) {
  db ||= new Promise((ok, fail) => {
    const r = indexedDB.open('ax-musik', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('lagu', { autoIncrement: true });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { db = null; fail(r.error); };
  });
  return db.then(d => new Promise((ok, fail) => {
    const t = d.transaction('lagu', mode), result = work(t.objectStore('lagu'));
    t.oncomplete = () => ok(result.result);
    t.onerror = t.onabort = () => fail(t.error);
  }));
}

export async function songs() {
  const [keys, values] = await Promise.all([store('readonly', s => s.getAllKeys()), store('readonly', s => s.getAll())]);
  return values.map((v, i) => ({ id: keys[i], ...v }));
}
export const addSong = file => store('readwrite', s => s.add({ name: file.name.replace(/\.[^.]+$/, ''), blob: file }));
export const removeSong = id => store('readwrite', s => s.delete(id));
export async function updateSong(id, patch) {
  const lama = await store('readonly', s => s.get(id));
  if (!lama) return;
  await store('readwrite', s => s.put({ ...lama, ...patch }, id));
  if (kini?.id === id) { Object.assign(kini, patch); kabari(); }
}
export const info = () => kini && { id: kini.id, name: kini.name, cover: kini.cover || null, jeda: !!player?.paused };
export function jeda() {
  if (!player) return;
  if (player.paused) player.play().catch(() => {}); else player.pause();
}
export const pindah = arah => startMusic(index + arah);

// Lagu bawaan CC0, lihat CREDITS.md.
export const BAWAAN = [['Piano tenang', 'piano-tenang'], ['Dreamiano', 'dreamiano'], ['Santai', 'santai'],
  ['Salju pertama (lofi)', 'salju-pertama'], ['Santai ceria (lofi)', 'santai-ceria'], ['Ramen (lofi)', 'ramen'], ['Jalan malam', 'jalan-malam'],
  ['Pesta piksel (chiptune)', 'pesta-piksel'], ['Natal ceria', 'natal-ceria'], ['Awal Natal', 'natal-awal'], ['Ombak jazz', 'ombak-jazz']]
  .map(([name, file]) => ({ name, src: `assets/musik/${file}.mp3` }));

export function stopMusic() {
  run++;
  playing = false;
  player?.pause();
  if (url) URL.revokeObjectURL(url);
  url = player = kini = null;
  kabari();
}

// Putar lagu bawaan ke-i. Di daftar putar, lagu bawaan ada setelah lagu milik pemakai.
export async function mainBawaan(i) {
  let n = 0;
  try { n = (await songs()).length; } catch { /* diblokir */ }
  return startMusic(n + i);
}

export async function startMusic(start = index) {
  stopMusic();
  const mine = run;
  playing = true;
  let list = [];
  try { list = await songs(); } catch { /* penyimpanan diblokir: pakai lagu bawaan */ }
  list = [...list, ...BAWAAN];
  if (mine !== run) return;
  index = (start + list.length) % list.length;
  const song = list[index];
  if (song.blob) url = URL.createObjectURL(song.blob);
  player = new Audio(url || song.src);
  player.volume = volume;
  player.onended = () => startMusic(index + 1);
  kini = { ...song };
  player.onplay = player.onpause = kabari;
  player.play().catch(() => {});
  kabari();
  return song.name;
}

export function setVolume(v) {
  volume = v;
  if (player) player.volume = v;
}
export const isPlaying = () => playing;
