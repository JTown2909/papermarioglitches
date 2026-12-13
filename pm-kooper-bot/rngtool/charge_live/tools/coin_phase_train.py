"""v284: the coin pictures' templates for shared/coin_phase.js (CPH_TB64), learned from console clips.
The runner's coin box (x .8399 y .0657 w .0412 h .0732 of a 1280x720 capture) is area-scaled to the coin detector's 32x32, then to 16x16
(2x2 means); the 15:13 Blooper clip's hand-labelled pictures (capture frames 131-227: a normal spin, then a shine spin) give the first
templates, then two rounds over every clip keep each picture whose best NCC (12x12 centre, colour mean and gain removed, +-1 shift) is
over 0.97 with a 0.004 lead, and average them. Prints the 10 x 12x12x3 uint8 templates (the centre of the 16x16) as base64.
usage: python3 charge_live/tools/coin_phase_train.py CLIP.mkv [CLIP.mkv ...]   (the first: the 15:13 clip 4e22ea12-2026-12-12_15-13-01.mkv)"""
import subprocess, sys, base64, numpy as np
from PIL import Image
BX, BY, BS = 1075.07, 47.28, 52.7
LAB = [(131,136,0),(137,142,1),(143,148,4),(149,154,5),(155,160,6),(161,166,7),(167,172,8),(173,179,9),(180,185,0),(186,189,1),(190,191,2),(192,193,3),(194,197,4),(198,203,5),(204,209,6),(210,215,7),(216,221,8),(222,227,9)]
def frames(path):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE); n = 1280 * 720 * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: return
        im = Image.fromarray(np.frombuffer(b, np.uint8).reshape(720, 1280, 3))
        yield np.asarray(im.resize((32, 32), Image.BOX, box=(BX, BY, BX + BS, BY + BS))).astype(np.float32)
def g16(d): return d.reshape(16, 2, 16, 2, 3).mean(axis=(1, 3))
def norm(x): x = x - x.mean(axis=(0, 1), keepdims=True); return x / (np.sqrt((x * x).sum()) + 1e-6)
def gold(d):
    r, g, b = d[..., 0], d[..., 1], d[..., 2]; w = (r > 200) & (g > 200) & (b > 190)
    return ((~w) & (r > 140) & (g > 95) & (b < 120) & (r > b + 60) & (g > 0.6 * r)).mean()
def best(x, T):
    s = np.array([max((norm(x[oy:oy + 12, ox:ox + 12]) * norm(T[p][2:14, 2:14])).sum() for oy in range(1, 4) for ox in range(1, 4)) for p in range(10)]); return s
clips = [list(frames(c)) for c in sys.argv[1:]]
lab = {i: p for a, b, p in LAB for i in range(a, b + 1)}
T = np.array([np.mean([g16(clips[0][i]) for i, q in lab.items() if q == p], 0) for p in range(10)])
for it in range(2):
    acc = [[] for _ in range(10)]
    for C in clips:
        for d in C:
            if gold(d) <= 0.3: continue
            x = g16(d); s = best(x, T); o = np.argsort(-s)
            if s[o[0]] > 0.97 and s[o[0]] - s[o[1]] > 0.004: acc[o[0]].append(x)
    T = np.array([np.mean(v, 0) if v else T[p] for p, v in enumerate(acc)]); print('round', it, [len(v) for v in acc], file=sys.stderr)
print(base64.b64encode(np.clip(np.round(T[:, 2:14, 2:14, :]), 0, 255).astype(np.uint8).tobytes()).decode())
