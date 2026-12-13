# Spike route timing probe (high_caps/README.md "Spike route study"); run from bot1/ with PYTHONPATH=. after sp_state.py (states/spike_menu.st).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sp_lib import *
s = SP(); what = sys.argv[1]
def run(seq, guard=None, pbpress=False):
    s.load('states/spike_t2.st', 0x2468ACE1); s.idle(10); s.seq(seq); c = s.f; hp0 = s.hp()
    for k in range(900):
        r = s.f - c; b = A if pbpress and r >= 42 and (r - 42) % 26 == 0 else 0
        st = s.step(b)
        if st[0] == 14 and r > 20: break
    return c
if what == 'items':
    for sub in (0, 1):
        c = run(mv(-1) + [(A, 0, 0, 20)] + mv(sub) + [(A, 0, 0, 20), (A, 0, 0, 20), (A, 0, 0, 1)])
        print('item', sub, [(x[0] - c,) + x[1:] for x in s.ev if x[0] >= c - 30][:14], flush=True)
if what == 'pb':
    c = run(mv(0) + [(A, 0, 0, 20)] + mv(2) + [(A, 0, 0, 20), (A, 0, 0, 1)], pbpress=True)
    print('pb', [(x[0] - c,) + x[1:] for x in s.ev if x[0] >= c][:30], flush=True)
if what == 'guard':
    for g in [int(x) for x in sys.argv[2].split(',')]:
        c = run(mv(0) + [(A, 0, 0, 20)] + mv(1) + [(A, 0, 0, 20), (A, 0, 0, 1)])
        s.idle(15); s.seq(mv(0) + [(A, 0, 0, 20)] + mv(0) + [(A, 0, 0, 20), (A, 0, 0, 1)]); pc = s.f; e21 = None
        for k in range(900):
            st = s.step(A if e21 is not None and s.f - e21 == g else 0, L_ if 5 <= s.f - pc <= 63 else 0, 0)
            if st[0] == 21 and e21 is None: e21 = s.f
            if st[0] == 13 and s.f - pc > 30: break
        print('guard', g, 'e21', e21 - pc, [(x[0] - e21,) + x[1:] for x in s.ev if x[0] >= e21][:12], flush=True)
