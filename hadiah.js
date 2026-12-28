// Layar pohon streak dan toko.
import { dompet, siram, sudahSiram, pohon, beli, TOKO } from './koin.js';
import { maskot } from './musim.js';
import { play, confetti } from './fx.js';

export function hadiah({ $, settings, save, applySettings }) {
  $('#view').innerHTML = `<h1>Pohon dan toko</h1><p class="koin" id="saldo"></p>
    <div class="kebun"><div id="tree"></div><img src="${maskot()}" alt="" width="70" height="78"></div>
    <p id="streak" class="muted"></p><div class="row"><button id="siram"></button></div><p class="status" role="status"></p>
    <h2>Toko</h2><p class="muted">Koin didapat dari siram pohon, menang lawan bot, dan puzzle. Tidak bisa dibeli pakai uang.</p><div id="toko"></div>`;
  function gambar() {
    const d = dompet();
    $('#saldo').textContent = `${d.koin} koin`;
    $('#tree').innerHTML = pohon(d.streak);
    $('#streak').textContent = `Streak siram ${d.streak} hari. Pohon membesar di hari ke 3, 7, 14, dan 30.`;
    $('#siram').disabled = sudahSiram();
    $('#siram').textContent = sudahSiram() ? 'Sudah disiram, balik besok' : 'Siram pohon';
    $('#toko').replaceChildren(...TOKO.map(([id, nama, harga]) => {
      const el = document.createElement('div'), punya = d.punya.includes(id), pakai = settings.theme === id;
      el.className = 'mission barang';
      el.innerHTML = `<span class="contoh" data-papan="${id}" aria-hidden="true"></span><span><b></b><small></small></span><button type="button"></button>`;
      el.querySelector('b').textContent = nama;
      el.querySelector('small').textContent = punya ? 'Sudah punya' : `${harga} koin`;
      const b = el.querySelector('button');
      b.textContent = pakai ? 'Dipakai' : punya ? 'Pakai' : 'Beli';
      b.disabled = pakai || (!punya && d.koin < harga);
      b.onclick = () => {
        if (!punya) { if (!beli(id)) return; play('win', settings); confetti(settings); }
        settings.theme = id; save('ax-settings', settings); applySettings(); gambar();
      };
      return el;
    }));
  }
  $('#siram').onclick = () => {
    const dapat = siram();
    if (!dapat) return;
    play('correct', settings);
    gambar();
    $('#tree').classList.add('tumbuh');
    $('.status').textContent = `+${dapat} koin`;
  };
  gambar();
}
