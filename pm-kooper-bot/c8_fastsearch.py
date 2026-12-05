"""Fastest path to the statue face (enemies parked, DIAGNOSTIC geometry only): grid over
walk(θ1, n1) -> spin(θ2) -> jump after k frames -> walk(θ3) until the push starts (action 20).
c8_fastsearch.py state pre out.json"""
import os, sys, json, math, itertools
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ST, PRE, OUT = sys.argv[1], int(sys.argv[2]), sys.argv[3]
def stick(deg):      # deg: 0 = +x (right), 90 = -z (up on screen)
    return int(round(80 * math.cos(math.radians(deg)))), int(round(80 * math.sin(math.radians(deg))))
def prog_of(p):
    t1, n1, t2, k, t3 = p
    pr = []
    if n1: pr.append([0, *stick(t1), n1])
    pr.append([0x20, *stick(t2), k]); pr.append([0x80, *stick(t3), 1]); pr.append([0, *stick(t3), 120])
    return pr
def work(chunk):
    global _R
    from c8_sim import Room
    from pm import player
    if '_R' not in globals(): _R = Room(ST)
    out = []
    for p in chunk:
        e = _R.e; e.load(ST); f = 0; hit = None
        for b, x, y, n in [(0, 0, 0, PRE)] + prog_of(p):
            for i in range(n):
                for q in __import__('pm').npcs(e):
                    if q['id'] >= 0 and q['y'] > -900: e.wf32(q['addr'] + 0x3C, -1000.0)
                e.step(b if i == 0 else b & ~0x60 | (b & 0), x, y, 2); f += 1
                if e.s8(0x8010F188 + 0xB4) == 20: hit = f; break
            if hit: break
        pl = player(e); out.append((p, hit, round(pl['x'], 1), round(pl['z'], 1)))
    return out
if __name__ == '__main__':
    g = json.loads(os.environ.get('GRID', '{}'))
    T1 = g.get('t1', [10, 15, 20, 25]); N1 = g.get('n1', [0, 4, 8, 12]); T2 = g.get('t2', [0, 4, 8, 10, 12, 14]); K = g.get('k', [10, 14, 18, 22]); T3 = g.get('t3', [-30, -20, -10, -5, 0])
    P = list(itertools.product(T1, N1, T2, K, T3))
    P = [p for p in P if p[1] or p[0] == T1[0]]
    chunks = [P[i::4] for i in range(4)]
    with Pool(4) as pool: res = sum(pool.map(work, chunks), [])
    ok = sorted([r for r in res if r[1]], key=lambda r: r[1])
    json.dump(res, open(OUT, 'w')); print(len(P), 'programs,', len(ok), 'reach a push')
    for r in ok[:15]: print(r)
