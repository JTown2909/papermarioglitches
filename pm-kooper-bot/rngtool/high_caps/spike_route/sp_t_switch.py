# Spike route timing probe (high_caps/README.md "Spike route study"); run from bot1/ with PYTHONPATH=. after sp_state.py (states/spike_menu.st).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sp_lib import *
s = SP()
s.load('states/spike_menu.st', 0x12345678); s.idle(10)
s.seq(mv(0) + [(A, 0, 0, 20)] + mv(1) + [(A, 0, 0, 20), (A, 0, 0, 1)]); c = s.f
for k in range(300):
    st = s.step(A if 40 < s.f - c < 46 else 0)
    if st[0] == 14 and s.f - c > 20: break
s.idle(15); p0 = s.f
s.seq(mv(int(sys.argv[1])) + [(A, 0, 0, 20)] + mv(int(sys.argv[2])) + [(A, 0, 0, 20)] + mv(int(sys.argv[3])) + [(A, 0, 0, 1)]); pc = s.f
for k in range(900):
    st = s.step()
    if st[0] == 13 and s.f - pc > 30: break
print('pmenu', p0, 'pconf', pc, [x for x in s.ev if x[0] >= p0 - 2])
s.e.save('states/spike_t2.st')
