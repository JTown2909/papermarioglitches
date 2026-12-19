"""DIAGNOSTIC: T1 with Mario first (lpi0 / ST0): the bounce chain's spark and roll frames from the target A (H0), and the draws for h0chk.js. usage: h0.py N  env OUTJ"""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder
from common import *
rng = random.Random(5); e = new_emu('h0'); out = []
for t in range(int(sys.argv[1])):
    seed = rng.getrandbits(32)
    e.dbg_log(0); e.load(H + 'st/' + os.environ.get('ST0', 'lpi0') + '.st'); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    s = seed; f = 0; draws = []
    def step(b=0):
        global f, s
        e.step(b, 0, 0, 2)
        for c in e.dbg_events():
            mx = sval(c['a0']); s0 = s; s, v = rand_int(s, mx); draws.append((f, '%x' % c['ra'], mx, v, '%08x' % s0))
        s = e.u32(SEED); f += 1
    step(A); [step() for i in range(15)]; e.step(0, 0, -80, 2); f += 1; e.dbg_events(); [step() for i in range(10)]; step(A)
    n = 0
    while bstate(e) != 17 and n < 200: step(); n += 1
    [step() for i in range(rng.randrange(60))]
    A0 = f; LD = lambda k: 3 if k <= 3 else 2
    press = {A0} | {A0 + 47 - LD(k) + 39 * k for k in range(12)}
    sA = e.u32(SEED)
    while f < A0 + 47 + 39 * 13:
        step(A if f in press else 0)
        if f > A0 + 60 and bstate(e) not in (17, 18): break
    sp = sorted(set(d[0] - A0 for d in draws if d[2] in (359,) and d[0] >= A0)); rl = [(d[0] - A0, d[3]) for d in draws if d[1] == '802a1168']
    print(t, 'spark frames', sp, 'rolls', rl, flush=True)
    # state at A0 (start of frame A0) and coin: dump draws from A0 for a model check
    out.append(dict(sA='%08x' % sA, draws=[d for d in draws if d[0] >= A0 - 60], A0=A0))
json.dump(out, open(os.environ.get('OUTJ', 'h0.json'), 'w'))
