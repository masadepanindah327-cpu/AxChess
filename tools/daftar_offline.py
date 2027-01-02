#!/usr/bin/env python3
"""Tulis daftar berkas paket offline beserta ukurannya. Jalankan ulang kalau isi assets berubah."""
import glob, json, os
files = sorted(f for p in ['assets/pz/*.json', 'assets/musik/*.mp3', 'assets/suara/**/*.mp3', 'assets/bidak/**/*', 'assets/papan/*.jpg', 'assets/bendera/*'] for f in glob.glob(p, recursive=True) if os.path.isfile(f))
json.dump([[f, os.path.getsize(f)] for f in files], open('assets/offline.json', 'w'), separators=(',', ':'))
print(len(files), 'berkas,', round(sum(map(os.path.getsize, files)) / 1e6, 1), 'MB')
