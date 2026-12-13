# Spike route timing probe (high_caps/README.md "Spike route study"); run from bot1/ with PYTHONPATH=. after sp_state.py (states/spike_menu.st).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sp_lib import *
s = SP()
for sub in (0, 1, 2):
    s.load('states/spike_menu.st', 0x12345678); s.idle(10)
    s.seq(mv(0) + [(A, 0, 0, 20)] + mv(sub) + [(A, 0, 0, 20), (A, 0, 0, 1)]); c = s.f
    for k in range(500):
        st = s.step(A if (s.f - c) % 2 == 0 and 40 < s.f - c < 300 else 0)
        if st[0] == 14 and s.f - c > 20: break
    print('sub', sub, 'conf', c, [x for x in s.ev if x[0] >= c - 5][:20])
