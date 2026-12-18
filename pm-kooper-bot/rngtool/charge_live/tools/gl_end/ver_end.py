"""gl_end copy of ../glpb/ver.py: BOLTS=1 fits Final Bowser's lightning phases per run (cc_model.bolt_phases) and runs gbm with them as `pre`.
DIAGNOSTIC model check: from a target-screen state (bs 17), N trials: seed written at frame 0 (random), the target A on frame d (random
0..DMAX), A presses LEAD frames before each landing; every draw logged; gbm.bounces from (seed, the coin's tick) must give the same draws
(frame, max) through the chain's end and the same hit count (enemy HP drops). usage: ver.py STATE CFG N [k=v cfg overrides] env DMAX, LEAD, TGT"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common_end import *
from gbm import *
from cfgs_end import CFG
from cc_model import bolts, bolt_phases
ST, name, N = sys.argv[1], sys.argv[2], int(sys.argv[3]); cfg = dict(CFG[name])
for a in sys.argv[4:]: k, v = a.split('='); cfg[k] = int(v)
DMAX = int(os.environ.get('DMAX', '60')); LEAD = int(os.environ.get('LEAD', '3')); rng = random.Random(int(os.environ.get('RS', '1')))
e = new_emu('ver')
res = []
for t in range(N):
    e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2)
    seed = rng.getrandbits(32); e.w32(SEED, seed); e.w32(SEED2, seed); d = rng.randint(0, DMAX)
    e.dbg_log(1); e.dbg_events()
    H0, P = cfg['H0'], cfg['P']; press = {d} | {d + H0 - LEAD + P * k for k in range(60)}
    act = []; s = seed; hp0 = [x['hp'] for x in enemies(e)]; last = hp0; hpd = []; f = 0; quiet = 0
    while f < d + H0 + P * 60:
        e.step(A if f in press else 0, 0, 0, 2)
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx)
            if c['ra'] != STEP_RA: act.append((f, mx, hex(c['ra'])))
        hp = [x['hp'] for x in enemies(e)]
        dd = [a - b for a, b in zip(last, hp)]
        if any(x > 0 for x in dd): hpd.append((f - d, max(dd)))
        last = hp; f += 1
        if f > d + H0 and bstate(e) not in (17, 18): break
    ok = None; cfgs = [cfg]
    if os.environ.get('BOLTS'):
        bf = [x[0] for x in act if x[2] == '0xe00bc194']
        cfgs = [dict(cfg, pre=bolts(*ph)) for ph in bolt_phases(bf, max(x[0] for x in act) + 1)][:4] or [cfg]
        act = [x for x in act]
    for nc in [(c_, n_) for c_ in cfgs for n_ in range(0, 49)]:
        cf, nc = nc
        tr = []; n = bounces(seed, nc, d, cf, tr)
        lastf = tr[-1][0] if tr else 0
        a2 = [(x[0], x[1]) for x in act if x[0] <= lastf]
        if tr == a2: ok = (nc, n); break
    r = dict(t=t, seed='%08x' % seed, d=d, hits=len(hpd), model=ok[1] if ok else None, nc=ok[0] if ok else None, hpd=hpd)
    if not ok:
        coin = [x[0] for x in act if x[2].endswith('6d54')]; nc = coin[0] if coin else 0
        tr = []; n = bounces(seed, nc, d, cfg, tr); a2 = [x for x in act if x[0] <= (tr[-1][0] if tr else 0) + 3]
        i = next((i for i, (p, q) in enumerate(zip(tr, a2)) if p != (q[0], q[1])), min(len(tr), len(a2)))
        r.update(bad=True, modeln=n, at=i, mod=tr[max(0, i - 2):i + 3], act=a2[max(0, i - 2):i + 3])
    res.append(r); print(json.dumps(r), flush=True)
good = sum(1 for r in res if r.get('model') is not None and r['model'] == r['hits'])
print('SUMMARY', name, ST.split('/')[-1], 'match', good, '/', N, 'hits', sorted(r['hits'] for r in res))
