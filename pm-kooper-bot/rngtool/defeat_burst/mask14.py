import os
import json, numpy as np, sys
from PIL import Image
def binary_dilation(m, iterations=1):
    for i in range(iterations):
        n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; m = n
    return m
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); sys.path.insert(0, '.')
import fit2
X, Y = fit2.build(1)
def feat(x, y, z): return np.array([1, x, y, z, x*z, y*z, z*z, x*y, x*x, y*y])
Z = np.array([feat(*r[1:]) for r in X]); co = np.linalg.lstsq(Z, Y, rcond=None)[0]
CORE = len(sys.argv) > 2
F0, F1, DIL = 146, 157, int(sys.argv[1]) if len(sys.argv) > 1 else 3
masks = []
for f in range(F0, F1 + 1):
    a = np.asarray(Image.open('b14/f%03d.png' % f).convert('RGB')).astype(int)
    b = np.asarray(Image.open('bg/f%03d.png' % f).convert('RGB')).astype(int)
    m = (np.abs(a - b).sum(-1) > 60)
    if CORE: m &= (a[..., 0] > 160) & (a[..., 1] > 160) & (a[..., 2] < 140)
    m = binary_dilation(m, iterations=DIL); masks.append(m)
masks = np.array(masks, dtype=np.uint8)
masks.tofile('mask14.bin'); json.dump({'co': co.tolist(), 'F0': F0, 'F1': F1, 'H': masks.shape[1], 'W': masks.shape[2]}, open('mask14.json', 'w'))
open('coef.h','w').write('static const double CX[10] = {%s}, CY[10] = {%s};\n' % (','.join(repr(float(v)) for v in co[:, 0]), ','.join(repr(float(v)) for v in co[:, 1])))
print(masks.shape, 'mask fraction in ROI', masks[:, 150:330, 150:400].mean())
# true seed check
from fit1 import star, sim
from rngsim import rand_int
s = int(json.load(open('b14/seeds.json'))[143], 16); hit = tot = 0
for k in range(14):
    if 143 + k == 156: s, _ = rand_int(s, 100)
    s, side, b_, c_, vx, vz = star(s); s, _ = rand_int(s, 1)
    tr = sim(vx, vz, 40)
    for f in range(F0, F1 + 1):
        t = f - 143 - k - 1
        if t < 2: continue
        x, y, z = tr[t]; sx, sy = feat(x, y, z) @ co
        tot += 1; hit += masks[f - F0, int(round(sy)), int(round(sx))]
print('true seed: %d / %d predicted star centres on star pixels' % (hit, tot))
# core sample points (4x4 cells with >= 3 yellow star pixels) for solve14's "every star pixel explained" test -> pts.h
pts = []
for i, f in enumerate(range(F0, F1 + 1)):
    a = np.asarray(Image.open('b14/f%03d.png' % f).convert('RGB')).astype(int)
    b = np.asarray(Image.open('bg/f%03d.png' % f).convert('RGB')).astype(int)
    m = (np.abs(a - b).sum(-1) > 60) & (a[..., 0] > 160) & (a[..., 1] > 160) & (a[..., 2] < 140)
    m[340:] = False; m[:120] = False
    for cy in range(0, m.shape[0], 4):
        for cx in range(0, m.shape[1], 4):
            c = m[cy:cy + 4, cx:cx + 4]
            if c.sum() >= 3:
                ys, xs = np.nonzero(c); pts.append((i, cx + xs.mean(), cy + ys.mean()))
open('pts.h', 'w').write('#define NPTS %d\nstatic const float PTS[NPTS][3] = {%s};\n' % (len(pts), ','.join('{%d,%.1f,%.1f}' % p for p in pts)))
