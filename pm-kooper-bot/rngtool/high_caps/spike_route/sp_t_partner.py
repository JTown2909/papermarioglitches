# Spike route timing probe (high_caps/README.md "Spike route study"); run from bot1/ with PYTHONPATH=. after sp_state.py (states/spike_menu.st).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sp_lib import *
s = SP()
sub, mode = int(sys.argv[1]), sys.argv[2]; HS = int(os.environ.get('HS', '3'))
offs = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [0]
for off in offs:
    s.load('states/spike_t2.st'); s.idle(10)
    s.seq(mv(0) + [(A, 0, 0, 20)] + mv(1) + [(A, 0, 0, 20), (A, 0, 0, 1)]); c = s.f
    for k in range(300):
        st = s.step(A if 40 < s.f - c < 46 else 0)
        if st[0] == 14 and s.f - c > 20: break
    s.idle(15); p0 = s.f; hp0 = s.hp()
    s.seq(mv(0) + [(A, 0, 0, 20)] + mv(sub) + [(A, 0, 0, 20), (A, 0, 0, 1)]); pc = s.f
    for k in range(900):
        r = s.f - pc
        b = A if (mode == 'mash' and r % 2 == 0 and r > 5) or (mode == 'tap' and r == off) or (mode == 'hold' and HS <= r <= HS + off) else 0
        x = L_ if (mode == 'stick' and 5 <= r <= off) else 0
        st = s.step(b, x, 0)
        if st[0] == 13 and s.f - pc > 30: break
    print(off, 'dmg', hp0 - min(x[2] for x in s.ev if x[0] >= pc and x[2] is not None), [(x[0] - pc,) + x[1:] for x in s.ev if x[0] >= pc][:12], flush=True)
