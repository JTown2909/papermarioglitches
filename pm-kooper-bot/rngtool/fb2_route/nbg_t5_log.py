"""v208: Normal Boots Goombario Final Bowser T5 (Jammin' Jelly; the wave's Close Call) in the emulator, debug core: from
states/boss_2304_nbg_t2menu.st with DIAGNOSTIC writes (setup only, labelled): gRandSeed; Bowser's actor vars set to the route's T5
(AVAR 0 TurnCount 4, 2 TurnsSinceShockwave 4, 3 StarBeam 4, 4 Claw 5, 5 BodySlam 5, 6 Recover 4, 7 RecoversLeft 3; no Star Rod
aura); Mario charged by a real Super Charge turn first (unlogged; a written charge is cleared), HP (env HP, 2: Danger); the item list Jammin' Jelly first. PRE idle frames, the
Jelly (Items, first item, on Mario; confirm logged as J), Goombario (env PMOVE: donothing | charge), Bowser's turn to the next menu
or Mario's fall. Every rand_int (caller, max) per frame and the seed before it; Bowser's TurnsSinceShockwave after (0: the wave).
Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 PYTHONPATH=.:  python3 nbg_t5_log.py SEEDHEX OUT.json   (env PRE, GD, PMOVE, HP)"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
seed, OUT = int(sys.argv[1], 16), sys.argv[2]
env = lambda k, d: os.environ.get(k, d)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/nbt5%d' % os.getpid())
e.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                                                  # DIAGNOSTIC: chosen seed
a = e.u32(BSTATUS + 0xE0)
for i, it in enumerate([0xA2, 0x95, 0x95, 0x93]): e.w16(PLAYER_DATA + 0x1B4 + 2 * i, it)   # DIAGNOSTIC: items (Jammin' Jelly first)
log = []; marks = {}; UP, DOWN = 70, -70
# a real Super Charge first (a written charge has no "charged" flag and the game clears it): T2 Super Charge, Goombario Do Nothing,
# Bowser's turn with Mario kept alive (DIAGNOSTIC HP 10), unlogged
def pstep(b=0, y=0): e.step(b, 0, y, 2)
def pw(n, b=0, y=0):
    for i in range(n): pstep(b if i == 0 else 0, y if i == 0 else 0)
e.w8(PLAYER_DATA + 2, 10)                                                             # DIAGNOSTIC: Mario survives the T2 turn
while bstate(e) != 13: pstep()
pw(20); pw(20, 0, UP); pw(20, 0, UP); pw(25, A); pw(15, 0, DOWN); pw(15, 0, DOWN); pw(20, A)
while bstate(e) != 17: pstep()
pw(10); pstep(A)
while bstate(e) != 14: pstep()
pw(10); pw(10, 0, UP); pw(20, A); pw(10, 0, DOWN); pw(20); pstep(A)
for f in range(4000):
    if bstate(e) == 13: break
    pstep(A if f > 1500 and f % 25 == 0 else 0)
out0 = dict(charge0=e.s8(BSTATUS + 0x97))
e.w32(SEED, seed); e.w32(SEED2, seed)                                                  # DIAGNOSTIC: chosen seed (again, at the T5 menu)
for i, v in ((0, 4), (2, 6 if env('WAVE', '') else 4), (3, 4), (4, 5), (5, 5), (6, 4), (7, 3)): e.w32(a + 0x88 + 4 * i, v)   # DIAGNOSTIC: Bowser's T5 vars
if env('WAVE', ''):     # DIAGNOSTIC (measuring the wave only): the Star Rod aura on (no shield roll) and TurnsSinceShockwave 6: the wave 20 in 31
    part = e.u32(a + 0x1F4); e.w32(part + 0x7C, e.u32(part + 0x7C) | 0x00080000)
e.w8(PLAYER_DATA + 2, int(env('HP', '2')))                                             # DIAGNOSTIC: Mario's HP
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
def step(b=0, y=0):
    s0 = e.u32(SEED); e.step(b, 0, y, 2); calls = []
    for v in e.dbg_events():
        if v['ra'] == 0x800269AC: continue
        calls.append(['%08x' % v['ra'], v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)])
    log.append({'s0': '%08x' % s0, 'c': calls, 'bs': bstate(e), 'hp': e.s8(PLAYER_DATA + 2)})
def w(n, b=0, y=0):
    for i in range(n): step(b if i == 0 else 0, y if i == 0 else 0)
def until(st, cap=3000):
    for f in range(cap):
        if bstate(e) in st: return
        step()
    raise RuntimeError('state %d' % bstate(e))
out = dict(seed='%08x' % seed, **out0)
try:
    until([13]); w(int(env('PRE', '30')))
    w(20, 0, UP); w(25, A); w(25, A); until([17], cap=60); w(10)     # Jump -> Items (1 up), the Jelly
    marks['J'] = len(log); step(A); until([14]); w(10)
    if env('PMOVE', 'donothing') == 'donothing': w(10, 0, UP); w(20, A); w(10, 0, DOWN); w(int(env('GD', '20')))
    else: w(25, A); w(25, 0, DOWN); w(25, 0, DOWN); w(10, A); until([17], cap=60); w(int(env('GD', '20')))
    marks['G'] = len(log); step(A)
    for f in range(4000):
        if bstate(e) == 13 or e.s8(PLAYER_DATA + 2) <= 0: break
        step(A if f > 1500 and f % 25 == 0 else 0)
    marks['end'] = len(log)
except Exception as ex: out['error'] = str(ex)
out.update(marks=marks, log=log, shock=e.s32(a + 0x88 + 8), hpEnd=e.s8(PLAYER_DATA + 2), charge=e.s8(BSTATUS + 0x97))
json.dump(out, open(OUT, 'w')); print(json.dumps(dict(marks=marks, err=out.get('error'), shock=out['shock'], hpEnd=out['hpEnd'], charge0=out['charge0'], charge=out['charge'])))
