// Latihan singkat: hafal nama petak dan skakmat akhir permainan.
import { piece } from './board.js';
import { play } from './fx.js';
import { asisten } from './asisten.js';

const DETIK = 30;
const HURUF = 'abcdefgh';

export const AKHIR = [
  ['Mat dengan Ratu', 'Paling mudah. Hati-hati pat.', 'q', '4k3/8/8/8/8/8/8/3QK3 w - - 0 1'],
  ['Mat dengan Dua Benteng', 'Dorong raja lawan bergantian.', 'r', '4k3/8/8/8/8/8/8/R3K2R w - - 0 1'],
  ['Mat dengan Benteng', 'Raja dan benteng harus kerja sama.', 'r', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1'],
  ['Antar Pion jadi Ratu', 'Raja jalan di depan pion.', 'p', '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1'],
  ['Mat dengan Dua Gajah', 'Tingkat lanjut.', 'b', '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1'],
];

export function koordinat({ $, settings, load, save }) {
  let target = '', skor = 0, salah = 0, sisa = 0, hitam = false, timer;
  $('#view').innerHTML = `<h1>Latihan koordinat</h1>
    <p class="muted">Ketuk petak yang disebut. Waktunya ${DETIK} detik.</p>
    <p class="status" role="status" id="soal">Tekan Mulai</p>
    <div class="koor" id="koor"></div>
    <div class="row"><button type="button" id="mulai">Mulai</button><button type="button" id="sisi">Lihat dari Hitam</button></div>
    <p class="muted" id="rekor"></p><div id="teman-koor"></div>`;
  const guru = asisten($('#teman-koor'));
  const rekor = () => Math.max(0, Math.trunc(Number(load('ax-koor', 0))) || 0);
  const tulisRekor = () => { $('#rekor').textContent = `Rekor kamu: ${rekor()} petak`; };
  const gambar = () => {
    $('#koor').replaceChildren(...Array.from({ length: 64 }, (_, i) => {
      const baris = Math.floor(i / 8), kolom = i % 8;
      const nama = HURUF[hitam ? 7 - kolom : kolom] + (hitam ? baris + 1 : 8 - baris);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = (baris + kolom) % 2 ? 'gelap' : 'terang';
      b.dataset.sq = nama;
      b.setAttribute('aria-label', nama);
      return b;
    }));
  };
  const baru = () => {
    let lagi;
    do lagi = HURUF[Math.random() * 8 | 0] + (1 + (Math.random() * 8 | 0)); while (lagi === target);
    target = lagi;
    $('#soal').textContent = `${target}  •  skor ${skor}  •  ${sisa} detik`;
  };
  const selesai = () => {
    clearInterval(timer);
    timer = 0;
    const pecah = skor > rekor();
    if (pecah) save('ax-koor', skor);
    $('#soal').textContent = `Selesai: ${skor} benar, ${salah} salah${pecah ? '. Rekor baru!' : ''}`;
    $('#mulai').textContent = 'Main lagi';
    tulisRekor();
    guru.react(pecah ? 'brilliant' : 'benar', pecah ? 'Rekor baru!' : 'Ulangi, pasti naik.');
    target = '';
  };
  $('#mulai').onclick = () => {
    clearInterval(timer);
    skor = 0; salah = 0; sisa = DETIK; target = '';
    $('#mulai').textContent = 'Ulang';
    baru();
    timer = setInterval(() => {
      sisa--;
      if (sisa <= 0) return selesai();
      $('#soal').textContent = `${target}  •  skor ${skor}  •  ${sisa} detik`;
    }, 1000);
  };
  $('#sisi').onclick = () => {
    hitam = !hitam;
    $('#sisi').textContent = hitam ? 'Lihat dari Putih' : 'Lihat dari Hitam';
    gambar();
  };
  $('#koor').onclick = e => {
    const b = e.target.closest('button');
    if (!b || !timer) return;
    const benar = b.dataset.sq === target;
    b.classList.add(benar ? 'benar' : 'keliru');
    setTimeout(() => b.classList.remove('benar', 'keliru'), 250);
    play(benar ? 'move' : 'tick', settings);
    if (benar) { skor++; baru(); } else salah++;
  };
  gambar();
  tulisRekor();
  return () => clearInterval(timer);
}

export function akhir({ $ }) {
  $('#view').innerHTML = `<h1>Latihan skakmat</h1>
    <p class="muted">Kamu Putih, lawan Axac yang bertahan sekuatnya. Tidak masuk statistik.</p>
    <div id="daftar">${AKHIR.map(([judul, teks, bidak], i) => `<button type="button" class="card akhir" data-i="${i}"><i class="ico">${piece({ color: 'w', type: bidak })}</i><span><b>${judul}</b><small>${teks}</small></span></button>`).join('')}</div>`;
  $('#daftar').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const [judul, , , fen] = AKHIR[b.dataset.i];
    sessionStorage.removeItem('ax-start');
    sessionStorage.setItem('ax-fen', fen);
    sessionStorage.setItem('ax-bot', JSON.stringify({ name: judul, elo: 0, color: 'w', minutes: 0, latihan: true }));
    location.hash = '#/lawan';
  };
}
