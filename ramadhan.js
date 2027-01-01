// Hitung mundur Ramadhan. Tanggalnya perkiraan sampai sidang isbat; admin bisa menggesernya dari server.
const AWAL = '2027-02-08';
const SAH = /^\d{4}-\d{2}-\d{2}$/;

export function tanggalRamadhan() {
  let simpan = '';
  try { simpan = localStorage.getItem('ax-ramadhan') || ''; } catch { /* diblokir */ }
  return SAH.test(simpan) ? simpan : AWAL;
}
export function simpanRamadhan(tgl) {
  if (!SAH.test(tgl || '')) return;
  try { localStorage.setItem('ax-ramadhan', tgl); } catch { /* diblokir */ }
}

// Sebelum 1 Ramadhan: hitung mundur. Selama puasa: hari ke berapa. Seminggu pertama Syawal: ucapan.
export function ramadhan(now = new Date(), tgl = tanggalRamadhan()) {
  const [th, bln, hr] = tgl.split('-').map(Number);
  const hari = n => new Date(th, bln - 1, hr + n), mulai = hari(0);
  const tulis = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  if (now < mulai) {
    const s = Math.floor((mulai - now) / 1000);
    return { judul: 'Menuju Ramadhan', sisa: [[Math.floor(s / 86400), 'hari'], [Math.floor(s / 3600) % 24, 'jam'], [Math.floor(s / 60) % 60, 'menit'], [s % 60, 'detik']], catatan: `Perkiraan 1 Ramadhan ${tulis(mulai)}, menunggu sidang isbat.` };
  }
  if (now < hari(29)) {
    const ke = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - mulai) / 86400000) + 1;
    return { judul: `Ramadhan hari ke-${ke}`, sisa: [], catatan: 'Selamat menjalankan ibadah puasa.' };
  }
  if (now < hari(36)) return { judul: 'Selamat Idul Fitri', sisa: [], catatan: 'Mohon maaf lahir dan batin.' };
  return null;
}

// Untuk tema dan misi: '' di luar masanya, 'menjelang' (7 hari sebelum), 'puasa', atau 'fitri'.
export function faseRamadhan(now = new Date(), tgl = tanggalRamadhan()) {
  const [th, bln, hr] = tgl.split('-').map(Number), hari = n => new Date(th, bln - 1, hr + n);
  return now < hari(-7) || now >= hari(36) ? '' : now < hari(0) ? 'menjelang' : now < hari(29) ? 'puasa' : 'fitri';
}

export const kartuRamadhan = info => info ? `<b>${info.judul}</b>${info.sisa.length ? `<div class="waktu">${info.sisa.map(([n, t]) => `<span><b>${n}</b> ${t}</span>`).join('')}</div>` : ''}<small>${info.catatan}</small>` : '';
