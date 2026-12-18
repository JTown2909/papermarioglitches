"""Glitchless Power Bounce model (python twin of the page's gl_bounce.js). Frame 0 = the frame whose start seed is s.
Per frame: [extra 'pre' draws] [roll k / the hit's sparks] [extra 'post'] [coin on its tick] [step].
cfg: v (powerBounceChance), H0 (hit 0 frame after the target A), P (period), B (first hit's damage), hp (target HP left, None = no kill),
pre/post: functions f -> list of maxes (the boss's per-frame draws). The roll k is on A + H0 + P(k+1) - 1 (one frame before hit k+1)."""
from rngsim import rand_int
def thresholds(v, n=60):
    c = 200; out = []
    for i in range(n): c = c * v // 100; out.append(c)
    return out
def nsparks(d): return 11 if d >= 9 else 10 if d >= 5 else 8 if d >= 3 else 6
def bounces(s, nc, A, cfg, trace=None, end=None):
    """hits of the chain with the target A on frame A; trace: [(frame, max)] of every non-step draw up to end (default: the chain's end + 2)"""
    TH = thresholds(cfg['v']); H0, P, B = cfg['H0'], cfg['P'], cfg['B']; hp = cfg.get('hp')
    pre, post = cfg.get('pre'), cfg.get('post'); n = 0; chain = True; last = False; dealt = 0; stop = None
    f = 0
    while True:
        if end is not None and f >= end: break
        if end is None and stop is not None and f > stop: break
        if pre:
            for m in pre(f):
                s, v = rand_int(s, m)
                if trace is not None: trace.append((f, m))
        if chain and n >= 1 and not last and f == A + H0 + P * n - 1:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100))
            if v > TH[n - 1]: last = True
        if chain and f == A + H0 + P * n:
            d = max(1, B - n)
            for i in range(nsparks(d)):
                s, v = rand_int(s, 359)
                if trace is not None: trace.append((f, 359))
            dealt += d; n += 1
            if last or (hp is not None and dealt >= hp): chain = False; stop = f + 2
        if post:
            for m in post(f):
                s, v = rand_int(s, m)
                if trace is not None: trace.append((f, m))
        if f == nc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100))
            nc = f + (48 if v >= 70 else 24)
        s, v = rand_int(s, 1)
        f += 1
        if f > A + H0 + P * 70: break
    return n
