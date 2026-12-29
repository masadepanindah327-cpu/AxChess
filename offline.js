// Paket offline: simpan puzzle, lagu, suara, dan set bidak di perangkat.
const CACHE = 'axchess-offline';
const mb = byte => `${(byte / 1e6).toFixed(0)} MB`;

export async function unduhan(el) {
  if (!('caches' in window)) return;
  el.innerHTML = '<p class="muted" role="status">Memeriksa paket offline...</p>';
  const status = el.querySelector('p');
  let daftar, cache, ada;
  try {
    daftar = await (await fetch('assets/offline.json')).json();
    cache = await caches.open(CACHE);
    ada = new Set((await cache.keys()).map(r => r.url));
  } catch { status.textContent = 'Paket offline tidak bisa dimuat. Cek internet.'; return; }
  const total = daftar.reduce((a, [, n]) => a + n, 0);
  const kurang = () => daftar.filter(([f]) => !ada.has(new URL(f, location.href).href));
  const tombol = document.createElement('button'), bar = document.createElement('progress');
  tombol.type = 'button'; bar.max = total; bar.hidden = true;
  el.append(bar, tombol);
  const tulis = () => {
    const sisa = kurang().reduce((a, [, n]) => a + n, 0);
    bar.value = total - sisa;
    status.textContent = sisa ? `Paket offline: simpan semua puzzle, lagu, suara, dan set bidak di perangkat.` : `Paket offline tersimpan (${mb(total)}).`;
    tombol.textContent = sisa ? `Unduh ${mb(sisa)}` : 'Hapus paket offline';
  };
  tombol.onclick = async () => {
    tombol.disabled = true;
    const antre = kurang();
    if (!antre.length) {
      await caches.delete(CACHE);
      cache = await caches.open(CACHE); ada = new Set();
    } else {
      bar.hidden = false;
      try {
        for (const [f, n] of antre) {
          await cache.add(f);
          ada.add(new URL(f, location.href).href);
          bar.value += n;
          status.textContent = `Mengunduh ${mb(bar.value)} dari ${mb(total)}...`;
          if (!el.isConnected) return; // pindah layar: lanjutkan nanti dari sisanya
        }
        navigator.storage?.persist?.();
      } catch {
        tombol.disabled = false;
        status.textContent = 'Unduhan terhenti. Cek internet dan ruang penyimpanan, lalu lanjutkan.';
        tombol.textContent = 'Lanjutkan';
        return;
      }
    }
    tombol.disabled = false;
    tulis();
  };
  tulis();
}
