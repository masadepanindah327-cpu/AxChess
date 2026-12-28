// Maskot AxChess yang hidup: ekspresi, gerakan kenyal, dan komentar.
// Komentarnya kalimat siap pakai yang dipilih dari penilaian mesin, bukan AI obrolan.
export const KATA = {
  halo: ['Halo! Mau main apa?', 'Senang ketemu lagi.', 'Colek aku lagi dong.', 'Topiku bagus, kan?'],
  brilliant: ['BRILIAN! Korbannya cakep banget.', 'Wah, ini langkah kelas master!'],
  great: ['Hebat! Cuma ini yang pas.', 'Mantap, jeli banget.'],
  best: ['Langkah terbaik. Pas!', 'Persis pilihan mesin.'],
  excellent: ['Sangat bagus.', 'Rapi banget.'],
  good: ['Bagus, masih aman.', 'Oke juga.'],
  book: ['Ini dari buku pembukaan.', 'Teori yang sudah dikenal.'],
  inaccuracy: ['Hmm, ada yang lebih teliti.', 'Kurang pas sedikit.'],
  mistake: ['Aduh, ini salah langkah.', 'Coba lihat lagi petak itu.'],
  miss: ['Sayang, ada peluang lewat.', 'Tadi bisa dapat lebih!'],
  blunder: ['WADUH! Blunder besar.', 'Tidak apa-apa, kita pelajari.'],
  mikir: ['Sebentar, aku hitung dulu...', 'Hmm...'],
  benar: ['Tepat!', 'Nah, itu dia!', 'Pinter!'],
  salah: ['Belum pas, coba lagi.', 'Hampir!'],
  tidur: ['Zzz...'],
};
// Penilaian langkah ke suasana hati maskot.
const SUASANA = { halo: 'halo', brilliant: 'hebat', great: 'hebat', best: 'senang', excellent: 'senang', good: 'senang', book: 'bangga', inaccuracy: 'bingung', mistake: 'sedih', miss: 'kaget', blunder: 'panik', mikir: 'mikir', benar: 'hebat', salah: 'sedih', tidur: 'tidur' };
const COLEK = ['senang', 'hebat', 'kaget', 'bingung', 'halo', 'bangga', 'putar', 'gepeng'];

const acak = list => list[Math.floor(Math.random() * list.length)];
let nomor = 0;

