// Suara dan efek. Semua dibuat di browser, tanpa berkas tambahan.
let ctx;
const TEMA = { kayu: ['triangle', 1], kaca: ['sine', 3], logam: ['square', 1.7], lucu: ['sawtooth', 2.2] };
const NADA = { // [frekuensi, mulai, lama, frekuensi akhir]
  move: [[210, 0, .1, 105]],
  capture: [[330, 0, .09, 120], [170, .05, .14, 60]],
  check: [[660, 0, .12, 660], [880, .12, .18, 880]],
  castle: [[240, 0, .08, 120], [300, .11, .08, 150]],
  promote: [[330, 0, .1, 330], [440, .1, .1, 440], [660, .2, .2, 660]],
  win: [[392, 0, .15, 392], [494, .14, .15, 494], [587, .28, .35, 587]],
  lose: [[330, 0, .2, 300], [220, .2, .4, 180]],
  tick: [[900, 0, .04, 900]],
};
export function play(name, settings) {
  if (!settings.sound) return;
  ctx ||= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  const [type, pitch] = TEMA[settings.voice] || TEMA.kayu;
  for (const [f, at, len, end] of NADA[name]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f * pitch, t);
    o.frequency.exponentialRampToValueAtTime(end * pitch, t + len);
    g.gain.setValueAtTime(type === 'square' || type === 'sawtooth' ? .12 : .35, t);
    g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + .02);
  }
}

export const moveSound = (game, move, settings) => play(
  game.inCheck() ? 'check' : move.promotion ? 'promote' : move.captured ? 'capture' : /[kq]/.test(move.flags) ? 'castle' : 'move', settings);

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
