"""Short reads (1-4 frames) of a shaking line with a learnt layout: each glyph's bit in each frame is absolute, from its
position against a layout reference whose bits are known. For lines on screen only briefly (B held: Jr. Troopa's
"マリオっ 見つけたゼーーーーーっっっ" is complete for one frame, printing the frame before and clipped by the closing bubble
after), where shake_read.py's relative method resolves too little.
Layout: shake_read.py over a long hold of the same line (OUT.json: glyph_boxes, and frame 0's absolute bits), plus that
capture's reference frame. A glyph counts as drawn in a frame when its patch matches (zero-mean NCC >= THR; contrast-free, so
the closing bubble's fade does not matter) - msg_draw skips glyphs the closing bubble clips, and a page still printing draws
only the glyphs printed so far: "F j k0 n" (a contiguous range) or "D j k,k,.." (a list: on a page of several lines the
closing bubble clips the start of every line) for shake_search2. Glyphs missed at the end of a frame's list only move draws
into the gap; one missed or added before the end breaks the read, so use frames whose scores separate clearly.
CLIP=draw: glyphs hidden by the closing bubble are still drawn (they take their 2 draws; seen on Duplighost 002B, whose bubble
shrinks around the text) -> "F j 0 k1+1" with constraints on the visible glyphs only. Default CLIP=skip (Jr. 005A page 2:
the glyphs clipped off the left are not drawn).
MOVE=N: the text box itself moves (a battle camera still panning, a closing bubble that drifts): each frame's common offset
is found first (the whole line against the layout, +-N capture px), then each glyph around it; the bits come from the
glyphs' positions relative to each other (the common offset = the lowest glyph position per axis, i.e. a glyph with bit 0;
wrong only if every visible glyph has bit 1 on an axis).
usage: layout_read.py CAPDIR F0 F1 LAYOUT.json LAYOUTCAPDIR LAYOUTREF [PX=3.0] [R=8] [THR=0.8]
prints the shake_search2 constraint string (frames j = 0.. for F0..F1) and per frame the drawn range and match scores."""
import sys, json, os
import numpy as np
from PIL import Image
D, F0, F1, LJ, LD, LREF = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), json.load(open(sys.argv[4])), sys.argv[5], int(sys.argv[6])
PX = float(sys.argv[7]) if len(sys.argv) > 7 else 3.0
R = int(sys.argv[8]) if len(sys.argv) > 8 else 8
THR = float(sys.argv[9]) if len(sys.argv) > 9 else 0.8
load = lambda d, i: np.asarray(Image.open('%s/c%03d.png' % (d, i)).convert('L')).astype(float)
ref = load(LD, LREF); boxes = LJ['glyph_boxes']; NG = len(boxes)
assert LJ['frames'][0] == LREF, 'LAYOUTREF must be the first frame of the layout read'
rb = {}
for c in LJ['constraints'].split('; '):
    if c.startswith('R'): continue
    j, k, a, b = map(int, c.split())
    if j == 0: rb[(k, a)] = b
assert len(rb) == 2 * NG, 'the layout reference frame must have every bit resolved'


def ncc(a, b):
    a = a - a.mean(); b = b - b.mean(); d = np.sqrt((a * a).sum() * (b * b).sum())
    return (a * b).sum() / d if d else 0


def sub(c, i):
    if 0 < i < len(c) - 1:
        den = c[i - 1] - 2 * c[i] + c[i + 1]
        if den < 0: return i + 0.5 * (c[i - 1] - c[i + 1]) / den
    return float(i)


MOVE = int(os.environ.get('MOVE', '0'))
UX0, UY0, UX1, UY1 = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)


def common(im):
    """the line's offset against the layout (coarse step 3, then 1)"""
    t = ref[UY0:UY1, UX0:UX1]; best = (-2, 0, 0)
    for st, cy, cx, rr in ((3, 0, 0, MOVE), (1, None, None, 3)):
        if cy is None: cy, cx = best[1], best[2]
        for gy in range(cy - rr, cy + rr + 1, st):
            for gx in range(cx - rr, cx + rr + 1, st):
                if UY0 + gy < 0 or UX0 + gx < 0: continue
                v = ncc(t, im[UY0 + gy:UY1 + gy, UX0 + gx:UX1 + gx]); best = max(best, (v, gy, gx))
    return best[1], best[2]


cons, info = [], []
for j, f in enumerate(range(F0, F1 + 1)):
    im = load(D, f); vis = []; bits = {}; sc = []; raw = {}
    gy, gx = common(im) if MOVE else (0, 0)
    for k, (x0, y0, x1, y1) in enumerate(boxes):
        m = 2; t = ref[y0 - m:y1 + m, x0 - m:x1 + m]; S = np.full((2 * R + 1, 2 * R + 1), -1.0)
        for dy in range(-R, R + 1):
            for dx in range(-R, R + 1):
                S[dy + R, dx + R] = ncc(t, im[y0 - m + dy + gy:y1 + m + dy + gy, x0 - m + dx + gx:x1 + m + dx + gx])
        iy, ix = np.unravel_index(np.argmax(S), S.shape)
        dy, dx = sub(S[:, ix], iy) - R, sub(S[iy, :], ix) - R; sc.append(round(float(S[iy, ix]), 2))
        if S[iy, ix] < THR: continue
        raw[k] = (dx - PX * rb[(k, 0)], dy - PX * rb[(k, 1)])       # position of the glyph's bit-0 place against the layout
    if MOVE and raw:
        ox, oy = min(v[0] for v in raw.values()), min(v[1] for v in raw.values())
    else: ox = oy = 0
    for k, (rx, ry) in sorted(raw.items()):
        bx, by = round((rx - ox) / PX), round((ry - oy) / PX)
        if bx in (0, 1) and by in (0, 1): vis.append(k); bits[k] = (bx, by)
    if not vis: info.append((f, None, sc)); continue
    k0, k1 = min(vis), max(vis)
    if os.environ.get('CLIP') == 'draw': cons.append('F %d 0 %d' % (j, k1 + 1))
    elif vis != list(range(k0, k1 + 1)): cons.append('D %d %s' % (j, ','.join(map(str, vis))))   # a closing bubble clips each line's start
    else: cons.append('F %d %d %d' % (j, k0, k1 - k0 + 1))
    for k in vis:
        for a in (0, 1): cons.append('%d %d %d %d' % (j, k, a, bits[k][a]))
    info.append((f, (k0, k1), sc))
for f, r, sc in info: print('# frame', f, 'drawn', r, 'ncc', sc, file=sys.stderr)
print('; '.join(cons))
