"""t6model.sim (the page's T6 -> T7 model, python) against t7trace.py runs (the runner's route: Lakilester alive, Do Nothing):
Bowser's AI frame, the Close Call value, and every Power Bounce roll. usage: t7check.py RUNS.json [DMG0]"""
import sys, os, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'powerbounce'))
from t6model import *
from fb2model import rand_int as ri
def replay(row):
    s = row['s0']; out = []
    for nm, mx in row['d']:
        if nm == 'step': continue
        s, v = ri(s, mx) if mx != 1 else (s, None); out.append((nm, mx, v))
    return out
DMG0 = int(sys.argv[2]) if len(sys.argv) > 2 else 15; ok = collections.Counter(); SLAM = '--slam' in sys.argv; CLAW = '--noclaw' not in sys.argv
for run in json.load(open(sys.argv[1])):
    rows = run['rows']; byf = {x['f']: x for x in rows}; bolts = collections.Counter(); ev = {}
    for x in rows:
        for nm, mx in x['d']:
            if nm == 'bolt': bolts[x['f']] += 1
    coins = [x['f'] for x in rows if any(nm == 'coin' for nm, mx in x['d']) and x['f'] >= 61]
    for x in rows:
        for nm, mx, v in replay(x):
            if nm == 'evt': ev.setdefault('E', x['f']); ev.setdefault('evt', []).append((mx, v))
            if nm.startswith('8027'): ev['T'] = x['f']; ev['cc'] = v
    EP = run['P'] - 1 + 13                       # t7trace's A is on frame P - 1 (M-relative)
    m = sim(byf[61]['s0'], 61, None, None, dict(bolts), coins[0], SLAM, CLAW, E=EP, dmg0=DMG0)
    lucky = ev.get('cc', 99) < 30
    print(run['seed'], 'E', ev.get('E'), 'model E', EP, 'atk', m['attack'], 'cc', ev.get('cc'), m['cc'], 'lucky', lucky, 'T7menu', run['menu'], 'model', m.get('menu'))
    ok['ai+cc', ev.get('E') == EP and ev.get('cc') == m['cc']] += 1
    if not lucky: continue
    base = run['menu'] + 21
    for pb in run['pb']:
        d = pb['dconf'] + base; prow = {x['f'] + base: x for x in pb['rows']}; allb = collections.Counter(bolts)
        for f, x in prow.items():
            for nm, mx in x['d']:
                if nm == 'bolt': allb[f] += 1
        rolls = [(f - d, v) for f in sorted(prow) if f >= d for nm, mx, v in replay(prow[f]) if nm == 'pbroll']
        mm = sim(byf[61]['s0'], 61, None, d, dict(allb), coins[0], SLAM, CLAW, E=EP, dmg0=DMG0)
        g = mm['rolls'] == rolls; ok['pb', g] += 1
        print('   D %d d %d emu rolls %s (%d bounces) model %s (%d) %s' % (pb['D'], d, [v for _, v in rolls], len(rolls) + 1, [v for _, v in mm['rolls']], mm['bounces'], g))
print(dict(ok))