function gambar(n) {
  const k = `as-k${n}`, t = `as-t${n}`;
  return `<svg viewBox="0 0 120 134" aria-hidden="true"><defs>
<radialGradient id="${k}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset=".65" stop-color="#eddfc4"/><stop offset="1" stop-color="#b9a483"/></radialGradient>
<radialGradient class="topi-warna" id="${t}" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#d0945a"/><stop offset=".6" stop-color="#a56a37"/><stop offset="1" stop-color="#6d401f"/></radialGradient></defs>
<ellipse class="a-bayang" cx="60" cy="127" rx="30" ry="5" fill="#000" opacity=".4"/>
<g class="a-badan">
<ellipse cx="48" cy="118" rx="12" ry="8" fill="url(#${k})"/><ellipse cx="72" cy="118" rx="12" ry="8" fill="url(#${k})"/>
<ellipse cx="60" cy="101" rx="21" ry="20" fill="url(#${k})"/>
<ellipse class="a-kiri" cx="37" cy="101" rx="8" ry="10" fill="url(#${k})"/><ellipse class="a-kanan" cx="83" cy="101" rx="8" ry="10" fill="url(#${k})"/>
<g class="a-kepala"><ellipse cx="60" cy="63" rx="39" ry="35" fill="url(#${k})"/>
<g class="m-buka mata" fill="#2a1a14"><ellipse cx="46" cy="65" rx="6" ry="7.5"/><ellipse cx="74" cy="65" rx="6" ry="7.5"/><g fill="#fff"><circle cx="48" cy="62" r="2.3"/><circle cx="76" cy="62" r="2.3"/></g></g>
<g class="m-girang mata" fill="none" stroke="#2a1a14" stroke-width="3.4" stroke-linecap="round"><path d="M40 67q6-9 12 0M68 67q6-9 12 0"/></g>
<g class="m-bulat mata"><g fill="#fff" stroke="#2a1a14" stroke-width="2.5"><circle cx="46" cy="64" r="9"/><circle cx="74" cy="64" r="9"/></g><g fill="#2a1a14"><circle cx="46" cy="64" r="3"/><circle cx="74" cy="64" r="3"/></g></g>
<g class="m-pusing mata" fill="none" stroke="#2a1a14" stroke-width="3.2" stroke-linecap="round"><path d="M41 59l10 11M51 59l-10 11M69 59l10 11M79 59l-10 11"/></g>
<g class="m-tutup mata" fill="none" stroke="#2a1a14" stroke-width="3" stroke-linecap="round"><path d="M40 66q6 5 12 0M68 66q6 5 12 0"/></g>
<g fill="#f28b95" opacity=".75"><ellipse cx="34" cy="76" rx="7" ry="4.2"/><ellipse cx="86" cy="76" rx="7" ry="4.2"/></g>
<g class="w-senyum mulut"><path d="M54 76q6 9 12 0z" fill="#3a201a"/></g>
<g class="w-lebar mulut"><path d="M49 75q11 18 22 0z" fill="#3a201a"/><path d="M55 83q5 5 10 0q-5-3-10 0z" fill="#ef7d86"/></g>
<g class="w-o mulut"><ellipse cx="60" cy="80" rx="5" ry="6.5" fill="#3a201a"/></g>
<g class="w-sedih mulut" fill="none" stroke="#3a201a" stroke-width="3" stroke-linecap="round"><path d="M53 83q7-8 14 0"/></g>
<g class="w-datar mulut" fill="none" stroke="#3a201a" stroke-width="3" stroke-linecap="round"><path d="M54 79q4-3 6 0t7-1"/></g>
<path class="h-air" d="M36 72q-5 8 0 11q5-3 0-11z" fill="#6ec6ff"/>
<g class="h-topi"><ellipse cx="60" cy="35" rx="44" ry="10" fill="url(#${t})"/><path d="M37 33c0-33 46-33 46 0c-11 6-35 6-46 0z" fill="url(#${t})"/><path d="M37.5 27c10 6 35 6 45 0l.5 7c-11 6-35 6-46 0z" fill="#f6f1e6"/></g>
</g></g>
<g class="h-tanya" fill="#ffd34d" font="700 24px system-ui" font-size="24" font-weight="800"><text x="96" y="34">?</text></g>
<g class="h-zzz" fill="#9fc6ff" font-size="17" font-weight="800"><text x="94" y="40">z</text><text x="106" y="24">Z</text></g>
<g class="h-bintang" fill="#ffd34d"><path d="M14 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM104 62l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM22 92l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
</svg>`;
}

// Pasang maskot di el. ucap = kalimat awal; diam = tanpa gelembung bicara.
export function asisten(el, { awal = 'halo', diam = false } = {}) {
  el.classList.add('asisten');
  el.innerHTML = `<button type="button" class="badut" aria-label="Colek maskot">${gambar(++nomor)}</button>${diam ? '' : '<p class="balon" role="status"></p>'}`;
  const badut = el.querySelector('.badut'), balon = el.querySelector('.balon');
  let tidur, terakhir = awal;
  function suasana(nama) {
    badut.dataset.mood = '';
    void badut.offsetWidth; // ulangi animasi walau suasananya sama
    badut.dataset.mood = nama;
  }
  function react(jenis, teks) {
    if (!KATA[jenis]) jenis = 'halo';
    terakhir = jenis;
    suasana(SUASANA[jenis]);
    if (balon) {
      balon.textContent = teks || acak(KATA[jenis]);
      balon.classList.remove('pop'); void balon.offsetWidth; balon.classList.add('pop');
    }
    clearTimeout(tidur);
    // Didiamkan lama: ketiduran.
    if (jenis !== 'tidur' && jenis !== 'mikir') tidur = setTimeout(() => { if (el.isConnected) react('tidur'); }, 45000);
  }
  badut.onclick = () => {
    const bangun = badut.dataset.mood === 'tidur';
    suasana(bangun ? 'kaget' : acak(COLEK.filter(m => m !== badut.dataset.mood)));
    if (balon) balon.textContent = bangun ? 'Eh! Aku tidak tidur kok.' : acak(KATA[terakhir === 'tidur' || terakhir === 'mikir' ? 'halo' : terakhir]);
  };
  react(awal);
  return { react };
}
