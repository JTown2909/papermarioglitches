"""DIAGNOSTIC end to end (emulator + the page's model): from a bounce turn's target-screen state, the seed written at frame 0 (random),
20 s idle logging the coin's draws -> the coin's spin starts (a start on every draw; a start without one 24 frames after a shine), timing
jitter +-JIT frames; the anchor = the seed stepped back n0 (random in [0, W)) draws; GLB.relock + plan (node js/e2e_plan.js) -> the planned
target A; the state again with the same seed, A pressed on the planned frame (and on +-1: the press spread), the action command on every
landing -> hits vs the needed count. usage: e2e.py STATE CFGJSON NEED N [W]  env RS, JIT, KIND"""
import sys, json, random, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
ST, cfg, NEED, N = sys.argv[1], json.loads(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); W = int(sys.argv[5]) if len(sys.argv) > 5 else 20000
rng = random.Random(int(os.environ.get('RS', '1'))); JIT = float(os.environ.get('JIT', '0.3')); KIND = os.environ.get('KIND') or None; IDLE = int(os.environ.get('IDLE', '600'))
e = new_emu('e2e')
def back(s): 
    INV = pow(0x5D588B65, -1, 1 << 32); return ((s - 1) * INV) & 0xFFFFFFFF
res = []
for t in range(N):
    seed = rng.getrandbits(32); n0 = rng.randrange(W)
    e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    ev = []; s = seed
    for f in range(IDLE):
        e.step(0, 0, 0, 2)
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx)
            if c['ra'] == 0x80146d54:
                ev.append(dict(f=f + rng.uniform(-JIT, JIT), d=True, c=0.9))
                if v >= 70: ev.append(dict(f=f + 24 + rng.uniform(-JIT, JIT), d=False, c=0.9))
    ev = sorted([x for x in ev if x['f'] < IDLE - 2], key=lambda x: x['f'])
    a = seed
    for i in range(n0): a = back(a)
    q = dict(anchor=a, W=W, events=ev, kind=KIND, c=cfg, need=NEED, frm=None, N=900, aim=0.9); q['from'] = IDLE + 20
    out = json.loads(subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_plan.js')], input=json.dumps(q), capture_output=True, text=True).stdout)
    if 'A' not in out: res.append(dict(t=t, fail=out)); print(json.dumps(res[-1]), flush=True); continue
    hits = {}
    LEADS = [lambda k: 3 if k <= 3 else 2, lambda k: 2, lambda k: 3 if k <= 1 else 2]     # the press itself draws nothing: the best of 3 press schemes = the RNG's count (a missed action command ends the chain)
    for dA in (-1, 0, 1):
        A_ = out['A'] + dA; best = 0
        for LD in LEADS:
            e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed)
            H0, P = cfg['H0'], cfg['P']; press = {A_} | {A_ + H0 - LD(k) + P * k for k in range(40)}; last = [x['hp'] for x in enemies(e)]; n = 0
            for f in range(A_ + H0 + P * 40):
                e.step(A if f in press else 0, 0, 0, 2)
                hp = [x['hp'] for x in enemies(e)]
                if any(a_ > b_ for a_, b_ in zip(last, hp)): n += 1
                last = hp
                if f > A_ + H0 and bstate(e) not in (17, 18): break
            best = max(best, n)
            if best >= NEED and dA != 0: break
        hits[dA] = best
    r = dict(t=t, seed='%08x' % seed, n0=n0, A=out['A'], fromMenu=round(out['A'] / 30, 1), p=round(out['p'], 3), top=round(out['top'], 3), nS=out['nS'], ms=out['ms'], need=NEED, hits=hits, ok=hits[0] >= NEED)
    res.append(r); print(json.dumps(r), flush=True)
    if os.environ.get('DUMP'):
        with open(os.environ['DUMP'], 'a') as fh: fh.write(json.dumps(dict(state=ST.split('/')[-1], q=q, out=dict(A=out['A'], p=out['p'], top=out['top']), hits=hits, seed='%08x' % seed, n0=n0)) + '\n')
ok = [r for r in res if r.get('ok')]
print('SUMMARY', ST.split('/')[-1], 'need', NEED, 'ok', len(ok), '/', len(res), 'mean p', round(sum(r.get('p', 0) for r in res) / max(1, len(res)), 3), 'spread ok', sum(1 for r in res if 'hits' in r and all(v >= NEED for v in r['hits'].values())), flush=True)
