"""gl_end: Final Bowser phase 2 T2 (the 'not over yet' box, Bowser under 50%): AI on the box-closing A (K) + 9, Close Call on the AI +
52 / 62 / 55. The turn's other draws (reticle, shot sparks, the box's rand_int(15) x 14, the lightning) are taken from the log as
fixed (frame, max) - the check is the AI / Close Call placement and the coin. usage: t2_check.py LOG"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cc_model import run
ok = n = 0
for line in open(sys.argv[1]):
    r = json.loads(line)
    if not r['cc']: continue
    n += 1; K = r['K']
    act = [(d[0], d[1], d[2]) for d in r['draws'] if d[0] <= r['cc'][0]]
    fixed = {}
    for d in r['draws']:
        if d[3] in ('8023867c', 'e00861ec', '8012978c', 'e00bc194') and d[0] <= r['cc'][0]: fixed.setdefault(d[0], []).append(d[1])
    pre = lambda f: fixed.get(f, [])
    good = None
    for nc in range(49):
        tr = []; atk, v, fcc = run(int(r['seed'], 16), nc, K, 9, dict(slam=52, claw=62, fire=55), pre=pre, trace=tr, starrod=True)
        if tr == act: good = (atk, v); break
    ok += bool(good); print(r['seed'], r['D'], good)
print('T2 model', ok, '/', n)
