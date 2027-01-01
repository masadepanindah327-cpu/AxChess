// Toko: paket VIP, papan, dan pohon streak (disiram otomatis).
import { dompet, pohon, beli, TOKO } from './koin.js';
import { PAKET, gayaSaya, simpanGayaLokal, punyaPaket, avatar, namaBergaya, lapisanEfek } from './gaya.js';
import { request, session, stored } from './auth.js';
import { setPieces } from './themes.js';
import { maskot } from './musim.js';
import { play, confetti } from './fx.js';

export function hadiah({ $, settings, save, applySettings }) {
  $('#view').innerHTML = `<h1>Toko</h1><p class="koin" id="saldo"></p>
    <p class="muted">Koin didapat dari menang lawan bot, puzzle, misi, dan pohon streak. Tidak bisa dibeli pakai uang.</p>
    <h2>Paket VIP</h2><p class="muted">Satu paket berisi bingkai, efek nama, dan efek profil. Berlian dan Drip The Rich juga membawa set bidak dan papannya.</p><div id="paket" class="paket"></div>
    <p class="status" role="status"></p>
    <h2>Papan</h2><div id="toko"></div>
    <h2>Pohon streak</h2><div class="kebun"><div id="tree"></div><img src="${maskot()}" alt="" width="70" height="78"></div><p id="streak" class="muted"></p>`;

  // Hiasan dikirim ke server kalau pakai akun Google, supaya pemain lain ikut melihat.
  async function pakai(p) {
    const gaya = { ...gayaSaya(), bingkai: p.id, nama: p.id, efek: p.id };
    simpanGayaLokal(gaya);
    if (p.papan) {
      Object.assign(settings, { bidak: p.set, theme: p.papan });
      save('ax-settings', settings);
      setPieces(p.set);
    }
    applySettings();
    const say = t => { if ($('#paket')) $('.status').textContent = t; };
    say(`${p.nama} dipakai.`);
    const s = stored();
    if (!s || s.user.is_anonymous) return;
    try { await request('/rest/v1/rpc/simpan_gaya', { token: (await session())?.access_token, body: { data: gaya } }); }
    catch (e) { say(`${p.nama} dipakai di HP ini, tapi gagal ke server: ${e.message}`); }
  }

  function gambar() {
    const d = dompet();
    $('#saldo').textContent = `${d.koin} koin`;
    $('#tree').innerHTML = pohon(d.streak);
    $('#streak').textContent = `Disiram otomatis tiap kamu buka AxChess. Streak ${d.streak} hari, pohon membesar di hari ke 3, 7, 14, dan 30.`;
    const dipakai = gayaSaya().bingkai;
    $('#paket').replaceChildren(...PAKET.map(p => {
      const el = document.createElement('div'), punya = punyaPaket(p.id), contoh = { avatar: `${p.set}-wK`, bingkai: p.id, nama: p.id, efek: p.id };
      el.className = 'vip';
      const teks = document.createElement('div'), b = Object.assign(document.createElement('button'), { type: 'button' });
      teks.append(namaBergaya(p.nama, contoh), Object.assign(document.createElement('small'), { textContent: `${punya ? 'Sudah punya' : `${p.harga} koin`}${p.papan ? ', termasuk bidak dan papan' : ''}` }));
      b.textContent = dipakai === p.id ? 'Dipakai' : punya ? 'Pakai' : 'Beli';
      b.disabled = dipakai === p.id || (!punya && d.koin < p.harga);
      b.onclick = () => {
        if (!punya) {
          if (!confirm(`Beli ${p.nama} seharga ${p.harga} koin?`) || !beli(`vip-${p.id}`)) return;
          play('win', settings);
          confetti(settings);
        }
        pakai(p);
        gambar();
      };
      el.append(avatar(contoh, 52), teks, b, lapisanEfek(contoh));
      return el;
    }));
    $('#toko').replaceChildren(...TOKO.map(([id, nama, harga]) => {
      const el = document.createElement('div'), punya = d.punya.includes(id), terpakai = settings.theme === id;
      el.className = 'mission barang';
      el.innerHTML = `<span class="contoh" data-papan="${id}" aria-hidden="true"></span><span><b></b><small></small></span><button type="button"></button>`;
      el.querySelector('b').textContent = nama;
      el.querySelector('small').textContent = punya ? 'Sudah punya' : `${harga} koin`;
      const b = el.querySelector('button');
      b.textContent = terpakai ? 'Dipakai' : punya ? 'Pakai' : 'Beli';
      b.disabled = terpakai || (!punya && d.koin < harga);
      b.onclick = () => {
        if (!punya) { if (!beli(id)) return; play('win', settings); confetti(settings); }
        settings.theme = id; save('ax-settings', settings); applySettings(); gambar();
      };
      return el;
    }));
  }
  gambar();
}
