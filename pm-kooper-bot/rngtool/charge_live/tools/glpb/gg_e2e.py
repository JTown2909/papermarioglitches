"""DIAGNOSTIC end to end: General Guy T5 bomb. gg_t5 (the tank phase's Power Bounce target screen), the seed written at frame 0 (random):
20 s of the coin -> relock + the x6 plan + the closing beep (quick / sure: js/gg_plan.js, GLB.ggPlan); Mario's press on the plan + e
(the best of 3 action-command schemes); then the runner's own pace (Watt's menu wait D1, the A's through "ムキィー!!" and the two pages,
hurried or not; env D1 / SLOW force the 75-frame wait or slow text), the last box closed on the beep's frame + e; General Guy's roll
read: bomb >= 60. usage: gg_e2e.py N MODE(quick|sure)  env RS"""
import sys, json, random, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
N, MODE = int(sys.argv[1]), sys.argv[2]; rng = random.Random(int(os.environ.get('RS', '1'))); W = 20000; C5 = dict(v=75, H0=52, P=39, B=4)
INV = pow(0x5D588B65, -1, 1 << 32); back = lambda s: ((s - 1) * INV) & 0xFFFFFFFF
e = new_emu('gge'); tmp = '/dev/shm/gge_%d.st' % os.getpid()
def U(a, b): return rng.randint(a, b)
res = []
for t in range(N):
    seed = rng.getrandbits(32); n0 = rng.randrange(W); a = seed
    for i in range(n0): a = back(a)
    e.dbg_log(0); e.load(H + 'st/gg_t5.st'); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events(); s = seed; ev = []
    for f in range(600):
        e.step(0, 0, 0, 2)
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx)
            if c['ra'] == 0x80146d54:
                ev.append(dict(f=f + rng.uniform(-0.3, 0.3), d=True, c=0.9))
                if v >= 70: ev.append(dict(f=f + 24 + rng.uniform(-0.3, 0.3), d=False, c=0.9))
        s = e.u32(SEED)
    q = dict(anchor=a, W=W, events=sorted([x for x in ev if x['f'] < 598], key=lambda x: x['f']), c=C5, need=6); q['from'] = 620
    out = json.loads(subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gg_plan.js')], input=json.dumps(q), capture_output=True, text=True).stdout)
    B = out[MODE]; e.save(tmp); eA = rng.choices([-1, 0, 1], [0.25, 0.5, 0.25])[0]; A = out['A'] + eA
    best = None
    for LD in (lambda k: 3 if k <= 3 else 2, lambda k: 2, lambda k: 3 if k <= 1 else 2):     # the runner presses well: the best scheme
        e.load(tmp); f = 600; press = {A} | {A + 52 - LD(k) + 39 * k for k in range(12)}; last = [x['hp'] for x in enemies(e)]; n = 0
        while f < A + 52 + 39 * 12:
            e.step(0x80 if f in press else 0, 0, 0, 2); f += 1; hp = [x['hp'] for x in enemies(e)]
            if any(x > y for x, y in zip(last, hp)): n += 1
            last = hp
            if f > A + 52 and bstate(e) not in (17, 18): break
        if best is None or n > best[0]: best = (n, LD)
    LD = best[1]; e.load(tmp); f = 600; press = {A} | {A + 52 - LD(k) + 39 * k for k in range(12)}; s = e.u32(SEED); e.dbg_events()
    d1 = int(os.environ.get('D1') or U(45, 210)); slow = os.environ.get('SLOW') == '1'
    r1, r2 = (U(60, 120), U(60, 120)) if slow else (U(10, 90), U(10, 90)); hz2 = (not slow) and rng.random() < 0.5; hz3 = (not slow) and rng.random() < 0.5
    mash = (not slow) and rng.random() < float(os.environ.get('MASH', '0.3')); mk = U(4, 10); mph = U(1, mk)
    ec = rng.choices([-1, 0, 1], [0.25, 0.5, 0.25])[0]; closeF = B['c'] + ec
    state = 'chain'; menuF = None; bl = 0; plan = {}; roll = None; late = False
    while f < 4000 and roll is None:
        b = 0; bs = bstate(e)
        if state == 'chain':
            if f in press: b = 0x80
            if bs == 14: state = 'watt'; menuF = f
        if state == 'watt':
            if f == menuF + 20 or f == menuF + 35: b = 0x80
            if f >= menuF + d1 and bs == 17: b = 0x80; state = 'ed'; plan['eda'] = f
        elif state == 'ed' and bl >= 6 and mash: state = 'mash'; plan['m0'] = f + mph
        elif state == 'mash':
            if bl < 79 and f >= plan['m0'] and (f - plan['m0']) % mk == 0: b = 0x80
            if bl >= 79 and f >= closeF: b = 0x80; state = 'closed'; late = f > closeF; plan['close'] = f
        elif state == 'ed' and bl >= 6: state = 'box1'; plan['a1'] = f + r1
        elif state == 'box1' and f == plan['a1']: b = 0x80; state = 'p1'; plan['h2'] = f + 8 + U(3, 30) if hz2 else None
        elif state == 'p1':
            if plan['h2'] is not None and f == plan['h2'] and bl < 44: b = 0x80
            if bl >= 44 and 'a2' not in plan: plan['a2'] = f + r2
            if 'a2' in plan and f == plan['a2']: b = 0x80; state = 'p2'; plan['h3'] = f + 13 + U(3, 50) if hz3 else None
        elif state == 'p2':
            if plan['h3'] is not None and f == plan['h3'] and bl < 79: b = 0x80
            if bl >= 79 and f >= closeF: b = 0x80; state = 'closed'; late = f > closeF; plan['close'] = f
        e.step(b, 0, 0, 2)
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx)
            if c['ra'] == 0x8012978c: bl += 1
            if state == 'closed' and mx == 100 and c['ra'] != 0x80146d54 and roll is None: roll = (f, v)
        s = e.u32(SEED); f += 1
    r = dict(t=t, seed='%08x' % seed, hits=best[0], mode=MODE, pace='mash%d' % mk if mash else ('slow' if slow else 'read'), c=B['c'], cmin=B['cmin'], p=round(B['p'], 3), ec=ec, d1=d1, slow=slow, eda=plan.get('eda'), close=plan.get('close'),
             hold=None if plan.get('close') is None else round((plan['close'] - B['cmin']) / 30, 1), late=late, roll=roll, bomb=roll is not None and roll[1] >= 60, roll_at=None if not roll or not plan.get('close') else roll[0] - plan['close'])
    res.append(r); print(json.dumps(r), flush=True)
rr = [r for r in res if r['roll']]
print('SUMMARY', MODE, 'bomb', sum(r['bomb'] for r in rr), '/', len(rr), 'late closes', sum(r['late'] for r in rr), 'mean planned p', round(sum(r['p'] for r in rr) / max(1, len(rr)), 3), 'D1', os.environ.get('D1'), 'SLOW', os.environ.get('SLOW'), flush=True)
