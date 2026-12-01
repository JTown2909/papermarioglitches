"""v209: Normal Boots Goombario Final Bowser T2 -> T3 in one page pass (the reader after Goombario's Charge): T2 Super Charge,
Goombario's Charge confirmed GD frames after his target screen (fixed, not the page's beep), his box left to run out, Bowser's turn
to the T3 menu (Mario's HP written to 10 first so a hit does not end the run), then T3's Super Charge and Goombario's target screen
held WAIT frames. The page (route step T2) is fed all of it; the row lists its Charge reads and plans by turn.
DIAGNOSTIC writes (setup only): gRandSeed; Mario's HP 10 at T2's partner menu.
Run from /tmp/claude-0/pm/bot1 as nbg_e2e.py:  python3 nbg_e2e23.py SEEDHEX OUT URLBASE   (env GD 40, WAIT 300)"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fb14_e2e import Seg, capsim, run_page, ncap
from route import *
seed = int(sys.argv[1], 16); out = sys.argv[2]; urlbase = sys.argv[3]
GD = int(os.environ.get('GD', '40')); WAIT = int(os.environ.get('WAIT', '300'))
SERVE = os.environ.get('SERVE_ROOT', os.path.dirname(out)); rel = os.path.relpath(out, SERVE); os.makedirs(out, exist_ok=True)
VARS = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'fixtures', 'nbg_turns.json')))['vars']
r = Run('nbge23', log=False); r.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); r.seed(seed)   # DIAGNOSTIC (setup only)
X = os.path.join(out, 'x.st'); r.e.save(X); sa = Seg(r, os.path.join(out, 'a')); sa.load(X)
def turn(tag):
    sa.idle(50); sa.seq(r.moves(-2) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); M = sa.n; sa.step(A)
    while bstate(r.e) != 14 and sa.n - M < 600: sa.step(A if sa.n - M == 90 else 0)
    sa.idle(20); sa.seq([(A, 0, 25), (0, DOWN, 25), (0, DOWN, 25), (A, 0, 10)])
    for i in range(60):
        if bstate(r.e) == 17: break
        sa.step(0)
    return M
M2 = turn('t2'); r.e.w8(PLAYER_DATA + 2, 10)                                    # DIAGNOSTIC: Mario's HP 10
sa.idle(GD); G2 = sa.n; sa.step(A)
while bstate(r.e) != 13 and sa.n - G2 < 3000: sa.step(0)
row = dict(seed='%08x' % seed, M2=M2, G2=G2, t3menu=sa.n, hp=r.e.s8(PLAYER_DATA + 2))
M3 = turn('t3'); sa.idle(WAIT); row['M3'] = M3
jpg = capsim(sa.d, sa.n, os.path.join(out, 'a_cap'), seed)
man = dict(frames=['%s/a_cap_j/%s' % (rel, f) for f in jpg], nbg=2, nbgVars=VARS, lateMs=int(os.environ.get('LATEMS', '25')), refS=ncap(G2 - 20), refM=ncap(M2 - 5))
res = run_page(urlbase, out, man, 'nbg23')
evs = res.get('events', []); t0 = res.get('t0') or 0
step_of = lambda tt: round(((tt - t0) * 60 / 1000 + 2) * 29.97 / 60)
keep = ('chargeTrigger', 'chargeLock', 'chargeNoLock', 'chargeNotSeen', 'chargeFalseTrigger', 'fb2Lock', 'fb2NbgHide', 'fb2Confirm', 'fb2NbgTurn', 'fb2StepByConfirm', 'chargeMaps')
row['ev'] = [dict(step=step_of(e['t']), ev=e['ev'], **{k: e[k] for k in ('hyps', 'states', 'c', 'best', 'ratio', 'why', 'to', 'from', 'm', 'base') if k in e}) for e in evs if e.get('ev') in keep]
row['plans'] = [(step_of(e['t']), e.get('k'), e.get('pp')) for e in evs if e.get('ev') == 'fb2PlanP' and e.get('k') is not None][-3:]
row['errors'] = res.get('pageErrors') or res.get('error')
json.dump(row, open(os.path.join(out, 'row.json'), 'w')); print(json.dumps(row))
