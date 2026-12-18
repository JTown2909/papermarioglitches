"""DIAGNOSTIC end to end, Lava Piranha Bow route T2 -> T3: T2's menu coin (IDLE2 frames) -> relock + T2 plan (x5, the kill) and the carried
T3 candidates (GLB.lpCarry over the T2 states x the press spread); the emulator presses T2 on the plan's frame + e (e from the press
spread), runs the phase change to T3's menu, reads IDLE3 frames of its coin -> GLB.carryWeigh -> the T3 plan (x7); the emulator goes to
the target screen and presses on it. usage: e2e_bow.py N  env RS, IDLE2 (600), IDLE3 (60), AIM (0.9), JIT (0.3)"""
import sys, json, random, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
N = int(sys.argv[1]); rng = random.Random(int(os.environ.get('RS', '1'))); JIT = float(os.environ.get('JIT', '0.3'))
IDLE2 = int(os.environ.get('IDLE2', '600')); IDLE3 = int(os.environ.get('IDLE3', '60')); W = 20000
C2 = dict(v=70, H0=48, P=39, B=6, hp=19); C3 = dict(v=70, H0=48, P=39, B=8, hp=40)
INV = pow(0x5D588B65, -1, 1 << 32); back = lambda s: ((s - 1) * INV) & 0xFFFFFFFF
e = new_emu('eb')
def node(q): r = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_bow.js')], input=json.dumps(q), capture_output=True, text=True); return json.loads(r.stdout)
def step(b=0, x=0, y=0, ev=None):
    global s, f
    e.step(b, x, y, 2)
    for c in e.dbg_events():
        mx = sval(c['a0']); s, v = rand_int(s, mx)
        if c['ra'] == 0x80146d54 and ev is not None:
            ev.append(dict(f=f + rng.uniform(-JIT, JIT), d=True, c=0.9))
            if v >= 70: ev.append(dict(f=f + 24 + rng.uniform(-JIT, JIT), d=False, c=0.9))
    s = e.u32(SEED); f += 1
res = []
for t in range(N):
    seed = rng.getrandbits(32); n0 = rng.randrange(W); a = seed
    for i in range(n0): a = back(a)
    e.dbg_log(0); e.load(H + 'st/lpb_t2.st'); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events(); s = seed; f = 0
    ev2 = []
    for i in range(IDLE2): step(ev=ev2)
    q2 = node(dict(mode='t2', anchor=a, W=W, events=sorted([x for x in ev2 if x['f'] < IDLE2 - 2], key=lambda x: x['f']), c2=C2, need2=5, **{'from': IDLE2 + 20}))
    eT = rng.choices([-1, 0, 1], [0.25, 0.5, 0.25])[0]; A2 = q2['A'] + eT
    hp0 = [x['hp'] for x in enemies(e)]; press = {A2} | {A2 + 48 - (3 if k <= 3 else 2) + 39 * k for k in range(8)}
    while f < A2 + 300: step(A if f in press else 0)
    hits2 = 19 - max(0, enemies(e)[0]['hp']) if enemies(e) else None
    while not (bstate(e) == 13 and e.s16(GAME_MODE) != GM_WORLD) and f < A2 + 1500: step()
    menuF = f; truth = [c for c in q2['cands'] if c['at'] == menuF and c['s'] == e.u32(SEED)]
    ev3 = []
    for i in range(IDLE3): step(ev=ev3)
    nav = f
    q3 = node(dict(mode='t3', cands=q2['cands'], events=sorted([x for x in ev3 if x['f'] < f - 2], key=lambda x: x['f']), c3=C3, need3=7, aim=float(os.environ.get('AIM', '0.9')), **{'from': f + 45}))
    for b, w in ((A, 15), (0, 0), (0, 0)):
        pass
    step(A); [step() for i in range(15)]; step(0, 0, -80); [step() for i in range(10)]; step(A); [step() for i in range(10)]
    if bstate(e) != 17: res.append(dict(t=t, fail='not on the target screen', bs=bstate(e))); print(json.dumps(res[-1]), flush=True); continue
    eT3 = rng.choices([-1, 0, 1], [0.25, 0.5, 0.25])[0]; A3 = q3['A'] + eT3; e.save('/dev/shm/eb_t3_%d.st' % os.getpid()); f3 = f; n = 0
    for LD in (lambda k: 3 if k <= 3 else 2, lambda k: 2, lambda k: 3 if k <= 1 else 2):     # the best of 3 press schemes (a press draws nothing)
        e.load('/dev/shm/eb_t3_%d.st' % os.getpid()); f = f3; last = [x['hp'] for x in enemies(e)]; m = 0
        press = {A3} | {A3 + 48 - LD(k) + 39 * k for k in range(12)}
        while f < A3 + 48 + 39 * 12:
            e.step(A if f in press else 0, 0, 0, 2); f += 1; hp = [x['hp'] for x in enemies(e)]
            if any(x > y for x, y in zip(last, hp)): m += 1
            last = hp
            if f > A3 + 48 and bstate(e) not in (17, 18): break
        n = max(n, m)
        if n >= 7: break
    r = dict(t=t, seed='%08x' % seed, n0=n0, T2=dict(A=q2['A'], e=eT, p=round(q2['p'], 3), top=round(q2['top'], 3), hits=hits2, cands=len(q2['cands']), truthIn=bool(truth)),
             T3=dict(menu=menuF, A=q3['A'], wait=round((q3['A'] - menuF) / 30, 1), e=eT3, p7=round(q3['p'], 3), p6=round(q3['p6'], 3), top=round(q3['top'], 3), hits=n, ok=n >= 7))
    res.append(r); print(json.dumps(r), flush=True)
ok = [r for r in res if r.get('T3', {}).get('ok')]
print('SUMMARY bow T3 x7 ok', len(ok), '/', len(res), 'carried truth in', sum(1 for r in res if r.get('T2', {}).get('truthIn')), 'mean p7', round(sum(r['T3']['p7'] for r in res if 'T3' in r) / max(1, len(res)), 3), 'IDLE3', IDLE3, flush=True)
