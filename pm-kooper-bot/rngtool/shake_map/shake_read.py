"""Read the shake bits of any shaking text from capture frames, without knowing the message's layout in advance.
1. Dark pixels (grey < THR) inside the text box BOX of the reference frame -> connected components (8-connected) -> pieces.
2. Each piece's shift in every frame against the reference: zero-mean NCC over +-R capture px, parabolic sub-pixel.
3. Pieces that move together in every frame (same shift sequence, x-adjacent on a line) are one glyph; glyphs are ordered by
   line (top first) then x: the draw order of msg_draw.c.
4. Shifts are converted to game pixels (PX capture px each); a glyph-axis whose relative shifts take values {-1,0} had bit 1
   in the reference, {0,+1} bit 0, all 0 = unresolved (kept as relative constraints).
Writes OUT.json: per frame and glyph the (dx, dy) in game px, absolute bits where resolved, and the constraint list for
shake_search2 ("j k a b" absolute bits; "j k a d" relative to frame 0 for unresolved axes).
usage: shake_read.py FRAMEDIR FIRST LAST OUT.json X0,Y0,X1,Y1 [PX=3.0] [THR=110] [R=8] [NONSHAKE=0] [LAYOUT.json]
  THR > 0: text darker than THR (speech bubbles); THR < 0: text brighter than -THR (white text on a dark box, e.g. First Strike).
  LAYOUT: a previous read's OUT.json of the same message (its glyph_boxes), needed for short reads (2-3 frames).
  NONSHAKE: number of leading glyphs that do not shake (dropped)."""
import sys, json, glob, os
import numpy as np
from PIL import Image


def label(mask):
    """8-connected components of a boolean mask -> list of (ys, xs) pixel arrays (no scipy needed)."""
    H, W = mask.shape; seen = np.zeros_like(mask, bool); comps = []
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; ys, xs = [], []
        while st:
            y, x = st.pop(); ys.append(y); xs.append(x)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; st.append((yy, xx))
        comps.append((np.array(ys), np.array(xs)))
    return comps
D, F0, F1, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
X0, Y0, X1, Y1 = [int(v) for v in sys.argv[5].split(',')]
PX = float(sys.argv[6]) if len(sys.argv) > 6 else 3.0
THR = float(sys.argv[7]) if len(sys.argv) > 7 else 110
R = int(sys.argv[8]) if len(sys.argv) > 8 else 8
NS = int(sys.argv[9]) if len(sys.argv) > 9 else 0
LAYOUT = json.load(open(sys.argv[10]))['glyph_boxes'] if len(sys.argv) > 10 else None


def load(i): return np.asarray(Image.open('%s/c%03d.png' % (D, i)).convert('L')).astype(float)


frames = list(range(F0, F1 + 1)); ref = load(F0)
pieces = []
for ys, xs in label(ref[Y0:Y1, X0:X1] < THR if THR > 0 else ref[Y0:Y1, X0:X1] > -THR):
    if len(ys) < 6: continue
    pieces.append(dict(x0=int(xs.min()) + X0, x1=int(xs.max()) + 1 + X0, y0=int(ys.min()) + Y0, y1=int(ys.max()) + 1 + Y0, area=len(ys)))


def ncc(a, b):
    a = a - a.mean(); b = b - b.mean(); d = np.sqrt((a * a).sum() * (b * b).sum())
    return (a * b).sum() / d if d else 0


def sub(c, i):
    if 0 < i < len(c) - 1:
        den = c[i - 1] - 2 * c[i] + c[i + 1]
        if den < 0: return i + 0.5 * (c[i - 1] - c[i + 1]) / den
    return float(i)


def gshift(im):
    """the whole text box's vertical offset against the reference (a page scrolling away), capture px, integer"""
    t = ref[Y0:Y1, X0:X1]; best = (-2, 0)
    for dy in range(-SCR, 6):
        if Y0 + dy < 0: continue
        v = ncc(t, im[Y0 + dy:Y1 + dy, X0:X1]); best = max(best, (v, dy))
    return best[1]


def shift(im, p, gy=0):
    m = 3; y0, y1, x0, x1 = p['y0'] - m, p['y1'] + m, p['x0'] - m, p['x1'] + m
    y0 += gy; y1 += gy
    t = ref[y0:y1, x0:x1]; best = (-2, 0, 0); S = np.full((2 * R + 1, 2 * R + 1), -1.0)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            S[dy + R, dx + R] = ncc(t, im[y0 + dy:y1 + dy, x0 + dx:x1 + dx]) if y0 + dy >= 0 else -1
    iy, ix = np.unravel_index(np.argmax(S), S.shape)
    return sub(S[:, ix], iy) - R + gy, sub(S[iy, :], ix) - R, S[iy, ix]


