"""ChargeTime v307 (research): banner layout from a console clip + its seed watch: glyph boxes (bright components on the static banner's mean), per frame glyph
offsets against the mean, and the watch's shake bits (the seed after the frame, 46 draws back) -> fit check.
usage: python3 -I ban_lay.py FRAMEDIR PREFIX SEEDS.csv V0 V1 OUT.json [NG] [REGION x0,y0,x1,y1]"""
import sys, json, csv
import numpy as np
from PIL import Image
D, P, SC, V0, V1, OUT = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
NG = int(sys.argv[7]) if len(sys.argv) > 7 else 23
X0, Y0, X1, Y1 = [int(v) for v in (sys.argv[8] if len(sys.argv) > 8 else '440,225,1150,290').split(',')]
M = 0xFFFFFFFF; MUL = 0x5D588B65
INV = pow(MUL, -1, 1 << 32)
adv = lambda s: (s * MUL + 1) & M
back = lambda s: ((s - 1) * INV) & M
DIV = M // 10001
def bitsN(s, n):
    b = []
    for i in range(n):
        while True:
            s = adv(s); v = s // DIV
            if v <= 10000: break
        b.append(v & 1)
    return b, s
seeds = {int(r['frame']): r['seed'] for r in csv.DictReader(open(SC))}
def gray(v):
    im = np.asarray(Image.open('%s/%s%04d.png' % (D, P, v)).convert('RGB')).astype(np.float32)
    return (im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) / 256
G = {v: gray(v)[Y0:Y1, X0:X1] for v in range(V0, V1 + 1)}
import os
INVERT = os.environ.get('INV') == '1'
if INVERT: G = {v: 255 - g for v, g in G.items()}
REF = int(os.environ.get('REF', '0'))
mean = G[REF] if REF else np.mean([G[v] for v in G], axis=0)
# glyph columns: bright (text) pixels
mask = mean > np.percentile(mean, float(os.environ.get('PCT', '92')))
col = mask.sum(0) > 0
runs = []; s = None
for i, c in enumerate(col):
    if c and s is None: s = i
    if not c and s is not None: runs.append([s, i - 1]); s = None
if s is not None: runs.append([s, len(col) - 1])
# merge runs closer than 3 px (dots, thin strokes)
mr = []
for r in runs:
    if mr and r[0] - mr[-1][1] <= 3: mr[-1][1] = r[1]
    else: mr.append(r)
mr = [r for r in mr if r[1] - r[0] >= 2]
print('runs', len(mr), mr)
rows = np.where(mask.sum(1) > 0)[0]; ry0, ry1 = int(rows.min()), int(rows.max())
boxes = [[r[0] - 2, ry0 - 2, r[1] - r[0] + 5, ry1 - ry0 + 5] for r in mr]
json.dump(dict(region=[X0, Y0, X1 - X0, Y1 - Y0], boxes=boxes), open(OUT, 'w'))
def ncc(a, b):
    a = a - a.mean(); b = b - b.mean(); d = np.sqrt((a * a).sum() * (b * b).sum()); return float((a * b).sum() / d) if d > 0 else 0
def offs(g, box, R=6):
    x, y, w, h = box; t = mean[y:y + h, x:x + w]; best = (-2, 0, 0); S = {}
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if y + dy < 0 or x + dx < 0 or y + dy + h > g.shape[0] or x + dx + w > g.shape[1]: continue
            c = ncc(t, g[y + dy:y + dy + h, x + dx:x + dx + w]); S[(dx, dy)] = c
            if c > best[0]: best = (c, dx, dy)
    c, bx, by = best
    def sub(a, b0, b1):
        if a in S and b1 in S: d = S[a] - 2 * S[b0] + S[b1]; return 0.5 * (S[a] - S[b1]) / d if d < 0 else 0
        return 0
    fx = bx + sub((bx - 1, by), (bx, by), (bx + 1, by)); fy = by + sub((bx, by - 1), (bx, by), (bx, by + 1))
    return c, fx, fy
res = []
for v in range(V0, V1 + 1):
    if seeds.get(v, '?') == '?': continue
    s_after = int(seeds[v], 16); b, _ = bitsN(back_n := (lambda s, n: [s := back(s) for _ in range(n)][-1])(s_after, 2 * NG), 2 * NG)
    o = [offs(G[v], bx) for bx in boxes[:NG]]
    res.append((v, b, o))
# fit: per frame, offset_x = 3.03 * bit + c
for lag in (0,):
    errs = []
    for v, b, o in res:
        if len(o) < NG: continue
        dx = np.array([q[1] for q in o]); dy = np.array([q[2] for q in o]); bx = np.array(b[0::2][:len(o)]); by = np.array(b[1::2][:len(o)])
        cx = np.median(dx - 3 * bx); cy = np.median(dy - 3 * by)
        if os.environ.get('SHOW'): print(v, np.round(dx - 3 * bx - cx, 1).tolist(), np.round([q[0] for q in o], 2).tolist())
        ex = np.abs(dx - 3 * bx - cx); ey = np.abs(dy - 3 * by - cy)
        errs.append((v, round(float(cx), 2), round(float(cy), 2), int((ex > 1.5).sum() + (ey > 1.5).sum()), round(float(min(q[0] for q in o)), 2)))
    print('frames', len(errs)); print(errs)
