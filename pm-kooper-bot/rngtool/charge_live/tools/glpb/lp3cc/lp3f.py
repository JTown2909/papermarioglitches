"""DIAGNOSTIC: the triple's draw structure with forced dodges (the seed rewritten at the start of the roll frames K+72/182/326 to one whose
first draw rand_int(100) < 30). From lp3_k.st. Prints per run the non-step draws on K..K+340 and checks the coin's order."""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder (lpi0 / lpb0 from ../mk.py; lp3_k / lp3b_k from lp3.py PHASE=prep)
from common import *
CC_RA = '80277518'; ROLLS = (72, 182, 326)
rng = random.Random(int(os.environ.get('RS', '7'))); e = new_emu('lp3f'); res = []
for t in range(int(sys.argv[1])):
    seed = rng.getrandbits(32)
    e.dbg_log(0); e.load(H + 'st/' + os.environ.get('KST', 'lp3_k') + '.st'); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    s = seed; f = 0; rec = {}
    def step(b=0):
        global f, s
        e.step(b, 0, 0, 2); L = []
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx); L.append(('%x' % c['ra'], mx, v))
        s = e.u32(SEED); rec[f] = L; f += 1
    for i in range(rng.randrange(40)): step()
    K = None
    for i in range(40):
        step(A if i % 4 == 0 else 0)
        if bstate(e) != 14: K = f - 1 - 3; break     # bs leaves 14 three frames after the accepted A (lp3.py)
    if K is None: continue
    while f < K + 345:
        if f - K in ROLLS:
            while True:
                x = rng.getrandbits(32)
                if rand_int(x, 100)[1] < 30: break
            e.w32(SEED, x); e.w32(SEED2, x); s = x
        step()
        if bstate(e) in (26, 27, 32): break
    ccs = [(g - K, c[2]) for g in sorted(rec) for c in rec[g] if c[0] == CC_RA]
    st = {g - K: [(c[0], c[1]) for c in rec[g] if c[0] != '800269ac'] for g in rec if g >= K}
    res.append(dict(K=K, ccs=ccs, st=st, hp=e.s8(PLAYER_DATA + 2), bs=bstate(e)))
    print(t, 'K', K, ccs, 'mario hp', e.s8(PLAYER_DATA + 2), 'bs', bstate(e), flush=True)
json.dump(res, open(os.environ.get('OJ', 'lp3f.json'), 'w'))
