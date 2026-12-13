"""After v284 (README "After v284: 10:08 phase 1 on the emulator"): Final Bowser phase 1 T1 (Charge mashed, Lakilester Spiny Flip thrown with A on the aim, Bowser T1, guard) on the emulator, per-frame RNG index from eff17da7, to compare with the 10:08 seed watch. Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 PYTHONPATH=. ; env W1 W2 (partner menu waits), W3 (frames before the target A: the first A after the target screen opens is ignored, 2 puts the confirm on 118), KS / IDX0 (seed write frame / index), KEND. DIAGNOSTIC (setup only): gRandSeed written at page frame KS to the watch's index.
args: C T R G OUT  (C idle before the Charge confirm; throw A at confirm+T after R frames of stick right from the confirm; guard A at AI+G, G<0 none)"""
import sys, os, json
sys.path.insert(0, '/home/user/papermarioglitches/pm-kooper-bot/rngtool/fb2_route')
from route import *
C, T, R, G = map(int, sys.argv[1:5]); out = sys.argv[5]
KS = int(os.environ.get('KS', '62')); IDX0 = int(os.environ.get('IDX0', '168'))
r = Run('pw'); e = r.e
def stepx(b=0, x=0):
    s0 = e.u32(SEED); e.step(b, x, 0, 2); d = []
    for ev in e.dbg_events(): d.append((NAMES.get(ev['ra'], '%08x' % ev['ra']), ev['a0'] if ev['a0'] < 0x80000000 else ev['a0'] - (1 << 32)))
    r.rows.append(dict(f=r.f, b=b, bs=bstate(e), s0=s0, d=d)); r.f += 1
r.load(os.environ.get('P1_STATE', '/tmp/claude-0/pm/bot1/states/boss_2303_p1r_menu.st')); r.seed(0xeff17da7)
r.idle(30); r.charge(C, wheel=0, sub=2); c0 = r.marks['charge']
s = 0xeff17da7
for i in range(IDX0): s = adv(s)
n = 0
def pk(): return r.f - c0
while bstate(e) != 14 and n < 600:
    if pk() == KS: r.seed(s)
    stepx(A if (n >= 20 and (n - 20) % 2 == 0) else 0); n += 1
W1 = int(os.environ.get('W1', '10')); W2 = int(os.environ.get('W2', '8'))
for k in range(W1): stepx()
stepx(A)
for k in range(W2): stepx()
stepx(A)
n = 0
while bstate(e) != 17 and n < 120: stepx(); n += 1
for k in range(int(os.environ.get('W3', '2'))): stepx()
P = r.f; stepx(A)
for k in range(T - 1): stepx(0, 70 if k < R else 0)
stepx(A)
ai = None; n = 0
while not (bstate(e) == 13 and n > 200) and n < 3000:
    b = A if (ai is not None and G >= 0 and r.f == ai + G) else 0
    stepx(b); n += 1
    if ai is None and any(nm == 'evt' and mx == 80 for nm, mx in r.rows[-1]['d']): ai = r.rows[-1]['f']
while r.f - c0 < int(os.environ.get('KEND', '480')): stepx()
IDX = {}; x = 0xeff17da7
for k in range(9000): IDX.setdefault(x, k); x = adv(x)
rows = [dict(k=x['f'] - c0, i=IDX.get(x['s0'], -1), bs=x['bs'], d=[(a, b) for a, b in x['d'] if a != 'step']) for x in r.rows if x['f'] >= c0]
json.dump(dict(C=C, T=T, R=R, G=G, P=P - c0, ai=(ai - c0) if ai else None, end=r.f - c0, hp=e.s8(PLAYER_DATA + 2), bowser=r.bowser_hp(), rows=rows), open(out, 'w'))
print('P', P - c0, 'ai', (ai - c0) if ai else None, 'end', r.f - c0, 'bowser', r.bowser_hp(), 'mario', e.s8(PLAYER_DATA + 2))
