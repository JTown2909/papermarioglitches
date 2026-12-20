#!/usr/bin/env python3
"""ChargeTime v333: Kolorado's jungle shout (US MSG 0x1000BC, jan_22) off a console clip -> per frame shake bits (fixture form).

usage: python3 -I encc_jungle_fit.py CLIP.mkv PAGE(1|2) OUTDIR
  Writes OUTDIR/frames/NNN.png (ffmpeg), OUTDIR/pageN_bits.txt (encc_jungle_search.c's input) and prints the bit counts.
  Then: gcc -O3 -fopenmp -o S encc_jungle_search.c && ./S OUTDIR/pageN_bits.txt 300

The glyph boxes are the runner's 12-20 09:16 clips' (1280x720 console capture at the default area): page 1 "Yaaaaaaargh!!" (13 glyphs, size
32), page 2 "Yeeeeek!" + "H---E---L---P... HELP!!" (8 + 22 glyphs, size 16). Each game frame shows on 2-3 pictures: a picture that differs
from the one before by < 0.35 grey levels is the same frame. A glyph's position = its dark-px centroid (weights 150 - grey); per glyph the
frames fall into two clusters ~3.2 capture px apart (one game px): the right / lower one is bit 1. A value within 0.9 px of the middle is
not used (-1)."""
import os, sys, subprocess
import numpy as np
import cv2

PAGES = {
    1: dict(lines=[(70, 160, [(435, 483), (494, 542), (553, 601), (612, 660), (670, 719), (729, 778), (788, 836), (847, 895), (906, 948),
                              (958, 1000), (1010, 1045), (1062, 1098), (1115, 1150)])]),
    2: dict(lines=[(36, 74, [(432, 457), (461, 483), (487, 509), (513, 535), (540, 562), (566, 588), (592, 614), (621, 640)]),
                   (75, 114, [(432, 457), (461, 487), (491, 516), (520, 545), (549, 575), (579, 605), (608, 634), (637, 663), (667, 693),
                              (696, 722), (726, 751), (755, 781), (785, 810), (814, 826), (830, 843), (846, 859), (883, 908), (912, 938),
                              (941, 967), (971, 996), (1004, 1022), (1030, 1048)])]),
}


def measure(paths, page):
    out, prev = [], None
    for p in paths:
        G = cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2GRAY).astype(np.float32)
        box = G[30:160, 420:1180]
        if box.mean() < 205:          # the bubble is closing (open: 212-223)
            break
        if prev is not None and np.abs(box - prev).mean() < 0.35:
            continue
        prev = box; xs, ys = [], []
        for (y0, y1, gl) in PAGES[page]['lines']:
            for (a, b) in gl:
                q = G[y0:y1, a - 3:b + 4]; w = np.clip(150 - q, 0, None); W = w.sum()
                yy, xx = np.mgrid[0:q.shape[0], 0:q.shape[1]]
                xs.append(float((w * xx).sum() / W + a - 3)); ys.append(float((w * yy).sum() / W + y0))
        out.append((xs, ys))
    return out


def two(v):
    lo, hi = v.min(), v.max()
    for _ in range(20):
        m = (lo + hi) / 2; a, b = v[v <= m], v[v > m]
        if not len(a) or not len(b):
            break
        lo, hi = a.mean(), b.mean()
    return lo, hi


def bits(V, margin=0.9):
    n, G = V.shape; B = -np.ones((n, G), int)
    for k in range(G):
        lo, hi = two(V[:, k]); m = (lo + hi) / 2; sep = hi - lo
        if not 2.2 < sep < 4.2:
            continue
        for j in range(n):
            if abs(V[j, k] - m) >= min(margin, sep * 0.3):
                B[j, k] = 1 if V[j, k] > m else 0
    return B


if __name__ == '__main__':
    clip, page, od = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    fd = os.path.join(od, 'frames'); os.makedirs(fd, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', clip, os.path.join(fd, '%03d.png')], check=True)
    paths = sorted(os.path.join(fd, f) for f in os.listdir(fd) if f.endswith('.png'))
    M = measure(paths, page)
    X = np.array([m[0] for m in M]); Y = np.array([m[1] for m in M])
    Bx, By = bits(X), bits(Y); n, G = Bx.shape
    A = np.zeros((n, 2 * G), int); A[:, 0::2] = Bx; A[:, 1::2] = By
    fn = os.path.join(od, 'page%d_bits.txt' % page)
    open(fn, 'w').write('%d %d\n' % (G, n) + '\n'.join(' '.join(map(str, r)) for r in A) + '\n')
    print(fn, 'frames', n, 'glyphs', G, 'bits known', int((A >= 0).sum()), 'of', A.size)
