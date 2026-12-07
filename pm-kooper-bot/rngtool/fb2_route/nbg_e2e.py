"""v208: Normal Boots Goombario Final Bowser, one Close Call turn end to end: emulator renders -> the capture simulation -> the built
page (test_fb14_page.js on the route's turn NBG) -> the page's plan pressed in the emulator (and one frame either side).
From states/boss_2304_nbg_t2menu.st (nb_p2_state.py; DIAGNOSTIC: gRandSeed written there, setup only; Bowser Body Slammed on T1):
PRE idle frames, Mario's Super Charge (confirm on step M), its "+3" popup closed with A on M + K, then Goombario's lever screen
held WAIT frames with no input: MOVE donothing = the Strategies list on Do Nothing (the page's turn 6 by default), charge = his
Charge target screen (turn 2). The page is told the state's own Bowser vars (fixtures/nbg_turns.json; the turn's own vars would
be T6's). The press: the page's last fb2PlanP plan made before its own frame, on step M + k; Bowser's turn played out, Mario's
HP after it (2 before: any hit is a fall).
Run from /tmp/claude-0/pm/bot1 with DISPLAY / M64P_* / PYTHONPATH=. as fb14_e2e.py:
  python3 nbg_e2e.py SEEDHEX MOVE OUT URLBASE   (env NBG turn, PRE, K, WAIT, LATEMS, SLOWK)"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fb14_e2e import Seg, capsim, run_page, ncap
from route import *

seed = int(sys.argv[1], 16); MOVE = sys.argv[2]; out = sys.argv[3]; urlbase = sys.argv[4]
NBG = int(os.environ.get('NBG', '2' if MOVE == 'charge' else '6')); WAIT = int(os.environ.get('WAIT', '420'))
SERVE = os.environ.get('SERVE_ROOT', os.path.dirname(out)); rel = os.path.relpath(out, SERVE)
rng = random.Random(seed); os.makedirs(out, exist_ok=True)
VARS = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'fixtures', 'nbg_turns.json')))['vars']
r = Run('nbge', log=False)
r.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); r.seed(seed)        # DIAGNOSTIC (setup only)
X = os.path.join(out, 'x.st'); r.e.save(X)
sa = Seg(r, os.path.join(out, 'a')); sa.load(X)
pre = int(os.environ.get('PRE', rng.randint(40, 80))); sa.idle(pre)
sa.seq(r.moves(-2) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); M = sa.n; sa.step(A)       # Super Charge
K = int(os.environ.get('K', rng.randint(78, 100)))
while bstate(r.e) != 14 and sa.n - M < 600: sa.step(A if sa.n - M == K else 0)
sa.idle(20)
if MOVE == 'donothing': sa.seq([(0, UP, 10), (A, 0, 20), (0, DOWN, 10)])
else:
    sa.seq([(A, 0, 25), (0, DOWN, 25), (0, DOWN, 25), (A, 0, 10)])
    for i in range(60):
        if bstate(r.e) == 17: break
        sa.step(0)
    sa.idle(5)
R0 = sa.n; Y = os.path.join(out, 'y.st'); r.e.save(Y)
# v255: Press-A mode (the page's default Close Call setting since v214): Goombario's Charge is confirmed on its target screen whenever the
# runner likes (CONF frames on, random 15-45), then the page beeps the A that closes his box; BOXA=0 keeps the old wait mode (the target
# screen held, the confirm itself the lever)
BOXA = MOVE == 'charge' and os.environ.get('BOXA', '1') == '1'
C = None
if BOXA: C = R0 + int(os.environ.get('CONF', rng.randint(15, 45))); sa.idle(C - R0); sa.step(A)
sa.idle(WAIT)
hp0 = r.e.s8(PLAYER_DATA + 2)
jpg = capsim(sa.d, sa.n, os.path.join(out, 'a_cap'), seed)
man = dict(frames=['%s/a_cap_j/%s' % (rel, f) for f in jpg], nbg=NBG, nbgVars=VARS, lateMs=int(os.environ.get('LATEMS', '25')), refS=ncap(R0 + 10), refM=ncap(M - 5))
res = run_page(urlbase, out, man, 'nbg')
evs = res.get('events', []); t0 = res.get('t0') or 0
step_of = lambda tt: ((tt - t0) * 60 / 1000 + 2) * 29.97 / 60
plans = [dict(E=step_of(e['t']), T=M + e['k'], p=e) for e in evs if e.get('ev') == 'fb2PlanP' and e.get('k') is not None and not e.get('none')]
plans = [x for x in plans if x['E'] < x['T'] and x['T'] >= (C + 1 if C is not None else R0 + 1)]
cur = plans[-1] if plans else None

def outcome(P):
    r.load(Y)                                   # runs step R0
    n = R0 + 1
    if C is not None:                           # v255: Goombario's Charge confirmed on step C, as rendered
        while n < C: r.step(0); n += 1
        r.step(A); n += 1
    while n < P: r.step(0); n += 1
    r.step(A)                                   # the confirm (wait mode) or the box A (Press-A mode) on step P
    for f in range(3000):
        if bstate(r.e) == 13 or r.e.s8(PLAYER_DATA + 2) <= 0: break
        r.step(0)
    return r.e.s8(PLAYER_DATA + 2)

row = dict(seed='%08x' % seed, move=MOVE, boxA=BOXA, conf=C, nbg=NBG, pre=pre, K=K, M=M, R0=R0, truth61='%08x' % sa.s0[M + 61],
           locks=[{k: v for k, v in e.items() if k in ('ev', 'hyps', 'pairs', 'states', 'lockAfterRaysMs', 'best')} for e in evs if e.get('ev') in ('chargeLock', 'chargeNoLock', 'chargeNotSeen', 'fb2Lock')],
           nplans=len(plans), errors=res.get('pageErrors') or res.get('error'), late=res.get('late'))
if cur:
    P = cur['T']; row.update(k=cur['p']['k'], p=cur['p'].get('p'), pp=cur['p'].get('pp'), win=cur['p'].get('win'), P=P, lead_s=round((P - cur['E']) / 29.97, 2))
    row['hp'] = {d: outcome(P + d) for d in (-1, 0, 1)}; row['lives'] = row['hp'][0] == hp0
else:
    row['hp'] = {0: outcome((C + 30) if C is not None else R0 + 1 + WAIT // 2)}; row['lives'] = row['hp'][0] == hp0; row['blind'] = True
json.dump(row, open(os.path.join(out, 'row.json'), 'w')); print(json.dumps(row))
