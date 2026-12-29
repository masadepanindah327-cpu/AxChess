#!/usr/bin/env python3
"""Membuat semua efek suara dan suara suasana AxChess dari nol (tanpa rekaman orang lain).
Jalankan dari akar proyek: python3 tools/buat_suara.py  (butuh numpy, scipy, ffmpeg)."""
import subprocess, numpy as np
from scipy import signal

SR = 44100
OUT = 'assets/suara'
rng = np.random.default_rng(7)

def t(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)

def mix(*parts):
    """parts: (mulai_detik, sinyal, keras)"""
    n = max(int(a * SR) + len(x) for a, x, g in parts)
    out = np.zeros(n)
    for a, x, g in parts:
        i = int(a * SR); out[i:i + len(x)] += x * g
    return out

def modes(freqs, decays, amps, d=.25, var=.04):
    x = t(d); out = np.zeros_like(x)
    for f, k, a in zip(freqs, decays, amps):
        out += a * np.sin(2 * np.pi * f * (1 + rng.uniform(-var, var)) * x + rng.uniform(0, 1)) * np.exp(-x / k)
    out[:40] *= np.linspace(0, 1, 40)
    return out

def click(d=.006, lo=1800, hi=9000):
    x = bp(noise(d * 3), lo, hi)
    return x * np.exp(-t(d * 3) / d)

def clack(pitch=1.0, hard=1.0):
    body = modes([190 * pitch, 440 * pitch, 980 * pitch, 2150 * pitch, 3600 * pitch], [.045, .028, .016, .008, .005], [.8, .55, .4, .28 * hard, .18 * hard])
    return mix((0, body, 1), (0, click(), .9 * hard))

def felt(d=.09):
    x = bp(noise(d), 500, 3500)
    return x * np.sin(np.linspace(0, np.pi, len(x))) ** 2

def room(x, wet=.14):
    ir = lp(noise(.22), 4500) * np.exp(-t(.22) / .05)
    tail = signal.fftconvolve(x, ir)
    tail *= np.max(np.abs(x)) / (np.max(np.abs(tail)) + 1e-9)
    out = tail * wet; out[:len(x)] += x
    return out

def bell(f, d=.9, k=.22):
    return modes([f, f * 2.76, f * 5.4], [k, k * .45, k * .2], [1, .35, .12], d, 0)

def save(name, x, peak=.85, kbps=96):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    ch = 1 if x.ndim == 1 else x.shape[1]
    if ch == 1: x[-220:] *= np.linspace(1, 0, 220)
    raw = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-b:a', f'{kbps}k', f'{OUT}/{name}.mp3'], input=raw, check=True)

# Empat ketukan berbeda supaya langkah tidak terdengar seperti diulang.
for i, p in enumerate([1.0, .92, 1.07, .97]):
    save(f'move{i+1}', room(mix((0, felt(.06), .12), (.045, clack(p), 1))), .8)
for i, p in enumerate([1.0, .93, 1.06]):
    save(f'capture{i+1}', room(mix((0, clack(1.45 * p, 1.4), .8), (.038, clack(.8 * p), 1), (.105, clack(1.7 * p, .7), .25), (.15, clack(1.9 * p, .5), .12))), .92)
