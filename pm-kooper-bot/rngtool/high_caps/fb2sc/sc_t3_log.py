"""High Caps, Final Bowser phase 2 strat "T2 Super Charge + partner Do Nothing, T3 Power Bounce" (JP, emulator, debug core).
From states/boss_2304_nbg_t2menu.st (Normal Boots, Goombario, Peach Beam done on T1, Mario on 2 HP; DIAGNOSTIC: gRandSeed written
after the load, setup only; env HP writes Mario's HP): PRE idle frames, Mario's Super Charge (confirm logged as M), its "+3" popup
closed with A on M + K, the partner menu, Strategies -> Do Nothing confirmed GD frames after the list opens (G), Bowser's turn to
the turn 3 menu (or the end), T3PRE idle frames on the menu, Power Bounce (its target screen, move 32), the target A TD frames
later (D), the action command on the first frame of every window; every rand_int per frame (caller, max), the seed before each
frame, Mario's HP / jump charge, Bowser's HP. Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 M64P_R4300=0 PYTHONPATH=.:
  python3 sc_t3_log.py SEEDHEX OUT.json   (env PRE, K, GD, T3PRE, TD, HP, GUARD=1: A on every frame of Bowser's turn after G+20)"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
seed, OUT = int(sys.argv[1], 16), sys.argv[2]
env = lambda k, d: int(os.environ.get(k, d))
PRE, K, GD, T3PRE, TD, HP = env('PRE', 40), env('K', 90), env('GD', 30), env('T3PRE', 60), env('TD', 20), env('HP', 0)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/hcsc%d' % os.getpid())
e.load(os.environ.get('STATE', '/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                      # DIAGNOSTIC: chosen seed
if HP > 0: e.w8(PLAYER_DATA + 2, HP)                       # DIAGNOSTIC: Mario's HP
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; marks = {}
bhp = lambda: e.s8(e.u32(BSTATUS + 0xE0) + 0x1B8)
def step(b=0, y=0):
    s0 = e.u32(SEED); e.step(b, 0, y, 2); calls = []
    for v in e.dbg_events():
        if v['ra'] == 0x800269AC: continue
        calls.append(['%08x' % v['ra'], v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)])
    log.append({'s0': '%08x' % s0, 'c': calls, 'bs': bstate(e), 'hp': e.s8(PLAYER_DATA + 2), 'chg': e.s8(BSTATUS + 0x97), 'bhp': bhp(), 'b': b})
def w(n, b=0, y=0):
    for i in range(n): step(b if i == 0 else 0, y if i == 0 else 0)
def until(states, cap=3000):
    for f in range(cap):
        if bstate(e) in states: return f
        step()
    raise RuntimeError('state %d' % bstate(e))
UP, DOWN = 70, -70
mv = lambda k: [w(10, 0, UP if k < 0 else DOWN) for i in range(abs(k))]
out = dict(seed='%08x' % seed, PRE=PRE, K=K, GD=GD, T3PRE=T3PRE, TD=TD)
try:
    until([13]); w(PRE)
    mv(-2); w(20, A); mv(2); w(15, A)
    marks['M'] = len(log); step(A)                              # Super Charge confirm
    while len(log) < marks['M'] + K: step()
    marks['K'] = len(log); step(A)
    until([14]); marks['pmenu'] = len(log); w(10)
    w(10, 0, UP); w(20, A); w(10, 0, DOWN); w(GD)              # Strategies, Do Nothing
    marks['G'] = len(log); step(A)
    for f in range(3000):
        if bstate(e) == 13 or e.s16(GAME_MODE) != 8: break
        step(A if os.environ.get('GUARD') and len(log) > marks['G'] + 20 else 0)
    marks['menu3'] = len(log)
    if bstate(e) == 13:
        w(T3PRE)
        n0 = len(log); TMP = '/dev/shm/pmbot/hcsc%d_m.st' % os.getpid(); e.save(TMP); got = None
        for wh in (0, -1, 1, -2, 2):
            for sub in (1, 0, -1, 2, -2, 3):
                e.load(TMP); del log[n0:]
                mv(wh); w(25, A); mv(sub); w(20, A)
                for f in range(60):
                    if bstate(e) == 17: break
                    step()
                if bstate(e) == 17 and e.s16(BSTATUS + 0x17C) == 32: got = (wh, sub); break
            if got: break
        out['pbMenu'] = got
        if got:
            w(TD); marks['D'] = len(log); step(A); armed = True
            for f in range(600):
                q = e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
                if pr: armed = False
                if q != -1: armed = True
                step(A if pr else 0)
                if f > 60 and (bstate(e) == 13 or e.s16(GAME_MODE) != 8): break
            D = marks['D']; out['hits'] = sum(1 for i in range(D, len(log) - 1) if log[i + 1]['bhp'] < log[i]['bhp'])
except Exception as ex: out['error'] = str(ex)
a = e.u32(BSTATUS + 0xE0)
out.update(marks=marks, log=log, bvars=[e.s32(a + 0x88 + 4 * i) for i in range(8)])
json.dump(out, open(OUT, 'w'))
print(json.dumps(dict(marks=marks, err=out.get('error'), hits=out.get('hits'), pb=out.get('pbMenu'))))
