"""Decode every frame's fp seed watch (gRandSeed 0x800743F0, 8 hex digits) independently, then chain frames by RNG distance.
Step 1: ffmpeg -i REC.mkv -vf "crop=270:26:872:692,format=gray" -f rawvideo crop.raw   (1280x720 capture, watch bottom right)
Step 2: python3 seedwatch_follow.py crop.raw 270 26 1 26 23 <frame> <seed read by eye at that frame> follow.json   (glyph templates)
Step 3: python3 seedwatch_decode.py crop.raw 270 26 out.json follow.json   -> {frame: [seed, steps since the previous decoded frame, frames]}
(12-07 16:01 NB run: 50182 of 56086 frames decoded, all chained; the page's 12 Charge locks all on the decoded stream, 0-22 steps)
Cells: x = 1 + 26*i, width 23, glyph pixels > 170. Templates are bootstrapped from the stream-following reads in seeds.json (first 9000 frames)."""
import sys, json, numpy as np
raw, W, H, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
A = np.memmap(raw, dtype=np.uint8, mode='r').reshape(-1, H, W); N = A.shape[0]
boot = json.load(open(sys.argv[5]))
def cells(fr): im = (A[fr] > 170).astype(np.float32); return np.stack([im[:, 1 + 26 * i: 1 + 26 * i + 23] for i in range(2, 10)])
T = np.zeros((16, H, 23), np.float32); C = np.zeros(16)
for f in range(3600, 12600, 3):
    v = boot.get(str(f), [None, None])
    if not v[0] or v[1] == -1: continue
    s = int(v[0], 16); c = cells(f)
    for i in range(8): d = (s >> (28 - 4 * i)) & 15; T[d] += c[i]; C[d] += 1
T /= C[:, None, None]
Tf = T.reshape(16, -1)
dec = np.zeros(N, np.int64); marg = np.zeros(N, np.float32); worst = np.zeros(N, np.float32)
for fr in range(N):
    c = cells(fr).reshape(8, -1)
    D = np.abs(c[:, None, :] - Tf[None]).mean(2)          # 8 x 16
    o = np.argsort(D, 1); b = D[np.arange(8), o[:, 0]]; b2 = D[np.arange(8), o[:, 1]]
    s = 0
    for i in range(8): s = (s << 4) | int(o[i, 0])
    dec[fr] = s; marg[fr] = float((b2 - b).min()); worst[fr] = float(b.max())
MUL = 0x5D588B65; K = 1 << 18
AK = np.empty(K, np.uint64); CK = np.empty(K, np.uint64); a, c_ = 1, 0
for j in range(K): AK[j] = a; CK[j] = c_; a = (a * MUL) & 0xFFFFFFFF; c_ = (c_ * MUL + 1) & 0xFFFFFFFF
def dist(x, y):
    st = (AK * np.uint64(x) + CK) & np.uint64(0xFFFFFFFF); w = np.flatnonzero(st == np.uint64(y))
    return int(w[0]) if len(w) else None
good = [fr for fr in range(N) if marg[fr] > 0.04 and worst[fr] < 0.2]
res = {}; prev = None
for fr in good:
    s = int(dec[fr])
    if prev is None: res[fr] = [hex(s), None]; prev = (fr, s); continue
    if s == prev[1]: res[fr] = [hex(s), 0]; prev = (fr, s); continue
    d = dist(prev[1], s)
    if d is not None: res[fr] = [hex(s), d, fr - prev[0]]; prev = (fr, s)
    else: res[fr] = [hex(s), None, fr - prev[0]]; prev = (fr, s)
json.dump({str(k): v for k, v in res.items()}, open(out, 'w'))
print('frames', N, 'confident', len(good), 'chained', sum(1 for v in res.values() if v[1] is not None), 'breaks', sum(1 for v in res.values() if v[1] is None))
