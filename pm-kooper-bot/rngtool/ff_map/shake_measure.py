"""Measure the 6 shaking characters of Blooper's intro message ("ゲッソーッ!") in a 60 fps capture: per char and frame, the
(dx, dy) shift against a reference frame by zero-mean normalized cross-correlation (+-R capture px, parabolic sub-pixel).
usage: shake_measure.py FRAMEDIR REF FRAME[,..] [BOXES]   frames are FRAMEDIR/c%03d.png (full 1280x720 frames)
BOXES default: the 12-12 16:38 clip's char boxes (x0,x1) with rows 65..182."""
import sys, json
import numpy as np
from PIL import Image
D, REF, FR = sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3].split(',')]
BOX = [(470, 574), (576, 662), (664, 768), (770, 876), (878, 962), (972, 1044)]
Y0, Y1, R = 65, 183, 9


def load(i): return np.asarray(Image.open('%s/c%03d.png' % (D, i)).convert('L')).astype(float)


def ncc(a, b):
    a = a - a.mean(); b = b - b.mean(); n = np.sqrt((a * a).sum() * (b * b).sum())
    return (a * b).sum() / n if n else 0


def sub(c, i):
    if 0 < i < len(c) - 1:
        den = c[i - 1] - 2 * c[i] + c[i + 1]
        if den < 0: return i + 0.5 * (c[i - 1] - c[i + 1]) / den
    return float(i)


ref = load(REF); out = {}
for f in FR:
    im = load(f); row = []
    for x0, x1 in BOX:
        t = ref[Y0:Y1, x0:x1]
        S = np.full((2 * R + 1, 2 * R + 1), -1.0)
        for dy in range(-R, R + 1):
            for dx in range(-R, R + 1):
                S[dy + R, dx + R] = ncc(t, im[Y0 + dy:Y1 + dy, x0 + dx:x1 + dx])
        iy, ix = np.unravel_index(np.argmax(S), S.shape)
        row.append(dict(dx=round(sub(S[iy], ix) - R, 2), dy=round(sub(S[:, ix], iy) - R, 2), score=round(float(S[iy, ix]), 3)))
    out[f] = row
    print(f, ' '.join('(%+5.2f,%+5.2f %.2f)' % (r['dx'], r['dy'], r['score']) for r in row))
json.dump(out, open('%s/shake_meas_ref%d.json' % (D, REF), 'w'), indent=1)
