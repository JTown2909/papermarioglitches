"""Normal Boots Goombario Final Bowser, phase 2 (JP, emulator, debug core): one turn from a Mario menu state, every rand_int
logged per frame (caller, max, value), gBattleState, Mario's HP, the seed after the frame, gStatusBar.disabled (0x8010F118 + 0x47: the bar the page watches).
Turn: PRE idle frames, Mario's Super Charge (menu moves WHEEL / SUB; confirm logged as frame M), its "+3" popup closed with A
on M + K (K < 0: left alone), the partner menu, then Goombario's MOVE confirmed GD frames after its target screen shows
(logged as frame G): charge (then A on G + BOX to close his box, BOX < 0: it runs out), donothing (Strategies -> Do Nothing;
the confirm is G), headbonk (Headbonk's action command on the first frame of each window); Bowser's turn to the next menu
or Mario's fall.
DIAGNOSTIC writes (setup only): gRandSeed (both copies) after the load; Mario's HP (env HP) at the menu.
Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 PYTHONPATH=.:
  python3 nbg_log.py STATE SEEDHEX MOVE GD OUT.json   (env PRE, WHEEL, SUB, K, BOX, HP, GLOW)"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
st, seed, MOVE, GD, OUT = sys.argv[1], int(sys.argv[2], 16), sys.argv[3], int(sys.argv[4]), sys.argv[5]
env = lambda k, d: int(os.environ.get(k, d))
PRE, WHEEL, SUB, K, BOX, HP = env('PRE', 40), env('WHEEL', -2), env('SUB', 2), env('K', 90), env('BOX', -1), env('HP', 0)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/nbg%d' % os.getpid())
e.load(st); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                      # DIAGNOSTIC: chosen seed
if HP > 0: e.w8(PLAYER_DATA + 2, HP)                       # DIAGNOSTIC: Mario's HP
if os.environ.get('GLOW'): e.w8(e.u32(BSTATUS + 0xDC) + 0x220, int(os.environ['GLOW']))   # DIAGNOSTIC: Goombario's charge (the route's T4: 6, three Charges)
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; marks = {}
def step(b=0, y=0):
    s0 = e.u32(SEED); e.step(b, 0, y, 2); calls = []
    for v in e.dbg_events():
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        if v['ra'] == 0x800269AC: continue
        calls.append(['%08x' % v['ra'], mx])
    log.append({'c': calls, 'bs': bstate(e), 'hp': e.s8(PLAYER_DATA + 2), 'b': b, 's0': '%08x' % s0, 'seed': '%08x' % e.u32(SEED), 'dis': e.s8(0x8010F15F)})
def w(n, b=0, y=0):
    for i in range(n): step(b if i == 0 else 0, y if i == 0 else 0)
def until(states, cap=3000):
    for f in range(cap):
        if bstate(e) in states: return f
        step()
    raise RuntimeError('state %d' % bstate(e))
UP, DOWN = 70, -70
mv = lambda k: [w(10, 0, UP if k < 0 else DOWN) for i in range(abs(k))]
out = dict(state=os.path.basename(st), seed='%08x' % seed, move=MOVE, GD=GD, PRE=PRE, K=K, BOX=BOX)
try:
    until([13]); w(PRE)
    mv(WHEEL); w(20, A); mv(SUB); w(15, A)
    marks['M'] = len(log); step(A)                              # Super Charge confirm
    if K >= 0:
        while len(log) < marks['M'] + K: step()
        marks['K'] = len(log); step(A)
    until([14]); marks['pmenu'] = len(log); w(10)
    if MOVE == 'donothing':
        w(10, 0, UP); w(20, A); w(10, 0, DOWN); w(GD)          # Strategies, Do Nothing (no target screen: the confirm is G)
        marks['G'] = len(log); step(A)
    else:
        w(25, A)                                              # Abilities
        if MOVE == 'charge': w(25, 0, DOWN); w(25, 0, DOWN)
        w(10, A); until([17], cap=60); w(GD)
        marks['G'] = len(log); out['moveID'] = e.s16(BSTATUS + 0x17C); step(A)
        if MOVE == 'charge' and BOX >= 0:
            while len(log) < marks['G'] + BOX: step()
            marks['P'] = len(log); step(A)
        if MOVE == 'headbonk':
            armed = True
            for f in range(400):
                q = e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
                if pr: armed = False; marks.setdefault('ac', []).append(len(log))
                if q != -1: armed = True
                step(A if pr else 0)
                if bstate(e) not in (17, 18, 19, 20, 21) and f > 30: break
    for f in range(2500):
        if bstate(e) == 13 or e.s8(PLAYER_DATA + 2) <= 0: break
        step()
    marks['end'] = len(log)
except Exception as ex: out['error'] = str(ex)
a = e.u32(BSTATUS + 0xE0)
out.update(marks=marks, log=log, bvars=[e.s32(a + 0x88 + 4 * i) for i in range(8)], bhp=e.s8(a + 0x1B8), hpEnd=e.s8(PLAYER_DATA + 2))
json.dump(out, open(OUT, 'w'))
print(json.dumps(dict(marks=marks, hpEnd=out['hpEnd'], err=out.get('error'), moveID=out.get('moveID'))))
