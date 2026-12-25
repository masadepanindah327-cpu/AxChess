// Musik latar: lagu MP3 milik pemakai, lalu lagu bawaan.
// Lagu disimpan di IndexedDB perangkat ini saja, tidak pernah dikirim ke mana pun.
let db, player, url, playing = false, volume = 0.4, index = 0, run = 0;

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

// Lagu bawaan CC0, lihat CREDITS.md.
export const BAWAAN = [['Piano tenang', 'piano-tenang'], ['Dreamiano', 'dreamiano'], ['Santai', 'santai']]
  .map(([name, file]) => ({ name, src: `assets/musik/${file}.mp3` }));

export function stopMusic() {
  run++;
  playing = false;
  player?.pause();
  if (url) URL.revokeObjectURL(url);
  url = player = null;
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
  player.play().catch(() => {});
  return song.name;
}

export function setVolume(v) {
  volume = v;
  if (player) player.volume = v;
}
export const isPlaying = () => playing;
