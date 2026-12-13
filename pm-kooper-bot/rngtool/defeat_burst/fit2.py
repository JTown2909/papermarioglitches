import os
import json, numpy as np, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); sys.path.insert(0, '.')
from fit1 import star, sim
det = json.load(open('det1.json'))
SPAWN = 143
def build(lag, F1=157):
    X, Y = [], []
    for sd, fr in det.items():
        s0 = int(json.load(open('s1_%s/seeds.json' % sd))[SPAWN], 16)
        _, side, b, c, vx, vz = star(s0); tr = sim(vx, vz, 40)
        for f, v in fr.items():
            f = int(f); t = f - SPAWN - lag
            if 146 <= f <= F1 and t >= 0:
                x, y, z = tr[t]; X.append([1, x, y, z]); Y.append(v[:2])
    return np.array(X), np.array(Y)
for lag in (0, 1, 2):
    X, Y = build(lag); co, res, *_ = np.linalg.lstsq(X, Y, rcond=None)
    r = Y - X @ co
    print('lag', lag, 'n', len(X), 'rms px (640x480) x %.2f y %.2f' % tuple(np.sqrt((r**2).mean(0))), 'coef sx:', np.round(co[:, 0], 3), 'sy:', np.round(co[:, 1], 3))
