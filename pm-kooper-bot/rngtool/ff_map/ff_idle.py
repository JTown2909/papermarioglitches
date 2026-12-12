"""Baseline draws per frame while idle (no inputs): overworld rooms and the Blooper battle menu.
usage: M64P_DBG=1 ff_idle.py STATE FRAMES SEEDHEX[,..] OUT.json   (gRandSeed written at the start: DIAGNOSTIC)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
st, N, seeds, out = sys.argv[1], int(sys.argv[2]), [int(x, 16) for x in sys.argv[3].split(',')], sys.argv[4]
f = FF('idle'); res = []
for sd in seeds:
    f.load(st, sd); f.idle(N)
    s = summarize(f.rows)
    s.update(seed='%08x' % sd, state=st, per_frame=s['advances'] / N,
             per_frame_hist={str(k): sum(1 for r in f.rows if r['n'] == k) for k in sorted(set(r['n'] for r in f.rows))})
    res.append(s); print(json.dumps({k: v for k, v in s.items()}), flush=True)
json.dump(res, open(out, 'w'), indent=1)
