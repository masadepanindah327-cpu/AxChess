#!/usr/bin/env python3
"""Uji tiap warna papan terhadap tiap set bidak: berapa bagian bidak yang kontrasnya
cukup terhadap petak (garis tepi atau isi). Butuh playwright dan server di :8765."""
import json, re, sys
from playwright.sync_api import sync_playwright
css = open('style.css').read()
papan = {m[0]: (m[1], m[2]) for m in re.findall(r'body\[data-theme=([\w-]+)\]\{--light:(#[0-9a-f]{6});--dark:(#[0-9a-f]{6})', css)}
m = re.search(r':root\{[^}]*--light:(#\w{6});--dark:(#\w{6})', css); papan['kayu'] = (m[1], m[2])
themes = open('themes.js').read()
sets = re.findall(r"\['([\w-]+)',", themes.split('export const PAPAN')[0])
JS = """async ([sets, papan]) => {
  const lum = (r,g,b) => { const f = v => (v/=255) <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
  const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
  const sprite = new DOMParser().parseFromString(await (await fetch('assets/pieces.svg')).text(), 'image/svg+xml');
  const klasik = sym => { const s = document.createElementNS('http://www.w3.org/2000/svg','svg'); for (const a of sym.attributes) if (a.name !== 'id') s.setAttribute(a.name, a.value);
    s.setAttribute('viewBox', sym.getAttribute('viewBox') || '0 0 40 40'); s.setAttribute('width', 80); s.setAttribute('height', 80); s.innerHTML = sym.innerHTML; return new XMLSerializer().serializeToString(s); };
  const out = {};
  for (const set of sets) {
    const bidak = [];
    for (const c of 'wb') for (const p of 'KQRBNP') {
      const url = set === 'klasik' ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(klasik(sprite.getElementById(c+p.toLowerCase()))) : `assets/bidak/${set}/${c}${p}.svg`;
      const img = new Image(); img.src = url; await img.decode();
      const cv = new OffscreenCanvas(80,80), x = cv.getContext('2d'); x.drawImage(img,0,0,80,80);
      const d = x.getImageData(0,0,80,80).data, L = [];
      for (let i = 0; i < d.length; i += 4) if (d[i+3] > 200) L.push(lum(d[i],d[i+1],d[i+2]));
      bidak.push([c+p, L]);
    }
    for (const [nama, warna] of Object.entries(papan)) {
      let buruk = [1, ''];
      for (const w of warna) { const s = lum(...rgb(w));
        for (const [id, L] of bidak) { const n = L.filter(l => (Math.max(l,s)+.05)/(Math.min(l,s)+.05) >= 1.6).length / L.length; if (n < buruk[0]) buruk = [n, id + ' di ' + w]; } }
      (out[nama] ||= {})[set] = buruk;
    }
  }
  return out;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto('http://localhost:8765/privacy.html')
    hasil = g.evaluate(JS, [sets, papan]); b.close()
if '--json' in sys.argv:
    print(json.dumps(hasil))
else:
    for nama, r in hasil.items():
        set_, (n, di) = min(r.items(), key=lambda x: x[1][0])
        print(f'{nama:14} terburuk {n:.2f} ({set_} {di})')
