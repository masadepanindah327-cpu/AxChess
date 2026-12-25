// Musik latar: nada bawaan (dibuat di browser) atau lagu MP3 milik pemakai.
// Lagu disimpan di IndexedDB perangkat ini saja, tidak pernah dikirim ke mana pun.
let db, ctx, gain, timer, player, url, playing = false, volume = 0.4, index = 0, run = 0;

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

// Nada bawaan: akor pelan C, Am, F, G.
const AKOR = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
function ambient() {
  ctx ||= new AudioContext();
  ctx.resume();
  gain = ctx.createGain();
  gain.gain.value = volume;
  gain.connect(ctx.destination);
  let bar = 0;
  const note = (f, at, len, peak) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + len / 4);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(gain);
    o.start(at);
    o.stop(at + len);
  };
  const next = () => {
    const chord = AKOR[bar++ % 4], t = ctx.currentTime;
    chord.forEach(f => note(f / 2, t, 4.4, 0.09));
    [0, 1, 2, 1].forEach((n, i) => note(chord[n] * 2, t + i, 0.9, 0.05));
  };
  next();
  timer = setInterval(next, 4000);
}

export function stopMusic() {
  run++;
  playing = false;
  clearInterval(timer);
  gain?.disconnect();
  player?.pause();
  if (url) URL.revokeObjectURL(url);
  url = player = null;
}

export async function startMusic(start = index) {
  stopMusic();
  const mine = run;
  playing = true;
  let list = [];
  try { list = await songs(); } catch { /* penyimpanan diblokir: pakai nada bawaan */ }
  if (mine !== run) return 'Nada AxChess';
  if (!list.length) { ambient(); return 'Nada AxChess'; }
  index = (start + list.length) % list.length;
  url = URL.createObjectURL(list[index].blob);
  player = new Audio(url);
  player.volume = volume;
  player.onended = () => startMusic(index + 1);
  player.play().catch(() => {});
  return list[index].name;
}

export function setVolume(v) {
  volume = v;
  if (gain) gain.gain.value = v;
  if (player) player.volume = v;
}
export const isPlaying = () => playing;
