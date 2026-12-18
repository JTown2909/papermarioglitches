"""DIAGNOSTIC: the first hit's frame (enemy HP drop) for the target A on d = 0..N-1 from a target-screen state (no seed write)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
e = new_emu('h0', dbg=False)
ST, N = sys.argv[1], int(sys.argv[2]); out = []
for d in range(N):
    e.load(ST); e.step(0, 0, 0, 2); last = [x['hp'] for x in enemies(e)]; h = None
    for f in range(d + 80):
        e.step(A if f == d else 0, 0, 0, 2)
        hp = [x['hp'] for x in enemies(e)]
        if hp != last and f > d: h = f - d; break
        last = hp
    out.append(h)
print(ST.split('/')[-1], out, flush=True)
