"""v208: Normal Boots Power Bounce on Final Bowser phase 2 at the route's T8 charge (JP, emulator, debug core): from
states/boss_2304_nbg_t2menu.st, DIAGNOSTIC writes (setup only): gRandSeed, Mario's jump charge (env CHG, default 15: five Super Charges),
Bowser's HP 99. PRE idle frames, Power Bounce (wheel up 2 to Jump, the submenu down 1), its target A on frame D (logged), the action
command on the first frame of every window; every rand_int per frame (caller, max) and the seed before each frame.
Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 PYTHONPATH=.:  python3 nbg_pb_log.py SEEDHEX OUT.json"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
seed, OUT = int(sys.argv[1], 16), sys.argv[2]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/nbpb%d' % os.getpid())
ST = os.environ.get('STATE', '/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st')     # v225: STATE= a T9 menu state (nbg_route_log.py SAVE=)
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                                          # DIAGNOSTIC: chosen seed
if os.environ.get('CHG', '15'): e.w8(BSTATUS + 0x97, int(os.environ.get('CHG', '15')))     # DIAGNOSTIC: Mario's jump charge (CHG= keeps the state's)
if os.environ.get('BHP', '99'): e.w8(e.u32(BSTATUS + 0xE0) + 0x1B8, int(os.environ.get('BHP', '99')))     # DIAGNOSTIC: Bowser's HP
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; UP, DOWN = 70, -70
def step(b=0, y=0):
    s0 = e.u32(SEED); e.step(b, 0, y, 2); calls = []
    for v in e.dbg_events():
        if v['ra'] == 0x800269AC: continue
        calls.append(['%08x' % v['ra'], v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)])
    log.append({'s0': '%08x' % s0, 'c': calls, 'bs': bstate(e), 'bhp': e.s8(e.u32(BSTATUS + 0xE0) + 0x1B8)})
def w(n, b=0, y=0):
    for i in range(n): step(b if i == 0 else 0, y if i == 0 else 0)
while bstate(e) != 13: step()
PBID = 32 if not os.environ.get('PBID') else int(os.environ['PBID'], 0)     # (v225: the Power Bounce's move ID, gBattleStatus.selectedMoveID; checked on the target screen)
w(int(os.environ.get('PRE', '30')))
TMP = '/dev/shm/pmbot/nbpb%d_menu.st' % os.getpid(); n0 = len(log); e.save(TMP); got = None
for wh in ([(2, UP)] + [(k, d) for k in (1, 3, 0, 4) for d in (UP, DOWN)]):
    for sub in (1, 0, 2, 3, -1, 4):
        e.load(TMP); del log[n0:]
        for i in range(wh[0]): w(20, 0, wh[1])
        w(25, A)
        for i in range(abs(sub)): w(15, 0, DOWN if sub > 0 else UP)
        w(20, A)
        for f in range(60):
            if bstate(e) == 17: break
            step()
        mid = e.s16(BSTATUS + 0x17C)
        if bstate(e) == 17 and (os.environ.get('PBID') is None and os.environ.get('LEARN') or mid == PBID): got = (wh, sub, mid); break
    if got: break
if not got: print(json.dumps(dict(error='no Power Bounce (move %d) on the target screen' % PBID))); sys.exit(1)
w(int(os.environ.get('GD', '12'))); D = len(log); step(A)
armed = True
for f in range(500):
    q = e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
    if pr: armed = False
    if q != -1: armed = True
    step(A if pr else 0)
hits = sum(1 for i in range(D, len(log) - 1) if log[i + 1]['bhp'] < log[i]['bhp'])
json.dump(dict(seed='%08x' % seed, D=D, hits=hits, move=got, hp=e.s8(PLAYER_DATA + 2), log=log), open(OUT, 'w')); print(json.dumps(dict(D=D, hits=hits, move=got)))
