// Suara dan efek. Rekaman di assets/suara dibuat sendiri (tools/buat_suara.py);
// tema selain ASMR dan cadangan saat rekaman belum termuat dibuat langsung di browser.
let ctx, noise;
const VARIASI = { move: 4, capture: 3 };
export const EFEK = ['move1', 'move2', 'move3', 'move4', 'capture1', 'capture2', 'capture3', 'castle', 'check', 'promote', 'start', 'win', 'lose', 'draw', 'select', 'tap', 'tick', 'correct', 'streak', 'wrong', 'illegal'];
export const SUASANA_SUARA = [['', 'Mati'], ['hujan', 'Hujan lebat'], ['hutan', 'Hujan di hutan'], ['badai', 'Badai petir'], ['sungai', 'Sungai'], ['angin', 'Angin'], ['perapian', 'Perapian'], ['malam', 'Malam berjangkrik'], ['ombak', 'Ombak pantai']];
const rekaman = new Map(); // nama -> Promise, lalu AudioBuffer
let ambien = { nama: '', node: null, gain: null };

function audio() {
  ctx ||= new AudioContext();
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  return ctx;
}
function muat(nama) {
  if (!rekaman.has(nama)) rekaman.set(nama, fetch(`assets/suara/${nama}.mp3`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(data => audio().decodeAudioData(data))
    .then(buffer => { rekaman.set(nama, buffer); return buffer; })
    .catch(() => { rekaman.delete(nama); return null; }));
  return Promise.resolve(rekaman.get(nama));
}
// Dipanggil setelah sentuhan pertama supaya langkah pertama sudah berbunyi rekaman.
export const siapkanSuara = settings => { if (settings.sound) EFEK.forEach(muat); };

function putar(nama, keras) {
  const buffer = rekaman.get(nama);
  if (!(buffer instanceof AudioBuffer)) { muat(nama); return false; }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buffer;
  s.playbackRate.value = .97 + Math.random() * .06; // tiap ketukan sedikit beda
  g.gain.value = keras;
  s.connect(g).connect(ctx.destination);
  s.start();
  return true;
}

// Suara suasana yang berulang tanpa putus. Hanya satu yang disimpan di memori.
export async function suasana(nama, volume) {
  if (nama === ambien.nama) { if (ambien.gain) ambien.gain.gain.value = volume; return; }
  ambien.node?.stop();
  if (ambien.nama) rekaman.delete(ambien.nama);
  ambien = { nama, node: null, gain: null, volume };
  const ini = ambien;
  if (!nama) return;
  const buffer = await muat(nama);
  if (ambien !== ini || !buffer) { if (ambien === ini) ambien.nama = ''; return; }
  const node = ctx.createBufferSource(), gain = ctx.createGain();
  node.buffer = buffer;
  node.loop = true;
  // Lewati jeda kosong bawaan MP3 di awal dan akhir.
  node.loopStart = .06; node.loopEnd = buffer.duration - .06;
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(ini.volume, ctx.currentTime + 1.5);
  node.connect(gain).connect(ctx.destination);
  node.start();
  ambien.node = node; ambien.gain = gain;
}
globalThis.document?.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
const TEMA = { kayu: ['triangle', 1, 900], kaca: ['sine', 2.6, 3200], logam: ['square', 1.7, 2200], lucu: ['sawtooth', 2.2, 1500] };
// Nada: [frekuensi, mulai, lama, frekuensi akhir]. Ketuk: [mulai, keras].
const BUNYI = {
  move: { ketuk: [[0, .9]], nada: [[190, 0, .08, 95]] },
  capture: { ketuk: [[0, 1], [.045, .8]], nada: [[300, 0, .09, 90], [120, .03, .16, 45]] },
  check: { ketuk: [[0, .7]], nada: [[660, 0, .12, 660], [990, .1, .22, 990]] },
  castle: { ketuk: [[0, .8], [.12, .8]], nada: [[200, 0, .07, 110], [250, .12, .07, 130]] },
  promote: { nada: [[392, 0, .1, 392], [523, .09, .1, 523], [784, .18, .25, 784]] },
  start: { nada: [[294, 0, .12, 294], [440, .1, .12, 440], [587, .2, .25, 587]] },
  win: { nada: [[392, 0, .14, 392], [494, .12, .14, 494], [587, .24, .14, 587], [784, .36, .5, 784], [392, .36, .5, 392]] },
  lose: { nada: [[330, 0, .2, 310], [262, .18, .2, 250], [196, .36, .5, 140]] },
  draw: { nada: [[440, 0, .18, 440], [440, .2, .3, 440]] },
  tick: { nada: [[900, 0, .04, 900]] },
  correct: { nada: [[523, 0, .09, 523], [784, .08, .2, 784]] },
  streak: { nada: [[523, 0, .08, 523], [659, .07, .08, 659], [784, .14, .08, 784], [1047, .21, .25, 1047]] },
  wrong: { ketuk: [[0, .5]], nada: [[160, 0, .12, 120], [130, .1, .2, 90]] },
  illegal: { nada: [[110, 0, .1, 90]] },
};
export function play(name, settings) {
  if (!settings.sound) return;
  audio();
  const keras = settings.sfx ?? .9;
  // Bunyi pegang bidak dan tombol selalu rekaman; yang lain ikut tema suara.
  if (name === 'select' || name === 'tap') { putar(name, keras); return; }
  if (!BUNYI[name]) return;
  // Tema Kenney (CC0): rekaman di assets/suara/k. Selagi belum termuat, pakai bunyi buatan.
  if (settings.voice === 'kenney' && putar(`k/${VARIASI[name] ? name + (1 + Math.random() * VARIASI[name] | 0) : name}`, keras)) return;
  if ((settings.voice || 'kayu') === 'kayu' && putar(VARIASI[name] ? name + (1 + Math.random() * VARIASI[name] | 0) : name, keras)) return;
  const [type, pitch, tone] = TEMA[settings.voice] || TEMA.kayu;
  const { nada = [], ketuk = [] } = BUNYI[name];
  for (const [f, at, len, end] of nada) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f * pitch, t);
    o.frequency.exponentialRampToValueAtTime(end * pitch, t + len);
    g.gain.setValueAtTime(type === 'square' || type === 'sawtooth' ? .1 : .3, t);
    g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + .02);
  }
  // Ketukan bidak di papan: derau sangat pendek yang disaring.
  if (ketuk.length && !noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * .06, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4;
  }
  for (const [at, hard] of ketuk) {
    const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    band.type = 'bandpass'; band.frequency.value = tone; band.Q.value = 1.1;
    g.gain.value = hard * 1.3;
    s.connect(band).connect(g).connect(ctx.destination);
    s.start(ctx.currentTime + at);
  }
}

export const moveSound = (game, move, settings) => (settings.vibrate && navigator.vibrate?.(move.captured ? 30 : 12), play(
  game.inCheck() ? 'check' : move.promotion ? 'promote' : move.captured ? 'capture' : /[kq]/.test(move.flags) ? 'castle' : 'move', settings));

export const calm = settings => settings.hp === 'kentang' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function confetti(settings) {
  if (calm(settings)) return;
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.className = 'confetti';
    s.style.left = `${Math.random() * 100}vw`;
    s.style.background = ['#ebd5ae', '#c08552', '#fff', '#4f7a3a'][i % 4];
    document.body.append(s);
    s.animate([{ transform: 'translateY(0)' }, { transform: `translate(${Math.random() * 120 - 60}px,105vh) rotate(${Math.random() * 720}deg)` }],
      { duration: 1400 + Math.random() * 900, easing: 'ease-in' }).onfinish = () => s.remove();
  }
}
