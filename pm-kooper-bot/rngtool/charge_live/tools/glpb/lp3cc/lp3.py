"""DIAGNOSTIC: Lava Piranha (Watt route state lpi0: Mario 1 HP, Close Call, Ice Power): T1 Mario Power Bounce first, then Watt's
Do Nothing (Strategies) = the lever K; log every draw from K to the end of the enemy phase.
usage: lp3.py OUT.jsonl N  env PHASE=prep (from ST0: T1 x4, then the partner on Do Nothing, saved as KST) | run, RS, W0 / WR (waits). M64P_DBG=1 (the debug core)"""
import sys, os, json, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# GLPB_OUT: the states' folder (lpi0 / lpb0 from ../mk.py; lp3_k / lp3b_k from lp3.py PHASE=prep)
from common import *
CC_RA = 0x80277518
OUT = sys.argv[1]; N = int(sys.argv[2]); rng = random.Random(int(os.environ.get('RS', '1')))
e = new_emu('lp3')
f = 0; s = 0; log = []
def step(b=0, x=0, y=0, rec=None):
    global f, s
    e.step(b, x, y, 2)
    calls = []
    for c in e.dbg_events():
        mx = sval(c['a0']); s, v = rand_int(s, mx); calls.append(('%x' % c['ra'], mx, v))
    s = e.u32(SEED)
    if rec is not None: rec.append(dict(f=f, bs=bstate(e), c=calls, hp=e.s8(PLAYER_DATA + 2)))
    f += 1
    return calls
PRE = H + 'st/' + os.environ.get('KST', 'lp3_k') + '.st'
if os.environ.get('PHASE', 'run') == 'prep':
    e.dbg_log(0); e.load(H + 'st/' + os.environ.get('ST0', 'lpi0') + '.st'); e.step(0, 0, 0, 2); e.dbg_log(1); e.dbg_events(); s = e.u32(SEED)
    step(A); [step() for i in range(15)]; step(0, 0, -80); [step() for i in range(10)]; step(A)
    n = 0
    while bstate(e) != 17 and n < 200: step(); n += 1
    [step() for i in range(30)]
    A0 = f; LD = lambda k: 3 if k <= 3 else 2
    press = {A0} | {A0 + 47 - LD(k) + 39 * k for k in range(4)}     # x4 at most (the route's need)
    hp0 = [x['hp'] for x in enemies(e)]
    while f < A0 + 47 + 39 * 6: step(A if f in press else 0)
    n = 0
    while bstate(e) != 14 and n < 2000: step(); n += 1
    print('partner menu f', f, 'bs', bstate(e), 'enemies', [(x['type'], x['hp']) for x in enemies(e)], 'hp0', hp0, 'mario', e.s8(PLAYER_DATA + 2))
    [step() for i in range(20)]
    step(0, -80, 0); [step() for i in range(15)]; step(A); [step() for i in range(15)]; step(0, 0, -80); [step() for i in range(15)]
    e.save(PRE); print('saved', PRE, 'bs', bstate(e)); raise SystemExit
fo = open(OUT, 'a')
for t in range(N):
    seed = rng.getrandbits(32)
    e.dbg_log(0); e.load(PRE); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events(); s = seed; f = 0
    rec = []; W0 = int(os.environ.get('W0', '0')); [step(rec=rec) for i in range(W0 + rng.randrange(int(os.environ.get('WR', '1'))))]
    k = None
    for i in range(40):
        step(A if i % 4 == 0 else 0, rec=rec)
        if bstate(e) != 14: break
    if bstate(e) == 14: print(t, 'no confirm'); continue
    K = [x['f'] for x in rec if x['bs'] != 14][0] - 3
    ccs = []; end = None
    while f < 1500:
        cl = step(rec=rec)
        for c in cl:
            if c[0] == '%x' % CC_RA: ccs.append((f - 1 - K, c[2]))
        if ccs and ccs[-1][1] >= 30: end = 'hit'; break
        if bstate(e) in (13, 14) and f > 60: end = 'menu'; break
        if bstate(e) in (26, 27, 32): end = 'over'; break
    r = dict(t=t, K=K, seed='%08x' % seed, ccs=ccs, end=end, f=f, rec=rec if (len(ccs) >= 2 or t < 3) else None)
    fo.write(json.dumps(r) + '\n'); fo.flush()
    print(t, 'K', K, '%08x' % seed, ccs, end, f, flush=True)
