"""For each t7trace run's Power Bounces: the page model's inputs at the T7 base frame (seed, next coin, lightning phases fitted to the
logged bolts) and the emulator's bounce count. usage: t7js_prep.py RUNS.json OUT.json"""
import sys, os, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t6model import bolt_frames
out = []
for run in json.load(open(sys.argv[1])):
    rows = run['rows']; base = run['menu'] + 21
    for pb in run['pb']:
        prow = {x['f'] + base: x for x in pb['rows']}; d = pb['dconf'] + base
        allb = collections.Counter()
        for x in rows:
            for nm, mx in x['d']:
                if nm == 'bolt' and x['f'] >= 61: allb[x['f']] += 1
        for f, x in prow.items():
            for nm, mx in x['d']:
                if nm == 'bolt': allb[f] += 1
        lo, hi = 61, max(prow) + 1
        fits = [(a, b) for a in range(130) for b in range(220) if bolt_frames(a, b, lo, hi) == dict(allb)]
        coins = sorted(f for f, x in prow.items() if any(nm == 'coin' for nm, mx in x['d']) and f >= base)
        out.append(dict(seed=run['seed'], D=pb['D'], f0=base, s0=prow[base]['s0'], nc=coins[0], d=d, ph=fits[:2], bounces=pb['rolls'] + 1))
json.dump(out, open(sys.argv[2], 'w')); print(json.dumps(out))
