#!/usr/bin/env python3
"""Set bidak asli AxChess (digambar sendiri): Pasukan Topi, Neon, Permen, Piksel.
Jalankan dari akar proyek: python3 tools/buat_bidak.py"""
import os

def simpan(set_, nama, isi, defs=''):
    os.makedirs(f'assets/bidak/{set_}', exist_ok=True)
    with open(f'assets/bidak/{set_}/{nama}.svg', 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{defs}{isi}</svg>')

ALAS = 'M22 93h56v-9q0-3-4-3H26q-4 0-4 3z'
BENTUK = {
    'P': ['M50 22a15 15 0 1 1 0 30a15 15 0 1 1 0-30z', 'M37 50h26q-2 4-6 6q3 16 15 25H28q12-9 15-25q-4-2-6-6z', ALAS],
    'R': ['M24 18h13v9h8v-9h10v9h8v-9h13v22l-8 7H32l-8-7z', 'M33 47h34l5 34H28z', ALAS],
    'N': ['M37 13l9 9q29 2 30 33q1 13-4 26H32q2-15 17-28q-6 4-14 3q-4 9-13 6q-6-6 0-14l15-22z', ALAS],
    'B': ['M50 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12z', 'M50 18q22 16 22 33q0 12-10 18H38q-10-6-10-18q0-17 22-33z', 'M36 69h28l6 12H30z', ALAS],
    'Q': ['M18 30l15 20l3-31l14 29l14-29l3 31l15-20l-9 45H27z', 'M18 20a6 6 0 1 1 0 12a6 6 0 1 1 0-12z', 'M36 9a6 6 0 1 1 0 12a6 6 0 1 1 0-12z', 'M64 9a6 6 0 1 1 0 12a6 6 0 1 1 0-12z', 'M82 20a6 6 0 1 1 0 12a6 6 0 1 1 0-12z', 'M28 75h44v6H28z', ALAS],
    'K': ['M45 4h10v9h9v10h-9v10H45V23h-9V13h9z', 'M50 34q10-12 23-6q14 10 1 29L68 75H32L26 57Q13 38 27 28q13-6 23 6z', 'M30 75h40v6H30z', ALAS],
}
GARIS = {'B': 'M50 27v20M40 37h20', 'N': 'M45 33a3 3 0 1 0 .1 0'}

for w, tim in (('w', 0), ('b', 1)):
    for h, jalur in BENTUK.items():
        d = ''.join(jalur)
        # Neon: tubuh gelap, tepi menyala.
        warna = ['#4df3ff', '#ff4fd8'][tim]
        inti = ['#0b3a44', '#3d0c38'][tim]
        g = f'<path d="{GARIS[h]}" fill="none" stroke="{warna}" stroke-width="4" stroke-linecap="round"/>' if h in GARIS else ''
        simpan('neon', w + h, ''.join(f'<path d="{p}" fill="none" stroke="{warna}" stroke-width="9" stroke-opacity=".28" stroke-linejoin="round"/>' for p in jalur) + ''.join(f'<path d="{p}" fill="{inti}" stroke="{warna}" stroke-width="3.5" stroke-linejoin="round"/>' for p in jalur) + g)
        # Permen: gradasi mengkilap.
        atas, bawah, tepi = [('#fffdf3', '#ffc46b', '#8a4b12'), ('#b98bff', '#4a1d8c', '#1d0840')][tim]
        g = f'<path d="{GARIS[h]}" fill="none" stroke="{tepi}" stroke-width="4" stroke-linecap="round"/>' if h in GARIS else ''
        simpan('permen', w + h, ''.join(f'<path d="{p}" fill="url(#g)" stroke="{tepi}" stroke-width="3.5" stroke-linejoin="round"/>' for p in jalur) + g + '<ellipse cx="42" cy="56" rx="4" ry="11" fill="#fff" opacity=".55" transform="rotate(18 42 56)"/><circle cx="46" cy="40" r="2.6" fill="#fff" opacity=".8"/>',
               f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{atas}"/><stop offset="1" stop-color="{bawah}"/></linearGradient></defs>')

# ---- Set bertema, masing-masing punya papan pasangan ----
TENGAH = {'P': (50, 37), 'R': (50, 60), 'N': (56, 58), 'B': (50, 52), 'Q': (50, 60), 'K': (50, 52)}
def salju(c):
    return ''.join(f'<path d="M0-9V9M-8-4.5L8 4.5M-8 4.5L8-4.5" stroke="{c}" stroke-width="2.4" stroke-linecap="round" transform="rotate({a})"/>' for a in (0,))
def bintang(c):
    return f'<path d="M0-10L2.6-3 10-3 4 2 6 9.5 0 5-6 9.5-4 2-10-3-2.6-3z" fill="{c}"/>'
def permata(c):
    return f'<path d="M0-9L8 0 0 10-8 0z" fill="{c}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><path d="M-4-1L0-5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'
def bunga(c):
    return ''.join(f'<ellipse cx="0" cy="-5.5" rx="3.6" ry="5" fill="{c}" transform="rotate({a})"/>' for a in range(0, 360, 72)) + '<circle r="2.8" fill="#ffd34d"/>'
def api(c):
    return f'<path d="M0-11q9 8 7 15q-2 6-7 6t-7-6q-1-6 4-9q0 4 3 5q-2-6 0-11z" fill="{c}"/><path d="M0 0q4 3 3 6q-1 3-3 3t-3-3q0-3 3-6z" fill="#ffe27a"/>'
def ombak(c):
    return ''.join(f'<path d="M-10 {y}q5-5 10 0t10 0" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round"/>' for y in (-3, 4))

# nama: (putih, hitam) = (atas, bawah, tepi, warna motif), motif
TEMA = {
    'natal': ([('#ffffff', '#d5e6ee', '#1f4d3a', '#c8283a'), ('#2f8f63', '#0d4430', '#06241a', '#ffd34d')], salju),
    'pesta': ([('#fff7df', '#f2c96d', '#4a2c6f', '#d63a8a'), ('#43386e', '#161233', '#05040f', '#5be7ff')], bintang),
    'sultan': ([('#fff3b0', '#d79a1e', '#5a3900', '#c2183c'), ('#4a4a52', '#0e0e12', '#d7a93c', '#ffd34d')], permata),
    'bunga': ([('#fffafc', '#ffc2d4', '#8c3355', '#ff6f9c'), ('#9a4a7d', '#4b1c43', '#22081f', '#ffb7ce')], bunga),
    'bara': ([('#fff1c9', '#ff9d3c', '#7a2a07', '#e0431b'), ('#5a2a22', '#1c0b09', '#ff7a2f', '#ff6a1f')], api),
    'karang': ([('#efffff', '#8fdcd6', '#0c5563', '#167d8c'), ('#1f6f87', '#082d44', '#021521', '#7ff0e0')], ombak),
}
for set_, (warna, motif) in TEMA.items():
    for w, (atas, bawah, tepi, corak) in zip('wb', warna):
        for h, jalur in BENTUK.items():
            x, y = TENGAH[h]
            kecil = .75 if h == 'P' else 1
            g = f'<path d="{GARIS[h]}" fill="none" stroke="{tepi}" stroke-width="4" stroke-linecap="round"/>' if h == 'N' else ''
            isi = ''.join(f'<path d="{p}" fill="url(#g)" stroke="{tepi}" stroke-width="3.5" stroke-linejoin="round"/>' for p in jalur) + g
            isi += f'<g transform="translate({x} {y}) scale({kecil})">{motif(corak)}</g>'
            isi += f'<path d="M27 86h46" stroke="{corak}" stroke-width="3" stroke-linecap="round"/>'
            if set_ == 'natal' and h in 'PRNB':
                tx, ty = {'P': (50, 24), 'R': (48, 18), 'N': (38, 17), 'B': (50, 14)}[h]
                isi += f'<g transform="translate({tx} {ty})"><path d="M-13 3q3-17 17-17q7 1 9 9l-6 1q-2-4-5-2l5 9z" fill="#d22f3f" stroke="#5a0d16" stroke-width="2" stroke-linejoin="round"/><rect x="-15" y="0" width="27" height="7" rx="3.5" fill="#fff" stroke="#8aa" stroke-width="1.2"/><circle cx="12" cy="-4" r="4.5" fill="#fff" stroke="#8aa" stroke-width="1.2"/></g>'
            simpan(set_, w + h, isi, f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{atas}"/><stop offset="1" stop-color="{bawah}"/></linearGradient></defs>')

# ---- Piksel 16x16 ----
PIKSEL = {
    'P': ['', '', '', '......XX', '.....XXXX', '.....XXXX', '......XX', '....XXXXXX', '......XX', '.....XXXX', '.....XXXX', '....XXXXXX', '...XXXXXXXX', '...XXXXXXXX'],
    'R': ['', '', '...XX.XX.XX', '...XX.XX.XX', '...XXXXXXXX', '....XXXXXX', '.....XXXX', '.....XXXX', '.....XXXX', '.....XXXX', '....XXXXXX', '...XXXXXXXX', '..XXXXXXXXXX', '..XXXXXXXXXX'],
    'N': ['', '.....X', '.....XXXX', '....XXXXXX', '...XX.XXXXX', '..XXXXXXXXXX', '..XXXXXXXXXX', '..XXX..XXXXX', '......XXXXX', '.....XXXXXX', '....XXXXXXX', '...XXXXXXXXX', '..XXXXXXXXXXX', '..XXXXXXXXXXX'],
    'B': ['.......X', '......XXX', '.......X', '......XXX', '.....XX.XX', '....XXX.XXX', '....XX...XX', '....XXX.XXX', '.....XXXXX', '......XXX', '.....XXXXX', '...XXXXXXXXX', '..XXXXXXXXXXX', '..XXXXXXXXXXX'],
    'Q': ['', '..X...XX...X', '.XXX..XX..XXX', '..X..XXXX..X', '..XX.XXXX.XX', '..XXXXXXXXXX', '...XXXXXXXX', '...XXXXXXXX', '....XXXXXX', '....XXXXXX', '....XXXXXX', '...XXXXXXXX', '..XXXXXXXXXX', '..XXXXXXXXXX'],
    'K': ['.......XX', '......XXXX', '.......XX', '..XXX..XX..XXX', '.XXXXX.XX.XXXXX', '.XXXXXXXXXXXXXX', '.XXXXXXXXXXXXXX', '..XXXXXXXXXXXX', '...XXXXXXXXXX', '....XXXXXXXX', '....XXXXXXXX', '...XXXXXXXXXX', '..XXXXXXXXXXXX', '..XXXXXXXXXXXX'],
}
for w, tim in (('w', 0), ('b', 1)):
    isi, bayang, tepi = [('#fff4d6', '#d9b36a', '#2b1d10'), ('#4a3f5c', '#2a2238', '#f2e9ff')][tim]
    for h, baris in PIKSEL.items():
        titik = {(x, y + 1) for y, b in enumerate(baris) for x, c in enumerate(b) if c == 'X'}
        # Geser ke tengah kisi 18x18.
        lebar = max(x for x, _ in titik) + min(x for x, _ in titik) + 1
        titik = {(x + (18 - lebar) // 2, y + 1) for x, y in titik}
        luar = {(x + dx, y + dy) for x, y in titik for dx in (-1, 0, 1) for dy in (-1, 0, 1)} - titik
        kotak = lambda s, warna: ''.join(f'<path d="M{x} {y}h1v1h-1z" fill="{warna}" stroke="{warna}" stroke-width=".04"/>' for x, y in sorted(s))
        teduh = {(x, y) for x, y in titik if (x + 1, y) not in titik or y >= 14}
        os.makedirs('assets/bidak/piksel', exist_ok=True)
        with open(f'assets/bidak/piksel/{w}{h}.svg', 'w') as f:
            f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" shape-rendering="crispEdges">{kotak(luar, tepi)}{kotak(titik - teduh, isi)}{kotak(teduh, bayang)}</svg>')

# ---- Pasukan Topi: maskot AxChess dengan penutup kepala tiap jabatan ----
for w, tim in (('w', 0), ('b', 1)):
    kulit, teduh, garis, topi, pita, mata = [('#fff6e2', '#e3d0a8', '#4a2e18', '#c62f3b', '#fff1d6', '#2a1a14'), ('#7a5a45', '#4a3326', '#140c08', '#2456a6', '#ffd34d', '#fff6e2')][tim]
    s = f'stroke="{garis}" stroke-width="3" stroke-linejoin="round"'
    badan = f'<ellipse cx="38" cy="90" rx="10" ry="6" fill="{teduh}" {s}/><ellipse cx="62" cy="90" rx="10" ry="6" fill="{teduh}" {s}/><path d="M32 89q-2-25 18-25t18 25q-18 6-36 0z" fill="{teduh}" {s}/>'
    kepala = f'<ellipse cx="50" cy="52" rx="28" ry="24" fill="{kulit}" {s}/>'
    muka = f'<ellipse cx="40" cy="52" rx="4" ry="5.5" fill="{mata}"/><ellipse cx="60" cy="52" rx="4" ry="5.5" fill="{mata}"/><ellipse cx="31" cy="62" rx="5" ry="3" fill="#f28b95"/><ellipse cx="69" cy="62" rx="5" ry="3" fill="#f28b95"/><path d="M45 62q5 6 10 0z" fill="{garis}"/>'
    emas = '#ffca3a'
    hias = {
        'P': ('', f'<ellipse cx="50" cy="33" rx="34" ry="7" fill="{topi}" {s}/><path d="M32 33q0-24 18-24t18 24q-18 6-36 0z" fill="{topi}" {s}/><path d="M33 27q17 6 34 0v6q-17 6-34 0z" fill="{pita}"/>'),
        'R': ('', f'<path d="M22 40V8h12v9h10V8h12v9h10V8h12v32q-28-8-56 0z" fill="#b9bfc9" {s}/><path d="M24 30q26-7 52 0" fill="none" {s}/><path d="M36 22h8M58 22h8" {s}/>'),
        'N': (f'<path d="M25 46L16 6l26 26zM75 46L84 6L58 32z" fill="{topi}" {s}/><path d="M24 30l-2-13l10 13zM76 30l2-13l-10 13z" fill="{pita}"/>', f'<path d="M44 30q-4-20 6-24q10 6 6 24l-6 8z" fill="{garis}" {s}/><ellipse cx="50" cy="68" rx="15" ry="9" fill="{teduh}" {s}/><circle cx="45" cy="68" r="2" fill="{garis}"/><circle cx="55" cy="68" r="2" fill="{garis}"/>'),
        'B': ('', f'<path d="M50 3q23 19 18 35q-18-7-36 0q-5-16 18-35z" fill="{topi}" {s}/><path d="M50 14v18M42 23h16" stroke="{pita}" stroke-width="5" stroke-linecap="round"/>'),
        'Q': ('', f'<path d="M24 36L17 9l17 13L50 2l16 20l17-13l-7 27q-26-8-52 0z" fill="{emas}" {s}/><circle cx="17" cy="9" r="4.5" fill="#ff5fa2" {s}/><circle cx="50" cy="5" r="4.5" fill="#ff5fa2" {s}/><circle cx="83" cy="9" r="4.5" fill="#ff5fa2" {s}/><circle cx="50" cy="27" r="5" fill="{topi}" {s}/>'),
        'K': ('', f'<path d="M25 37l-4-21q14 12 16 0q13 9 26 0q2 12 16 0l-4 21q-25-8-50 0z" fill="{emas}" {s}/><path d="M46 1h8v6h7v7h-7v8h-8v-8h-7V7h7z" fill="{emas}" {s}/><path d="M27 31q23-7 46 0" fill="none" stroke="{topi}" stroke-width="5"/>'),
    }
    for h, (belakang, depan) in hias.items():
        # Kuda bermoncong, jadi tanpa mulut biasa.
        wajah = muka.split('<ellipse cx="31"')[0] if h == 'N' else muka
        kecil = ' transform="translate(5 9) scale(.9)"' if h == 'P' else ''
        simpan('topi', w + h, f'<g{kecil}>{belakang}{badan}{kepala}{wajah}{depan}</g>')
# ---- Set VIP: Drip The Rich (kacamata hitam dan kalung emas) dan Berlian ----
KACA = {'P': (50, 36), 'R': (50, 44), 'N': (52, 37), 'B': (50, 44), 'Q': (50, 56), 'K': (50, 50)}
for set_, warna in (('drip', [('#fffdf4', '#e7d6ac', '#2a1c04'), ('#3b3b44', '#0b0b0f', '#f0c24b')]),
                    ('berlian', [('#ffffff', '#b9e6ff', '#0b3a5c'), ('#6a3fb5', '#1c0d45', '#c9a6ff')])):
    for w, (atas, bawah, tepi) in zip('wb', warna):
        for h, jalur in BENTUK.items():
            x, y = KACA[h]
            isi = ''.join(f'<path d="{p}" fill="url(#g)" stroke="{tepi}" stroke-width="3.5" stroke-linejoin="round"/>' for p in jalur)
            if set_ == 'drip':
                isi += f'<g transform="translate({x} {y})"><path d="M-19-5h38v3l-3 1q-1 9-8 9t-7-9h-2q0 9-7 9t-8-9l-3-1z" fill="#111" stroke="#f0c24b" stroke-width="1.6" stroke-linejoin="round"/><path d="M-13-2l-3 4M6-2l-3 4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>'
                isi += '<path d="M31 70q19 20 38 0" fill="none" stroke="#7a5200" stroke-width="7" stroke-linecap="round"/><path d="M31 70q19 20 38 0" fill="none" stroke="#ffd34d" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 5.5"/><circle cx="50" cy="83" r="7" fill="#ffd34d" stroke="#7a5200" stroke-width="1.8"/><path d="M47 80h6M50 78v10M47 86h6" stroke="#7a5200" stroke-width="1.6" fill="none"/>'
            else:
                g = f'<path d="{GARIS[h]}" fill="none" stroke="{tepi}" stroke-width="4" stroke-linecap="round"/>' if h == 'N' else ''
                kecil = .8 if h == 'P' else 1.1
                tx, ty = TENGAH[h]
                isi += g + f'<g transform="translate({tx} {ty}) scale({kecil})"><path d="M-10-4l5-6h10l5 6L0 11z" fill="#7fe3ff" stroke="#0b3a5c" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10-4h20M-5-10L-3-4 0 11 3-4 5-10" fill="none" stroke="#fff" stroke-width="1.1"/></g>'
                isi += f'<path d="M27 86h46" stroke="{tepi}" stroke-width="3" stroke-linecap="round"/>'
            simpan(set_, w + h, isi, f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{atas}"/><stop offset="1" stop-color="{bawah}"/></linearGradient></defs>')
print('selesai')
