"""probe: coin draw intervals through Charge -> Lakilester Spiny Flip at the console's pace (battle 2303).
DIAGNOSTIC (setup only): gRandSeed at the T1 menu. Run from /tmp/claude-0/pm/bot1: M64P_DBG=1 PYTHONPATH=. python3 p1coin_probe.py SEED C W1 W2 W3 TA (MASH=2: A every 2 frames through the Charge, as the runner; DUMP=N: draws per frame to charge + N)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from route import *
seed, C, W1, W2, W3, TA = int(sys.argv[1], 16), *map(int, sys.argv[2:7])
r = Run('cp'); e = r.e
r.load(os.environ.get('P1_STATE', 'states/boss_2303_p1r_menu.st')); r.seed(seed)
r.idle(30); r.charge(C, wheel=0, sub=2); c0 = r.marks['charge']
n = 0; MASH = int(os.environ.get('MASH', '0')); MA0 = int(os.environ.get('MA0', '20'))
while bstate(e) != 14 and n < 600: r.step(A if (MASH and n >= MA0 and (n - MA0) % MASH == 0) else 0); n += 1
pm0 = r.f
r.idle(W1); r.step(A)          # Abilities
r.idle(W2); r.step(A)          # Spiny Flip
n = 0
while bstate(e) != 17 and n < 120: r.step(); n += 1
r.idle(W3); P = r.f; r.step(A)  # target confirm
for k in range(TA): r.step(0, 0)
r.step(A)
for k in range(300): r.step()
def adv(s): return (s * 0x5D588B65 + 1) & 0xffffffff
def ri(s, mx):
    m = 1009 if mx == 100 else (1000 if mx == 1 else mx); d = (0xFFFFFFFF // (m + 1)) or 1
    while True:
        s = adv(s); v = s // d
        if v <= m: break
    return s, (v // 10 if mx == 100 else v)
prev = None; out = []
for x in r.rows:
    s = x['s0']
    for nm, mx in x['d']:
        s, v = ri(s, mx if mx > 0 else 1) if mx != 0 else (s, 0)
        if nm == 'coin':
            k = x['f'] - c0; out.append((k, x['f'] - P, x['bs'], v, k - prev if prev is not None else None)); prev = k
print('charge', c0, 'partner menu at', pm0 - c0, 'P', P - c0)
for o in out: print(o)
bsl = []; last = None
for x in r.rows:
    if x['bs'] != last: bsl.append((x['f'] - c0, x['bs'])); last = x['bs']
print('bstates', bsl)
if os.environ.get('DUMP'):
    for x in r.rows:
        k = x['f'] - c0
        if -2 <= k <= int(os.environ['DUMP']): print(k, x['bs'], x['b'], [(a, b) for a, b in x['d'] if a != 'step'][:6])
bl = []
for x in r.rows:
    for nm, mx in x['d']:
        if nm == 'bolt': bl.append(x['f'] - c0)
print('bolts', bl)
# fit two periodic patterns: m1 (130: 78,83,113,118), m2 (220: 18,78,88,178)
best = None
for p1 in range(130):
    for p2 in range(220):
        pred = sorted([f for f in range(bl[0], bl[-1] + 1) if ((f + p1) % 130) in (78, 83, 113, 118)] + [f for f in range(bl[0], bl[-1] + 1) if ((f + p2) % 220) in (18, 78, 88, 178)])
        import collections
        a, b = collections.Counter(pred), collections.Counter(bl)
        err = sum(((a - b) + (b - a)).values())
        if best is None or err < best[0]: best = (err, p1, p2, sorted((a - b).elements()), sorted((b - a).elements()))
print('fit', best)
