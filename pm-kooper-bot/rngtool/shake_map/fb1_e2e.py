"""Final Bowser phase 1 end to end: a rendered run (carry_render.py truth.json), the seed searched from its synthetic capture
(shake_search2 output line 'SEED gaps g1 g2 ...' for frames F0..F1) -> lightning phases and coin from the gaps -> carry_fb1
to the first menu with the run's closing A presses -> compare with gRandSeed before the menu frame.
usage: fb1_e2e.py RENDERDIR SPEC.json F0 'SEED gaps ...'"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_fb1 import *
D, spec, F0, line = sys.argv[1], json.load(open(sys.argv[2])), int(sys.argv[3]), sys.argv[4].split()
tr = json.load(open(D + '/truth.json'))
s = int(line[0], 16); gaps = [int(g) for g in line[2:]]
A1, A2, A3 = tr['closes'][:3]; M = tr['menu']; TM = M + 2          # the battle load holds 2 extra ticks in its frames
c = phases_from_gaps(s, F0, gaps)
print('phase candidates (p5, p30, next coin tick):', c)
S = [int(x, 16) for x in tr['seeds']]
truth = S[M - 1]                                                   # gRandSeed after frame M-1 = before the menu frame's draws
for p5, p30, nc in c:
    x, ncm = carry(spec, s, nc, p5, p30, A1, A2, A3, TM, t0=F0)
    print('carried from tick %d: A %d %d %d menu frame %d -> %08x (next coin +%d); emulator %08x %s' % (F0, A1, A2, A3, M, x, ncm, truth, 'MATCH' if x == truth else 'differ'))
