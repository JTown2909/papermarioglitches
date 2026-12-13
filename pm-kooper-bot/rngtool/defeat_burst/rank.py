import os
import sys, re, numpy as np, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from rngsim import rand_int
import math
co = np.array([[float(v) for v in re.findall(r'\{(.*?)\}', open('coef.h').read())[i].split(',')] for i in (0, 1)])
P = np.array([[float(v) for v in t.split(',')] for t in re.findall(r'\{([0-9.,-]+)\}', open('pts.h').read().split('PTS[NPTS][3] = ')[1])])
FL = int(sys.argv[2]) if len(sys.argv) > 2 else 157
def pred(s, nst=14):
    out = []
    for k in range(nst):
        if k == 13: s, _ = rand_int(s, 100)
        s, a = rand_int(s, 10000); s, b = rand_int(s, 60); s, c = rand_int(s, 2000); s, _ = rand_int(s, 1)
        ang = (90 if a < 5000 else -90) + b - 30; v = c / 1000 + 1.5
        vx, vz = v * math.sin(math.radians(ang)), -v * math.cos(math.radians(ang))
        x = y = z = 0; vy = 15.0
        for t in range(0, 157 - 143 - k):
            f = 143 + k + 1 + t
            if t > 0: vy -= 1.6; x += vx; y += vy; z += vz
            if 146 <= f <= FL:
                ft = np.array([1, x, y, z, x*z, y*z, z*z, x*y, x*x, y*y]); out.append((f - 146, *(co @ ft)))
    return np.array(out)
def score(s):
    Q = pred(s); fw = []; bw = []
    for fi in range(0, FL - 146 + 1):
        q = Q[Q[:, 0] == fi][:, 1:]; p = P[P[:, 0] == fi][:, 1:]
        if len(q) == 0 or len(p) == 0: continue
        d = np.sqrt(((q[:, None, :] - p[None, :, :]) ** 2).sum(-1))
        fw += list(d.min(1)); bw += list(d.min(0))
    return np.mean(fw) + np.mean(bw)
cs = [int(l.split()[1], 16) for l in open(sys.argv[1]) if l.startswith('cand')]
sc = sorted((score(s), s) for s in cs)
for v, s in sc[:6]: print('%08x %.2f' % (s, v))
print('true rank', [s for v, s in sc].index(0x42596419) + 1, 'of', len(sc))
