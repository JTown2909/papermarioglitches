import os
import sys, json, math, glob, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from rngsim import rand_int
from PIL import Image
D = os.getcwd() + '/'   # run from the folder that holds the s1_*/ renders
SPAWN = 143
def star(s):
    s, a = rand_int(s, 10000); s, b = rand_int(s, 60); s, c = rand_int(s, 2000)
    ang = (90 if a < 5000 else -90) + b - 30; v = c / 1000 + 1.5
    return s, a < 5000, b, c, v * math.sin(math.radians(ang)), -v * math.cos(math.radians(ang))
def sim(vx, vz, n=20):
    x = y = z = 0.0; vy = 15.0; out = [(0, 0, 0)]
    for i in range(n):
        vy -= 1.6; vy = max(vy, -16); x += vx; y += vy; z += vz; out.append((x, y, z))
    return out
def detect(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (r > 150) & (g > 150) & (b < 120)
    m[:120] = False; m[340:] = False; m[:, :110] = False; m[:, 430:] = False
    ys, xs = np.nonzero(m)
    if len(xs) < 4: return None
    return xs.mean(), ys.mean(), len(xs)
rows = []
for d in sorted(glob.glob(D + 's1_*')):
    sd = json.load(open(d + '/seeds.json'))
    s0 = int(sd[SPAWN], 16)
    _, side, b, c, vx, vz = star(s0)
    tr = sim(vx, vz)
    for f in range(SPAWN, 166):
        det = detect('%s/f%03d.png' % (d, f))
        if det: rows.append((d[-8:], f, side, b, c, vx, vz, det))
    print(d[-8:], 'side', side, 'r60', b, 'r2000', c, 'vx %.2f vz %.2f' % (vx, vz), 'det frames', [f for (dd, f, *_r) in rows if dd == d[-8:]][:3], '..', len([1 for r in rows if r[0] == d[-8:]]))
json.dump([[r[0], r[1], r[2], r[3], r[4], r[5], r[6], list(r[7])] for r in rows], open(D + 'fit1_rows.json', 'w'))
