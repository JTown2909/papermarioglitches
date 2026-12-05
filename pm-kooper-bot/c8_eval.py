"""Evaluate one input program on many seeds (and entry delays): c8_eval.py state 'prog-json' nseeds [pre-list] [nproc]."""
import os, sys, json, random
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
def work(args):
    state, prog, seeds, pre = args
    global _R
    from c8_sim import Room
    if '_R' not in globals(): _R = Room(state)      # one emulator per process
    r = _R; r.state = state; out = []
    for s in seeds:
        o, f, tr = r.run(prog, s, pre=pre, maxf=1200, trace=True)
        out.append((s, pre, o, f, tr[-1][1:3] if tr else None))
    return out
def evaluate(state, prog, n, pres=(11,), nproc=4, seed0=12345):
    rnd = random.Random(seed0); seeds = [rnd.getrandbits(32) for _ in range(n)]
    jobs = []
    for pre in pres:
        for k in range(nproc): jobs.append((state, prog, seeds[k::nproc], pre))
    with Pool(nproc) as p: res = sum(p.map(work, jobs), [])
    return res
if __name__ == '__main__':
    st, prog, n = sys.argv[1], json.loads(sys.argv[2]), int(sys.argv[3])
    pres = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else [11]
    res = evaluate(st, prog, n, pres, int(sys.argv[5]) if len(sys.argv) > 5 else 4)
    from collections import Counter
    c = Counter(o for _, _, o, _, _ in res); print(dict(c), 'of', len(res))
    ex = sorted(f for _, _, o, f, _ in res if o == 'exit'); print('exit frames', ex[:3], ex[-3:] if ex else '')
    for pre in pres:
        sub = [r for r in res if r[1] == pre]; print('pre', pre, sum(r[2] == 'exit' for r in sub), '/', len(sub))
    fails = [r for r in res if r[2] != 'exit']; print('fails (frame, pos):', [(r[3], r[4]) for r in fails[:15]])
