"""Normal Boots Goombario Final Bowser: does the page read Mario's Super Charge in phase 2 with Goombario out?
From states/boss_2304_nbg_t2menu.st (nb_p2_state.py; DIAGNOSTIC: gRandSeed written there, setup only): PRE idle frames,
Mario's Super Charge (confirm on step M), its "+3" popup closed with A on M + K, Goombario: Abilities -> Charge -> target A,
then WAIT idle frames. Rendered (Glide64) -> t6_capsim.py -> the built page (test_fb14_page.js, the Ultra Boots T1 Charge
step: its Charge reader and fresh lock) -> the lock's rays seed against the true one (the seed before step M + 13).
Prints one JSON line. Run from /tmp/claude-0/pm/bot1 with DISPLAY / M64P_* / PYTHONPATH=. as fb14_e2e.py:
  python3 nbg_probe.py SEEDHEX OUT URLBASE [WHEEL SUB]"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fb14_e2e import Seg, capsim, run_page, ncap
from route import *

seed = int(sys.argv[1], 16); out = sys.argv[2]; urlbase = sys.argv[3]
wheel = int(sys.argv[4]) if len(sys.argv) > 4 else 0; sub = int(sys.argv[5]) if len(sys.argv) > 5 else 2
SERVE = os.environ.get('SERVE_ROOT', os.path.dirname(out)); rel = os.path.relpath(out, SERVE)
rng = random.Random(seed); os.makedirs(out, exist_ok=True)
r = Run('nbg', log=False)
r.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); r.seed(seed)        # DIAGNOSTIC (setup only)
X = os.path.join(out, 'x.st'); r.e.save(X)
sa = Seg(r, os.path.join(out, 'a')); sa.load(X)
pre = rng.randint(40, 80); sa.idle(pre)
items = r.moves(wheel) + [(A, 0, 20)] + r.moves(sub) + [(A, 0, 15)]
sa.seq(items); M = sa.n; sa.step(A)
K = rng.randint(78, 100)
while bstate(r.e) != 14 and sa.n - M < 600: sa.step(A if sa.n - M == K else 0)
ch = r.e.s8(r.e.u32(BSTATUS + 0xD8) + 0x220) if False else None
sa.idle(20)
sa.seq([(A, 0, 25), (0, DOWN, 25), (0, DOWN, 25), (A, 0, 10)])                     # Goombario: Abilities, Charge
for i in range(60):
    if bstate(r.e) == 17: break
    sa.step(0)
sa.idle(5); R0 = sa.n
sa.idle(int(os.environ.get('WAIT', '300')))
truth = '%08x' % sa.s0[M + 13]
jpg = capsim(sa.d, sa.n, os.path.join(out, 'a_cap'), seed)
man = dict(frames=['%s/a_cap_j/%s' % (rel, f) for f in jpg], step='charge', turn=1, lateMs=int(os.environ.get('LATEMS', '25')), fbc9='skip',
           refS=ncap(R0 + 10))
res = run_page(urlbase, out, man, 'nbg')
ev = res.get('events', [])
locks = [e for e in ev if e.get('ev') in ('chargeLock', 'chargeNoLock', 'chargeTrigger', 'chargeNotSeen', 'chargeError', 'fb14Lock')]
best = [e.get('best', {}).get('seed') for e in ev if e.get('ev') == 'chargeLock']
print(json.dumps(dict(seed='%08x' % seed, pre=pre, M=M, K=K, R0=R0, n=sa.n, truth=truth, best=best, ok=truth in best,
                      events=[{k: v for k, v in e.items() if k not in ('gaps',)} for e in locks], errors=res.get('pageErrors') or res.get('error'))))
