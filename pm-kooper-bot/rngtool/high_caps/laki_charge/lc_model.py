"""The Lakilester T1 Super Charge model: the two energy_in_out(6) rays (charge_live/kernel.c full()) with the background flowers
(4 draws per spawn, first on their frame, before the rays' creation and the coin) and the coin; checked against lc_log.py logs.
usage: python3 lc_model.py LOG.json"""
import sys, json
M = 0xFFFFFFFF
def adv(s): return (s * 0x5D588B65 + 1) & M
def ri(s, mx):
    d = M // (mx + 1)
    while True:
        s = adv(s); v = s // d
        if v <= mx: return s, v
def r100(s): s, v = ri(s, 1009); return s, v // 10
def r1(s): s, v = ri(s, 1000); return s, int(v >= 501)
class Eff:
    def __init__(self, s):
        s, self.base = ri(s, 360); self.p = []
        for i in range(10):
            s, sp = ri(s, 10); s, ph = ri(s, 10); self.p.append([-ph, sp])
        self.life = 45; self.alive = True; self.s = s
    def upd(self, s):
        self.life -= 1
        if self.life < 0: self.alive = False; return s
        for p in self.p:
            p[0] += 1
            if p[0] >= 10: p[0] = 0; s, _ = ri(s, 359)
        return s
def sim(s, nf, nc, upto, flowers=None):
    """s = gRandSeed at the start of frame 0 (the creation frame), nf / nc = next flower / coin frame (frame-0 numbering).
    Returns the seed after each frame."""
    out = []; A = B = None
    for n in range(upto):
        if n == nf:
            s, x = ri(s, 250); s, z = ri(s, 40); s, l = ri(s, 30); s, w = ri(s, 20); nf = n + 20 + w
            if flowers is not None: flowers.append((n, x, z, l, w))
        if n == 0: A = Eff(s); s = A.s
        if n == 3: B = Eff(s); s = B.s
        if n == nc: s, v = r100(s); nc = n + (48 if v >= 70 else 24)
        if A.alive: s = A.upd(s)
        if B and B.alive: s = B.upd(s)
        s, _ = r1(s); out.append(s)
    return out, nf, nc
if __name__ == '__main__':
    runs = json.load(open(sys.argv[1])); ok = 0; spawn_frames = []
    for R in runs:
        L = R['L']; c = next(i for i, f in enumerate(L) if any(x[0] == '0xe00d6160' for x in f['c']))
        nf = nc = None
        for i in range(c):
            for a, mx, v in L[i]['c']:
                if a == '0x802d46e0' and mx == 20: nf = i + 20 + v - c
                if a == '0x80146d54': nc = i + (48 if v >= 70 else 24) - c
        fl = []; out, _, _ = sim(L[c]['s0'], nf, nc, 60, fl)
        good = all(out[n] == L[c + n]['s1'] for n in range(60)); ok += good
        spawn_frames += [f[0] for f in fl if f[0] < 48]
        if not good: print('MISMATCH %08x' % R['seed'], 'at', next(n for n in range(60) if out[n] != L[c + n]['s1']), 'nf', nf, 'nc', nc, [f[0] for f in fl])
    print('runs matching 60 frames:', ok, '/', len(runs), '| spawn frames in 0..47 seen:', sorted(set(spawn_frames)))
