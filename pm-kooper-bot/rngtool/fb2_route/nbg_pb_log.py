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
e.load('/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st'); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                                          # DIAGNOSTIC: chosen seed
e.w8(BSTATUS + 0x97, int(os.environ.get('CHG', '15')))                          # DIAGNOSTIC: Mario's jump charge
e.w8(e.u32(BSTATUS + 0xE0) + 0x1B8, 99)                                         # DIAGNOSTIC: Bowser's HP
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
w(int(os.environ.get('PRE', '30'))); w(20, 0, UP); w(20, 0, UP); w(25, A); w(15, 0, DOWN); w(20, A)
while bstate(e) != 17: step()
w(int(os.environ.get('GD', '12'))); D = len(log); step(A)
armed = True
for f in range(500):
    q = e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
    if pr: armed = False
    if q != -1: armed = True
    step(A if pr else 0)
hits = sum(1 for i in range(D, len(log) - 1) if log[i + 1]['bhp'] < log[i]['bhp'])
json.dump(dict(seed='%08x' % seed, D=D, hits=hits, log=log), open(OUT, 'w')); print(json.dumps(dict(D=D, hits=hits)))
