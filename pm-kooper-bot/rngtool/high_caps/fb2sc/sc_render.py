"""High Caps phase 2 strat (T2 Super Charge + Do Nothing, T3 Power Bounce): one render from Mario's T2 menu to the T3 Power Bounce
target screen, for the page (the capture simulation) and the emulator check of the page's plan.
From states/boss_2304_nbg_t2menu.st (Normal Boots, Goombario, Mario on 2 HP; DIAGNOSTIC: gRandSeed written after the load, setup only):
PRE idle frames, Mario's Super Charge (confirm = step M), its "+3" popup closed with A on M + K, the partner menu, Strategies ->
Do Nothing confirmed GD frames after the list opens (step G), Bowser's turn to the T3 menu (or a KO / the Life Shroom), T3PRE idle,
Power Bounce's target screen (step RB, saved as OUT/y.st for the press check), held WAIT frames. Screens grabbed every step (Glide64 on an
800x600 X display), then fb2_route/t6_capsim.py -> OUT/a_cap_j/*.jpg; OUT/truth.json: the steps, the seed before each step.
Run from /tmp/claude-0/pm/bot1: DISPLAY=:N M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so
M64P_R4300=0 PYTHONPATH=. python3 sc_render.py SEEDHEX OUT   (env PRE, K, GD, T3PRE, WAIT, HP, KEEP)"""
import sys, os, json, random
RNG = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RNG, 'fb2_route'))
from fb14_e2e import Seg, capsim
from route import *
seed = int(sys.argv[1], 16); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
rng = random.Random(seed)
env = lambda k, d: int(os.environ.get(k, d))
PRE, K, GD, T3PRE, WAIT, HP = env('PRE', rng.randint(40, 80)), env('K', rng.randint(80, 100)), env('GD', rng.randint(20, 90)), env('T3PRE', rng.randint(40, 90)), env('WAIT', 600), env('HP', 0)
r = Run('hcscr', log=False)
r.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); r.seed(seed)        # DIAGNOSTIC (setup only)
if HP > 0: r.e.w8(PLAYER_DATA + 2, HP)                                               # DIAGNOSTIC: Mario's HP
X = os.path.join(out, 'x.st'); r.e.save(X)
sa = Seg(r, os.path.join(out, 'a')); sa.load(X)
sa.idle(PRE)
sa.seq(r.moves(-2) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); M = sa.n; sa.step(A)       # Super Charge
while bstate(r.e) != 14 and sa.n - M < 600: sa.step(A if sa.n - M == K else 0)
sa.idle(10); sa.seq([(0, UP, 10), (A, 0, 20), (0, DOWN, 10)]); sa.idle(GD)
G = sa.n; sa.step(A)                                                                   # Do Nothing
hp0 = r.e.s8(PLAYER_DATA + 2)
while bstate(r.e) != 13 and sa.n - G < 1500: sa.step(0)
menu3 = sa.n
sa.idle(T3PRE)
sa.seq(r.moves(0) + [(A, 0, 25)] + r.moves(1) + [(A, 0, 20)])
for i in range(60):
    if bstate(r.e) == 17: break
    sa.step(0)
assert r.e.s16(BSTATUS + 0x17C) == 32, 'not on the Power Bounce'
RB = sa.n; r.e.save(os.path.join(out, 'y.st'))                                          # the emulator runs step RB on loading y.st
sa.idle(WAIT)
truth = dict(seed='%08x' % seed, PRE=PRE, K=K, GD=GD, T3PRE=T3PRE, M=M, G=G, menu3=menu3, RB=RB, n=sa.n, hp0=hp0, hp3=r.e.s8(PLAYER_DATA + 2),
             chg=r.e.s8(BSTATUS + 0x97), s61='%08x' % sa.s0[M + 61], s0=['%08x' % s for s in sa.s0])
json.dump(truth, open(os.path.join(out, 'truth.json'), 'w'))
jpg = capsim(sa.d, sa.n, os.path.join(out, 'a_cap'), seed)
print(json.dumps({k: v for k, v in truth.items() if k != 's0'}, ), len(jpg))
