"""v208: Normal Boots Goombario Final Bowser T7 -> T8 end to end: a Do Nothing Close Call turn (as nbg_e2e.py, the page on the route's
T7), the page's beep pressed in the emulator; when Bowser misses, his turn to the next menu, the T8 Power Bounce target screen held, the
page fed the whole of it again (one pass from the T7 Charge) and its T8 plan (fb2PlanT7 d, frame 0 = the T7 Super Charge confirm)
pressed, the action command pressed on every bounce, the hits counted (Bowser's HP drops; his HP written to 99 first).
From states/boss_2304_nbg_t2menu.st (nb_p2_state.py; Bowser Body Slammed on T1). DIAGNOSTIC writes (setup only, labelled): gRandSeed;
Mario's jump charge 15 at the T8 menu (the route's five Super Charges; this state has had one); Bowser's HP 99 there.
Run from /tmp/claude-0/pm/bot1 with DISPLAY / M64P_* / PYTHONPATH=. as fb14_e2e.py:
  python3 nbg_e2e8.py SEEDHEX OUT URLBASE   (env PRE, K, WAIT, LATEMS, SLOWK)"""
import sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fb14_e2e import Seg, capsim, run_page, ncap
from route import *

seed = int(sys.argv[1], 16); out = sys.argv[2]; urlbase = sys.argv[3]; WAIT = int(os.environ.get('WAIT', '420'))
SERVE = os.environ.get('SERVE_ROOT', os.path.dirname(out)); rel = os.path.relpath(out, SERVE)
rng = random.Random(seed); os.makedirs(out, exist_ok=True)
VARS = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'fixtures', 'nbg_turns.json')))['vars']
r = Run('nbge8', log=False)
r.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); r.seed(seed)        # DIAGNOSTIC (setup only)
X = os.path.join(out, 'x.st'); r.e.save(X)
sa = Seg(r, os.path.join(out, 'a')); sa.load(X)
pre = int(os.environ.get('PRE', rng.randint(40, 80))); sa.idle(pre)
sa.seq(r.moves(-2) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); M = sa.n; sa.step(A)
K = int(os.environ.get('K', rng.randint(78, 100)))
while bstate(r.e) != 14 and sa.n - M < 600: sa.step(A if sa.n - M == K else 0)
sa.idle(20); sa.seq([(0, UP, 10), (A, 0, 20), (0, DOWN, 10)])
R0 = sa.n; Y = os.path.join(out, 'y.st'); r.e.save(Y)
sa.idle(WAIT); hp0 = r.e.s8(PLAYER_DATA + 2)
jA = capsim(sa.d, sa.n, os.path.join(out, 'a_cap'), seed)
framesA = ['%s/a_cap_j/%s' % (rel, f) for f in jA]
man = dict(frames=framesA, nbg=7, nbgVars=VARS, lateMs=int(os.environ.get('LATEMS', '25')), refS=ncap(R0 + 10), refM=ncap(M - 5))
res = run_page(urlbase, out, man, 't7')
evs = res.get('events', []); t0 = res.get('t0') or 0
step_of = lambda tt: ((tt - t0) * 60 / 1000 + 2) * 29.97 / 60
plans = [dict(E=step_of(e['t']), T=M + e['k'], p=e) for e in evs if e.get('ev') == 'fb2PlanP' and e.get('k') is not None and not e.get('none')]
plans = [x for x in plans if x['E'] < x['T'] and x['T'] >= R0 + 1]
row = dict(seed='%08x' % seed, pre=pre, K=K, M=M, R0=R0, nplans7=len(plans), late7=res.get('late'))
if not plans: row['t7'] = 'no plan'; print(json.dumps(row)); sys.exit(0)
P = plans[-1]['T']; row.update(k7=plans[-1]['p']['k'], pp7=plans[-1]['p'].get('pp'))
# B: from Y (step R0 on loading), the T7 Do Nothing on step P, Bowser's turn, the T8 Power Bounce target screen
sb = Seg(r, os.path.join(out, 'b')); sb.load(Y); sb.idle(P - R0 - 1); sb.step(A)
while bstate(r.e) != 13 and r.e.s8(PLAYER_DATA + 2) > 0 and sb.n < 4000: sb.step(0)
row['hp7'] = r.e.s8(PLAYER_DATA + 2); row['t7lives'] = row['hp7'] == hp0
if not row['t7lives']: print(json.dumps(row)); sys.exit(0)
r.e.w8(BSTATUS + 0x97, 15)                                                      # DIAGNOSTIC: Mario's jump charge (the route's 15)
r.set_bowser_hp(99)                                                             # DIAGNOSTIC: Bowser's HP (every hit counted)
sb.idle(20); sb.seq([(A, 0, 20)] + r.moves(1) + [(A, 0, 15)])      # the Jump submenu opens on its top (Jump): Power Bounce is 1 down
for i in range(60):
    if bstate(r.e) == 17: break
    sb.step(0)
sb.idle(5); RB = sb.n; YB = os.path.join(out, 'yb.st'); r.e.save(YB)
sb.idle(WAIT)
jB = capsim(sb.d, sb.n, os.path.join(out, 'b_cap'), seed + 1)
framesB = ['%s/b_cap_j/%s' % (rel, f) for f in jB]
nA = ncap(R0)                                              # A's pictures before step R0 (B's step 0 is step R0)
man2 = dict(man, frames=framesA[:nA] + framesB, refB=nA + ncap(RB + 10))
res2 = run_page(urlbase, out, man2, 't8')
evs2 = res2.get('events', []); t02 = res2.get('t0') or 0
step2 = lambda tt: ((tt - t02) * 60 / 1000 + 2) * 29.97 / 60                  # global steps (A's numbering: B's step j = R0 + j)
p8 = [dict(E=step2(e['t']), T=M + e['d'], p=e) for e in evs2 if e.get('ev') == 'fb2PlanT7' and e.get('d') is not None and not e.get('none')]
p8 = [x for x in p8 if x['E'] < x['T'] and x['T'] >= R0 + RB + 1]
row.update(nplans8=len(p8), late8=res2.get('late'), noEdge8=[{k: v for k, v in e.items() if k in ('why', 'pp7', 'doubt', 'states')} for e in evs2 if e.get('ev') == 'fb2NoEdge'][:3],
           confirm7=[e.get('c') for e in evs2 if e.get('ev') == 'fb2Confirm'], errors=res2.get('pageErrors') or res2.get('error'))

def bounces(D):
    """the target A on global step D (B's step D - R0), the action command on every bounce; hits = Bowser's HP drops"""
    r.load(YB)                                             # runs B's step RB
    for i in range(D - R0 - RB - 1): r.step(0)
    r.step(A); hits = 0; last = r.bowser_hp()[0]; armed = True
    for f in range(700):
        q = r.e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
        if pr: armed = False
        if q != -1: armed = True
        r.step(A if pr else 0)
        h = r.bowser_hp()[0]
        if h < last: hits += 1
        last = h
    return hits

if p8:
    c = p8[-1]; D = c['T']; row.update(d8=c['p']['d'], pp6=c['p'].get('pp7'), p6=c['p'].get('p7'), lead8=round((D - c['E']) / 29.97, 2), states8=c['p'].get('states'))
    row['hits'] = {dd: bounces(D + dd) for dd in (-1, 0, 1)}
else:
    row['hits'] = {0: bounces(R0 + RB + 1 + WAIT // 2)}; row['blind8'] = True
print(json.dumps(row))
