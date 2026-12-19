"""DIAGNOSTIC: one Do Nothing A from KST after a random wait: the frame the battle state leaves the partner menu and the first Close Call roll (72)."""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder (lpi0 / lpb0 from ../mk.py; lp3_k / lp3b_k from lp3.py PHASE=prep)
from common import *
rng = random.Random(11); e = new_emu('acc')
for t in range(int(sys.argv[1])):
    seed = rng.getrandbits(32); w = rng.randrange(8)
    e.dbg_log(0); e.load(H + 'st/' + os.environ.get('KST', 'lp3_k') + '.st'); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    for i in range(w): e.step(0, 0, 0, 2); e.dbg_events()
    e.step(A, 0, 0, 2); e.dbg_events(); tr = None; roll = None
    for g in range(1, 120):
        e.step(0, 0, 0, 2)
        if tr is None and bstate(e) != 14: tr = g
        if any(c['ra'] == 0x80277518 for c in e.dbg_events()): roll = g; break
    print(t, 'seed %08x wait %d' % (seed, w), 'bs change', tr, 'roll', roll, flush=True)
