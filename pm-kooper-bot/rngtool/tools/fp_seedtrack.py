"""v257: read the fp gRandSeed watch (hex, leading zeros dropped, left-aligned) off every video frame by following the LCG stream.
usage: python3 fp_seedtrack.py watch.raw W H out.npy F:SEED [F:SEED ...]   (labelled frames: glyph templates + anchors)
watch.raw: gray frames of the digits only, W x H each, the 8 digit cells 26 px apart from x 0, e.g. for a 1280x720 recording with the
watch at the bottom right (12-07 runs): ffmpeg -i REC.mkv -vf "crop=208:28:925:692,format=gray" -f rawvideo watch.raw
Label ~12 frames by eye (all 16 glyphs between them). Each frame's seed: the candidate along the stream from the last read
(up to 512 steps, else 8192 per frame since) whose glyphs fit best; accepted under GOOD (right ~0.05-0.08, wrong 0.13+).
out.npy: [seeds (-1 = unread), score x 1000] per frame."""
import sys, numpy as np
raw, W, H, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
labs = [(int(a.split(':')[0]), int(a.split(':')[1], 16)) for a in sys.argv[5:]]
fr = np.memmap(raw, dtype=np.uint8, mode='r').reshape(-1, H, W)
N = fr.shape[0]; CW = 26; M = (1 << 32) - 1; KMAX = 1 << 16
A = np.zeros(KMAX + 1, dtype=np.uint64); C = np.zeros(KMAX + 1, dtype=np.uint64)
a, c = 1, 0
for k in range(KMAX + 1):
    A[k] = a; C[k] = c; a = (a * 0x5D588B65) & M; c = (c * 0x5D588B65 + 1) & M

def cells(i):
    f = fr[i]
    return np.stack([(f[:, d * CW:(d + 1) * CW] > 150).astype(np.float32) for d in range(8)])

def digits(s):     # displayed glyphs, left-aligned (leading zeros dropped), -1 = blank
    h = '%x' % s
    return [int(ch, 16) for ch in h] + [-1] * (8 - len(h))

T = {}
for f, s in labs:
    cl = cells(f)
    for d, g in enumerate(digits(s)):
        if g < 0: continue
        T.setdefault(g, [np.zeros_like(cl[0]), 0]); T[g][0] += cl[d]; T[g][1] += 1
missing = [g for g in range(16) if g not in T]
if missing: print('missing glyphs', missing)
TT = np.zeros((17, H, CW), np.float32)
for g in range(16): TT[g] = T[g][0] / T[g][1] if g in T else 0.5
TT[16] = 0       # blank cell

def distmat(cl):   # (8, 17): cell d vs glyph g (16 = blank)
    return np.abs(cl[:, None] - TT[None]).mean(axis=(2, 3))

NIB = np.arange(8, dtype=np.uint64)
def glyph_idx(cand):
    """(len, 8) displayed glyph per cell (16 = blank) for each candidate seed."""
    nib = ((cand[:, None] >> (np.uint64(28) - np.uint64(4) * NIB[None])) & np.uint64(15)).astype(np.int64)
    lead = np.zeros(len(cand), np.int64)       # number of leading zero nibbles (at most 7)
    for d in range(7):
        lead += np.all(nib[:, :d + 1] == 0, axis=1)
    idx = np.full(nib.shape, 16, np.int64)
    for d in range(8):
        src = d + lead
        ok = src < 8
        idx[ok, d] = nib[ok, np.minimum(src, 7)[ok]]
    return idx

def best(s, D, kmax):
    cand = (A[:kmax + 1] * np.uint64(s) + C[:kmax + 1]) & np.uint64(M)
    gi = glyph_idx(cand)
    sc = D[np.arange(8)[None, :], gi].mean(axis=1)
    k = int(np.argmin(sc)); return k, int(cand[k]), float(sc[k])

seeds = np.full(N, -1, dtype=np.int64); score = np.full(N, 9.0, np.float32)
GOOD = 0.11
labs.sort()
def track(f0, s0, stop):
    s, last = s0, f0; seeds[f0] = s0; score[f0] = 0; n = 0
    for i in range(f0 + 1, stop):
        D = distmat(cells(i))
        k, v, sc = best(s, D, 512)
        if sc > GOOD: k, v, sc = best(s, D, min(KMAX, 8192 * (i - last)))
        score[i] = sc
        if sc <= GOOD: seeds[i] = v; s = v; last = i; n += 1
    return n
# forward from each anchor to the next one (each anchor re-checked against the stream)
for j, (f, s) in enumerate(labs):
    stop = labs[j + 1][0] if j + 1 < len(labs) else N
    n = track(f, s, stop)
    print('anchor', f, hex(s), 'read', n, 'of', stop - f - 1, flush=True)
np.save(out, np.stack([seeds, (score * 1000).astype(np.int64)]))
