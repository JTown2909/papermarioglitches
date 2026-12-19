"""DIAGNOSTIC: T1's bounce (Mario first, lpi0 / lpb0) -> the partner's menu: the draws other than the step and the coin, by hit count."""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder (lpi0 / lpb0 from ../mk.py; lp3_k / lp3b_k from lp3.py PHASE=prep)
from common import *
rng = random.Random(int(os.environ.get('RS', '31'))); e = new_emu('xn')
for t in range(int(sys.argv[1])):
    seed = rng.getrandbits(32); nh = rng.randrange(1, 9)
    e.dbg_log(0); e.load(H + 'st/%s.st' % os.environ.get('ST0', 'lpi0')); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    f = 0; cnt = {'x': 0, 'coin': 0, 'step': 0}; A0 = None; other = {}
    def step(b=0, x=0, y=0):
        global f
        e.step(b, x, y, 2)
        for c in e.dbg_events():
            if A0 is None: continue
            k = 'coin' if c['ra'] == 0x80146d54 else 'step' if c['ra'] == STEP_RA else 'x'
            cnt[k] += 1
            if k == 'x': other['%x/%d' % (c['ra'], sval(c['a0']))] = other.get('%x/%d' % (c['ra'], sval(c['a0'])), 0) + 1
        f += 1
    step(A); [step() for i in range(15)]; step(0, 0, -80); [step() for i in range(10)]; step(A)
    n = 0
    while bstate(e) != 17 and n < 200: step(); n += 1
    [step() for i in range(rng.randrange(40))]
    A0 = f; LD = lambda k: 3 if k <= 3 else 2; press = {A0} | {A0 + 47 - LD(k) + 39 * k for k in range(nh - 1)}
    hp0 = enemies(e)[0]['hp']
    while bstate(e) != 14 and f < A0 + 1500: step(A if f in press else 0)
    D = f - A0; hits = None
    print(json.dumps(dict(t=t, D=D, x=cnt['x'], coin=cnt['coin'], step=cnt['step'], lp_dmg=hp0 - enemies(e)[0]['hp'], other=other)), flush=True)
