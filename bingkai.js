// Hiasan berbentuk di sekeliling avatar, satu gaya per paket. Digambar sendiri; titik 0,0 = tengah avatar.
const keliling = (n, r, isi, mulai = 0) => Array.from({ length: n }, (_, i) => {
  const a = mulai + i / n * 360;
  return `<g transform="rotate(${a}) translate(0 ${-r})">${isi(i)}</g>`;
}).join('');
const kedip = (i, isi) => `<g class="kedip" style="animation-delay:-${(i * .37 % 2).toFixed(2)}s">${isi}</g>`;
const permata = (s, w) => `<path d="M0 ${-s}L${s * .75} 0 0 ${s}${-s * .75} 0z" fill="${w}" stroke="#fff" stroke-width=".8"/>`;

const BENTUK = {
  salju: () => `<g class="putar">${keliling(8, 45, i => kedip(i, `<path transform="scale(1.4)" d="M0-7V7M-6-3.5 6 3.5M-6 3.5 6-3.5" stroke="${i % 2 ? '#fff' : '#9fd8ff'}" stroke-width="1.8" stroke-linecap="round"/>`))}</g>`,
  pesta: () => `<g class="putar">${keliling(9, 46, i => kedip(i, keliling(6, 5, () => `<path d="M0 0V-5" stroke="${['#ff5d8f', '#ffd34d', '#5be7ff', '#d478ff', '#7dff9b'][i % 5]}" stroke-width="2.4" stroke-linecap="round"/>`)))}</g>`,
  galaksi: () => `<g class="putar"><ellipse rx="49" ry="22" fill="none" stroke="#8d7bff" stroke-width="1.6" transform="rotate(-24)"/><circle cx="45" cy="-19" r="5" fill="#ffd34d"/><circle cx="-45" cy="19" r="3.5" fill="#5be7ff"/></g><g class="balik">${keliling(7, 45, i => kedip(i, permata(i % 2 ? 3 : 4.5, '#e2d9ff')))}</g>`,
  sultan: () => `<g class="putar">${keliling(16, 42, i => `<circle r="${i % 2 ? 2 : 3.4}" fill="#ffd34d" stroke="#7a4f00" stroke-width=".8"/>`)}</g><path d="M-18-36-22-55-10-46 0-60 10-46 22-55 18-36z" fill="#ffd34d" stroke="#7a4f00" stroke-width="1.6" stroke-linejoin="round"/>${[-22, 0, 22].map((x, i) => `<g transform="translate(${x} ${x ? -55 : -60})">${kedip(i, '<circle r="3" fill="#ff5d5d" stroke="#fff" stroke-width=".7"/>')}</g>`).join('')}`,
  berlian: () => `<g class="putar">${keliling(8, 44, i => kedip(i, permata(i % 2 ? 5 : 8, i % 2 ? '#d9b8ff' : '#7fe3ff')))}</g><g transform="translate(0 -46)">${permata(13, '#bff0ff')}</g>`,
  drip: () => `<g class="putar">${keliling(20, 43, i => `<ellipse rx="${i % 2 ? 5.5 : 3}" ry="${i % 2 ? 3 : 5}" fill="none" stroke="#ffd34d" stroke-width="2.4"/>`)}</g>${[[-20, 37], [0, 44], [19, 38]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="tetes" style="animation-delay:-${i * .6}s" d="M0 0C3 6 6 9 6 12a6 6 0 0 1-12 0C-6 9-3 6 0 0z" fill="#ffd34d" stroke="#8a6200" stroke-width=".8"/></g>`).join('')}`,
};

export const hiasanBingkai = id => BENTUK[id] ? `<svg class="hiasan" viewBox="-60 -64 120 124" aria-hidden="true">${BENTUK[id]()}</svg>` : '';
