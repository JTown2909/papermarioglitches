"""Stream-following reader for the fp gRandSeed watch (8 hex digits) from a raw gray crop stream.
usage: seedread.py crop.raw W H x0 pitch cw startFrame startSeedHex out.json [kmax]
"""
import sys, json, numpy as np
raw, W, H, x0, pitch, cw, f0, s0, out = sys.argv[1], *map(int, sys.argv[2:8]), int(sys.argv[8], 16), sys.argv[9]
KMAX = int(sys.argv[10]) if len(sys.argv) > 10 else 4000
A = np.memmap(raw, dtype=np.uint8, mode='r').reshape(-1, H, W)
N = A.shape[0]
MUL = 0x5D588B65
def cells(fr):
    im = (A[fr] > 170).astype(np.float32)
    return np.stack([im[:, x0 + pitch * i: x0 + pitch * i + cw] for i in range(2, 10)])   # 8 x H x cw
def digits(s):
    # fp prints the seed without leading zeros, left-aligned after "0x": cell i shows nibble i + z (z leading zeros), 16 = blank
    d = [(s >> (28 - 4 * i)) & 15 for i in range(8)]; z = 0
    while z < 7 and d[z] == 0: z += 1
    return d[z:] + [16] * z
T = {}; Tn = {}
def learn(c, s):
    for i, d in enumerate(digits(s)):
        if d == 16: continue
        if d in T: T[d] = T[d] * 0.9 + c[i] * 0.1
        else: T[d] = c[i].copy()
# stream table of next KMAX seeds
AK = np.empty(KMAX + 1, dtype=np.uint64); CK = np.empty(KMAX + 1, dtype=np.uint64); a, c_ = 1, 0
for j in range(KMAX + 1):
    AK[j] = a; CK[j] = c_; a = (a * MUL) & 0xFFFFFFFF; c_ = (c_ * MUL + 1) & 0xFFFFFFFF
def shown(st):
    nib = np.stack([((st >> np.uint64(28 - 4 * i)) & np.uint64(15)).astype(int) for i in range(8)])   # 8 x K+1
    z = np.zeros(nib.shape[1], dtype=int)
    for i in range(7): z += np.all(nib[:i + 1] == 0, axis=0)
    idx = np.arange(8)[:, None] + z[None, :]
    out = np.where(idx < 8, np.take_along_axis(nib, np.minimum(idx, 7), 0), 16)
    return out
def stream(s, k):
    return (AK * np.uint64(s) + CK) & np.uint64(0xFFFFFFFF)
res = {}
s = s0; learn(cells(f0), s); res[f0] = (s, 0, 0.0)
lost = 0
for fr in range(f0 + 1, N):
    c = cells(fr)
    D = np.full((8, 17), np.nan, dtype=np.float32)
    for d, t in T.items(): D[:, d] = np.abs(c - t).mean(axis=(1, 2))
    D[:, 16] = c.mean(axis=(1, 2))     # a blank cell (a seed with leading zeros is printed shorter)
    med = np.nanmedian(D)
    Dm = np.where(np.isnan(D), med, D)
    st = stream(s, KMAX)
    dg = shown(st)   # 8 x K+1
    sc = Dm[np.arange(8)[:, None], dg].sum(0)
    k = int(np.argmin(sc)); best = float(sc[k])
    # confidence: compare with per-cell nearest
    near = Dm.min(1).sum()
    ok = best <= near + 8 * 0.05
    if ok:
        s = int(st[k]); learn(c, s); res[fr] = (s, k, best - near); lost = 0
    else:
        lost += 1
        # recovery: decode each cell by its nearest template; accept when the decoded seed is followed by the next frame's within KMAX
        dec = 0
        for i in range(8): dec = (dec << 4) | int(np.argmin(Dm[i, :16]))
        cand = None
        if fr + 8 < N and near < 8 * 0.13:
            c2 = cells(fr + 8); D2 = np.stack([np.abs(c2 - T[d]).mean(axis=(1, 2)) for d in range(16)], 1) if len(T) == 16 else None
            if D2 is not None:
                D2 = np.concatenate([D2, c2.mean(axis=(1, 2))[:, None]], 1)
                st2 = stream(dec, KMAX); dg2 = shown(st2)
                sc2 = D2[np.arange(8)[:, None], dg2].sum(0); k2 = int(np.argmin(sc2))
                if k2 >= 1 and sc2[k2] <= D2.min(1).sum() + 8 * 0.05: cand = dec
        if cand is not None:
            s = cand; learn(c, s); res[fr] = (s, -1, near - near); lost = 0
        else:
            res[fr] = (None, None, best - near)
    if fr % 5000 == 0: print(fr, hex(s), k, round(best - near, 1), len(T), flush=True)
json.dump({str(f): [hex(v[0]) if v[0] is not None else None, v[1], round(float(v[2]), 2)] for f, v in res.items()}, open(out, 'w'))
print('done', N, 'lost frames', sum(1 for v in res.values() if v[0] is None))
