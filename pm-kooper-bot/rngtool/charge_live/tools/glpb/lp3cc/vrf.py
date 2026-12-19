"""DIAGNOSTIC: natural runs (no forced dodge) from the partner's Do Nothing (KST): the state at the A's frame K and every Close Call roll."""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder (lpi0 / lpb0 from ../mk.py; lp3_k / lp3b_k from lp3.py PHASE=prep)
from common import *
CC_RA = 0x80277518
rng = random.Random(int(os.environ.get('RS', '21'))); e = new_emu('vrf'); out = open(sys.argv[2], 'a')
for t in range(int(sys.argv[1])):
    seed = rng.getrandbits(32); w = rng.randrange(60)
    e.dbg_log(0); e.load(H + 'st/%s.st' % os.environ.get('KST', 'lp3_k')); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    for i in range(w): e.step(0, 0, 0, 2); e.dbg_events()
    sK = e.u32(SEED); e.step(A, 0, 0, 2); g = 0; coins = []; rolls = []
    for c in e.dbg_events():
        if c['ra'] == 0x80146d54: coins.append(0)
    while g < 400:
        g += 1; e.step(0, 0, 0, 2)
        for c in e.dbg_events():
            if c['ra'] == 0x80146d54: coins.append(g)
            if c['ra'] == CC_RA: rolls.append(g)
        if bstate(e) in (26, 27, 32) or (bstate(e) in (13, 14) and g > 60): break
    # the roll values from the seed replay: the emulator's own values (rand_int on the logged seed)
    r = dict(t=t, sK='%08x' % sK, nc=coins[0] if coins else None, rolls=rolls, hp=e.s8(PLAYER_DATA + 2), bs=bstate(e), g=g)
    out.write(json.dumps(r) + '\n'); out.flush(); print(json.dumps(r), flush=True)