save('castle', room(mix((0, felt(.1), .2), (.07, clack(1), 1), (.17, felt(.07), .15), (.22, clack(1.12), .9))), .85)
save('check', room(mix((0, clack(1.1, 1.3), .9), (.05, bell(880), .35), (.17, bell(1174.7), .4)), .2), .8)
save('promote', room(mix((0, clack(1), .8), *[(.06 + i * .085, bell(f), .4) for i, f in enumerate([523.3, 659.3, 784, 1046.5])]), .25), .8)
save('start', room(mix(*[(i * .07, clack(1.3 - i * .1, .8), .7) for i in range(4)], (.3, bell(587.3), .25), (.42, bell(880), .25))), .8)
save('win', room(mix(*[(a, bell(f, 1.4, .4), g) for a, f, g in [(0, 523.3, .5), (.13, 659.3, .5), (.26, 784, .5), (.42, 1046.5, .7), (.42, 523.3, .4), (.42, 659.3, .3)]]), .3), .82)
save('lose', room(mix(*[(a, bell(f, 1.2, .35), .6) for a, f in [(0, 440), (.22, 349.2), (.46, 261.6)]]), .3), .75)
save('draw', room(mix((0, bell(440), .6), (.24, bell(440), .5)), .25), .7)
save('select', mix((0, clack(2.1, .5), .5), (0, felt(.05), .25)), .4)
save('tap', mix((0, modes([1500, 2900], [.008, .004], [1, .4], .04), 1), (0, click(.002), .3)), .35)
save('tick', mix((0, modes([1150, 2500, 4100], [.012, .007, .004], [1, .6, .3], .07), 1)), .6)
save('correct', room(mix((0, bell(784, .7, .16), .6), (.09, bell(1174.7, .8, .2), .6)), .2), .75)
save('streak', room(mix(*[(i * .07, bell(f, .8, .18), .5) for i, f in enumerate([523.3, 659.3, 784, 1046.5, 1318.5])]), .25), .8)
save('wrong', room(mix((0, clack(.55, .4), 1), (.11, clack(.45, .3), .8))), .7)
save('illegal', mix((0, clack(.5, .2), 1)), .5)

# ---- Suasana: stereo, 80 detik, disambung mulus ----
PANJANG, SILANG = 80, 4

def loop(make, name):
    chans = []
    for _ in range(2):
        x = make(PANJANG + SILANG)
        n = SILANG * SR; f = np.linspace(0, 1, n)
        head = x[:n] * np.sqrt(f) + x[PANJANG * SR:PANJANG * SR + n] * np.sqrt(1 - f)
        chans.append(np.concatenate([head, x[n:PANJANG * SR]]))
    save(name, np.stack(chans, 1), .7, 128)

def sprinkle(d, per_sec, make, lo=.2, hi=1.0):
    out = np.zeros(int(SR * d))
    for _ in range(int(d * per_sec)):
        x = make(); i = rng.integers(0, len(out) - len(x))
        out[i:i + len(x)] += x * rng.uniform(lo, hi)
    return out

def slow(d, rate):
    """Gelombang acak pelan 0..1."""
    pts = rng.uniform(0, 1, int(d * rate) + 3)
    return np.interp(np.linspace(0, len(pts) - 1, int(SR * d)), np.arange(len(pts)), pts)

def drop():
    f = rng.uniform(1200, 5200); x = t(.03)
    return np.sin(2 * np.pi * f * x * (1 + 4 * x)) * np.exp(-x / rng.uniform(.002, .007))

def rain(d):
    bed = bp(noise(d), 350, 7000, 1) * (.75 + .25 * slow(d, .2))
    return bed * .22 + sprinkle(d, 90, drop, .02, .22) + lp(noise(d), 300) * .25

def crackle():
    x = click(rng.uniform(.0008, .004), 900, 8000)
    return x * rng.uniform(.2, 1) ** 2

def fire(d):
    roar = lp(noise(d), 220, 3) * (.5 + .5 * slow(d, 3))
    hiss = bp(noise(d), 2500, 6000) * slow(d, 1.5) ** 3
    return roar * 1.1 + hiss * .05 + sprinkle(d, 9, crackle, .1, .9) + sprinkle(d, .5, lambda: click(.009, 300, 2500), .5, 1.2)

def chirp():
    f = rng.uniform(4100, 4700); x = t(.022)
    one = np.sin(2 * np.pi * f * x) * np.sin(np.pi * x / .022) ** 2
    return mix(*[(i * .033, one, 1) for i in range(int(rng.integers(3, 6)))])

def night(d):
    wind = lp(noise(d), 500) * (.3 + .7 * slow(d, .15))
    return wind * .35 + sprinkle(d, 3.2, chirp, .02, .12)

def waves(d):
    x = t(d)
    swell = (.5 - .5 * np.cos(2 * np.pi * x / 8 + rng.uniform(0, .6))) ** 2.2
    return lp(noise(d), 900) * (.12 + swell) + hp(noise(d), 2500) * np.roll(swell, int(1.1 * SR)) ** 2 * .16

for make, name in [(rain, 'hujan'), (fire, 'perapian'), (night, 'malam'), (waves, 'ombak')]:
    loop(make, name)
print('selesai')