SCR = int(os.environ.get('SCROLL', '0'))       # SCROLL=N: the page may scroll up to N capture px (B held: it scrolls away quickly)
meas = {}; scrolled = set()
for f in frames[1:]:
    im = load(f); meas[f] = []
    gy = gshift(im) if SCR else 0
    if abs(gy) > PX: scrolled.add(f)          # a scrolling frame: its y bits ride on the scroll offset -> x bits only
    for p in pieces:
        dy, dx, sc = shift(im, p, gy); meas[f].append((round(dx / PX), None if f in scrolled else round(dy / PX), dx, dy, sc))
# group pieces into glyphs: same rounded shift sequence and overlapping rows, x-adjacent
sig = [tuple((meas[f][i][0], meas[f][i][1]) for f in frames[1:]) for i in range(len(pieces))]
# pieces with the same shift sequence that overlap or nearly touch (gap < 6 game px; 2F random bits make two glyphs alike only by chance 2^-2F) are one glyph (union-find)
par = list(range(len(pieces)))


def find(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i


def near(p, q, gap):
    return p['x0'] - gap < q['x1'] and q['x0'] - gap < p['x1'] and p['y0'] - gap < q['y1'] and q['y0'] - gap < p['y1']


for i in range(len(pieces)):
    for j in range(i):
        if sig[i] == sig[j] and near(pieces[i], pieces[j], 6 * PX): par[find(i)] = find(j)
grp = {}
for i in range(len(pieces)): grp.setdefault(find(i), []).append(i)
glyphs = [g for g in grp.values() if sum(pieces[i]['area'] for i in g) >= 4 * PX * PX]
if LAYOUT:          # known layout (glyph boxes from a longer read of the same message): each piece goes to the box it overlaps most
    def ov(p, b): return max(0, min(p['x1'], b[2]) - max(p['x0'], b[0])) * max(0, min(p['y1'], b[3]) - max(p['y0'], b[1]))
    glyphs = [[] for b in LAYOUT]
    for i, p in enumerate(pieces):
        o = [ov(p, b) for b in LAYOUT]
        if max(o) > 0: glyphs[o.index(max(o))].append(i)
# lines: sort by vertical centre, a new line where the gap between consecutive centres exceeds 8 game px
cy = lambda g: (min(pieces[i]['y0'] for i in g) + max(pieces[i]['y1'] for i in g)) / 2
cx = lambda g: min(pieces[i]['x0'] for i in g)
glyphs.sort(key=cy) if not LAYOUT else None; lines = []
for g in glyphs:
    if LAYOUT: break
    if lines and cy(g) - cy(lines[-1][-1]) < 8 * PX: lines[-1].append(g)
    else: lines.append([g])
glyphs = [g for L in lines for g in sorted(L, key=cx)] if not LAYOUT else glyphs
glyphs = glyphs[NS:]
G = []
for g in glyphs:
    if not g: G.append(dict(pieces=[], rel={f: (9, 9) for f in frames[1:]}, bad=[0, 1])); continue
    g = sorted(g, key=lambda i: -pieces[i]['area'])      # the biggest piece speaks for the glyph
    rel = {f: sig[g[0]][k] for k, f in enumerate(frames[1:])}
    G.append(dict(pieces=[pieces[i] for i in g], rel=rel))
cons, absb = [], []
for k, g in enumerate(G):
    for a in (0, 1):
        fr_ok = [f for f in frames[1:] if g['rel'][f][a] is not None]
        vals = [0] + [g['rel'][f][a] for f in fr_ok]
        if min(vals) < -1 or max(vals) > 1 or (min(vals) == -1 and max(vals) == 1):
            g.setdefault('bad', []).append(a); continue
        if min(vals) == -1: base = 1
        elif max(vals) == 1: base = 0
        else: base = None
        for j, v in zip([0] + [frames.index(f) for f in fr_ok], vals):
            if base is not None: cons.append('%d %d %d %d' % (j, k, a, base + v))
            elif j: cons.append('R %d %d %d %d' % (j, k, a, v))
nabs = sum(1 for c in cons if not c.startswith('R'))
json.dump(dict(frames=frames, pieces=len(pieces), glyphs=len(G), glyph_boxes=[[min(p['x0'] for p in g['pieces']), min(p['y0'] for p in g['pieces']),
          max(p['x1'] for p in g['pieces']), max(p['y1'] for p in g['pieces'])] for g in G],
          bad=[(k, g['bad']) for k, g in enumerate(G) if 'bad' in g], constraints='; '.join(cons), n_abs=nabs, n_rel=len(cons) - nabs,
          worst_ncc=min(m[4] for f in meas for m in meas[f]),
          worst_frac=max(abs(m[2] / PX - m[0]) + (abs(m[3] / PX - m[1]) if m[1] is not None else 0) for f in meas for m in meas[f]),
          scrolled=sorted(scrolled)), open(OUT, 'w'), indent=1)
print('pieces', len(pieces), 'glyphs', len(G), 'abs bits', nabs, 'rel', len(cons) - nabs, 'bad', [(k, g['bad']) for k, g in enumerate(G) if 'bad' in g])
