#!/usr/bin/env python3
"""Wideo (mp4) z postacią -> wycięte tło -> WebM VP9 z przezroczystością.
Użycie: animacja.py wejscie.mp4 wyjscie.webm [fps] [wysokosc]
"""
import os, sys, subprocess, tempfile, glob
from PIL import Image
from rembg import remove, new_session

src, dst = sys.argv[1], sys.argv[2]
fps = sys.argv[3] if len(sys.argv) > 3 else '15'
h = int(sys.argv[4]) if len(sys.argv) > 4 else 480
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={fps},scale=-2:{h}',
                f'{tmp}/f%04d.png'], check=True)
sess = new_session('isnet-general-use')
frames = sorted(glob.glob(f'{tmp}/f*.png'))
for i, f in enumerate(frames):
    im = Image.open(f).convert('RGB')
    out = remove(im, session=sess)
    out.save(f.replace('/f', '/a'))
    if i % 20 == 0:
        print(i, '/', len(frames), flush=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', fps, '-i', f'{tmp}/a%04d.png',
                '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '34',
                '-deadline', 'good', '-cpu-used', '4', '-auto-alt-ref', '0', dst], check=True)
# Safari nie obsługuje alfy w VP9: animowany WebP (10 kl./s, 320 px) jako zapas
webp = dst[:-5] + '.webp'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', fps, '-i', f'{tmp}/a%04d.png',
                '-vf', 'fps=10,scale=-2:320', '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', '55',
                '-loop', '0', '-compression_level', '5', webp], check=True)
print('ok', dst, os.path.getsize(dst), webp, os.path.getsize(webp))
