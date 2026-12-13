"""v292 (rngtool/charge_live/README.md v292): Hallway Bowser's Claw and Mario's poison (JP, Ultra Boots, Lakilester; state
states/boss_2302_route_menu.st, run from /tmp/claude-0/pm/bot1 with M64P_DBG=1).  T1 Charge; Spiny Flip; Bowser's T1 (not guarded) to
the T2 menu; T2=1: T2 Charge, Bowser STOPped (as Time Out leaves him), Spiny Flip, to the T3 menu.  Logs every draw but the coin
(frame relative to each Spiny Flip confirm), Mario's HP and debuff.
NOA: 0 = A every 25 frames outside menus (text), 2 = only for the throw (first 120 frames), 3+ = A mashed every 4 frames from 120.
DIAGNOSTIC writes (setup only): gRandSeed, Mario's HP 10; POIS=1 (2nd arg): Mario's debuff 9 (poison) for 3 at the Spiny Flip
confirm; T2=1: Bowser's debuff 8 (STOP) for 3 at T2's Charge.
usage: pois_log.py SEED [POIS]"""
import os, sys, json
sys.path.insert(0, os.getcwd()); sys.path.insert(0, os.path.join(os.path.dirname(os.path.realpath(__file__)), '..', 'rngtool', 'fb2_route'))
from route import *
seed = int(sys.argv[1], 16); POIS = len(sys.argv) > 2 and sys.argv[2] == '1'; NOA = int(os.environ.get('NOA', '0')); GUARD = int(os.environ.get('GUARD', '-1'))
r = Run('po'); r.load('states/boss_2302_route_menu.st'); r.e.w8(PLAYER_DATA + 2, 10)   # DIAGNOSTIC: Mario HP 10
r.seed(seed)
def pl(): return r.e.u32(BSTATUS + 0xD8)
def pst():
    a = pl(); return (r.e.s8(a + 0x210), r.e.s8(a + 0x211)) if a else None
def spiny():
    r.wait_state((14,)); r.idle(20); r.seq([(A, 0, 20), (A, 0, 15), (A, 0, 1)], 0, 'spiny'); c = r.f - 1
    if POIS: a = pl(); r.e.w8(a + 0x210, 9); r.e.w8(a + 0x211, 3)   # DIAGNOSTIC (setup only): Mario poisoned
    for f in range(42): r.step()
    for f in range(12): r.step(0, 0)
    for f in range(12): r.e.step(0, 70, 0, 2); r.rows.append(dict(f=r.f, b=0, y=0, bs=bstate(r.e), s0=0, s1=0, d=[])); r.f += 1
    return c
r.idle(10); r.charge(0, 0, 2)
c1 = spiny()
hp = []
n = 0
while n < 2500:
    st = bstate(r.e)
    if st == 13 and n > 30: break
    r.step(A if (((NOA == 0 or (NOA == 2 and n < 120)) and n % 25 == 24) or (NOA >= 3 and (n < 120 and n % 25 == 24 or n >= 120 + (NOA - 3) * 10 and n % 4 == 0))) and st not in (13, 14, 17) else 0); n += 1
    h = r.e.s8(PLAYER_DATA + 2)
    if not hp or hp[-1][1] != h: hp.append((r.f - c1, h, pst()))
m2 = r.f
# T2: Mario Charge again; DIAGNOSTIC (setup only): Bowser STOP (debuff 8, duration 3) as Time Out leaves him; Laki Spiny Flip
t2 = {}
if os.environ.get('T2') == '1':
    r.idle(20); r.charge(0, 0, 0)
    b = r.e.u32(BSTATUS + 0xE0); r.e.w8(b + 0x210, 8); r.e.w8(b + 0x211, 3)
    c2 = spiny(); n = 0; hp2 = []
    while n < 2500:
        st = bstate(r.e)
        if st == 13 and n > 30: break
        r.step(0); n += 1
        h = r.e.s8(PLAYER_DATA + 2)
        if not hp2 or hp2[-1][1] != h: hp2.append((r.f - c2, h, pst()))
    t2 = dict(c2=c2, menu3=r.f - c2, hp=hp2, st=pst(), draws=[(f - c2, nm, mx) for f, nm, mx in r.cnt(c2, len(r.rows)) if nm not in ('coin',) and not nm.startswith('e00d6')])
out = dict(t2=t2, seed=hex(seed), pois=POIS, c1=c1, menu2=m2 - c1, hp=hp, st=pst(),
           draws=[(f - c1, nm, mx) for f, nm, mx in r.cnt(c1, len(r.rows)) if nm != 'coin'],
           coins=[f - c1 for f, nm, mx in r.cnt(c1, len(r.rows)) if nm == 'coin'],
           steps=r.steps(c1, m2 - 1))
print(json.dumps(out))
