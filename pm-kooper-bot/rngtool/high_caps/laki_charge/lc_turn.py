"""Lakilester: T1 Super Charge (badge 0x10C) -> popup (A at a random frame or none) -> partner Strategies, Do Nothing (random delay)
-> Lakilester's turn (Mario guarding or not) -> Mario's T2 menu (+TAIL frames). Logs per frame: seed before/after, rand_int callers.
DIAGNOSTIC: gRandSeed set at load. usage (from bot1, M64P_DBG=1 M64P_R4300=0): lc_turn.py SEEDHEX DSEED GUARD(0|1) OUT.json"""
import sys, os, json, random
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, rand_int, adv
seed, dseed, GUARD, OUT = int(sys.argv[1], 16), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
rnd = random.Random(dseed * 7919 + seed)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lct%d' % os.getpid())
e.load(os.environ.get('ST', 'states/boss_1905_scs_menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; marks = {}
def step(b=0, x=0, y=0):
    s0 = e.u32(SEED); e.step(b, x, y, 2); s1 = e.u32(SEED); s = s0; calls = []
    for v in e.dbg_events():
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        s, val = rand_int(s, mx); calls.append([hex(v['ra']), mx, val])
    k = 0
    while s != s1 and k < 200: s = adv(s); k += 1
    log.append({'s0': s0, 's1': s1, 'c': calls, 'x': k, 'bs': bstate(e), 'b': b, 'hp': e.s8(PLAYER_DATA + 2)})
def w(n, b=0, x=0, y=0):
    for i in range(n): step(b if i == 0 else 0, x if i == 0 else 0, y if i == 0 else 0)
def until(states, cap=3000, fn=None):
    for f in range(cap):
        if bstate(e) in states: return f
        step(fn(f) if fn else 0)
    raise RuntimeError('stuck in %d' % bstate(e))
out = {'seed': seed}
try:
    w(20); w(22, A); w(15, 0, 0, -70); w(15, 0, 0, -70); w(20, A); until([17], 60); w(rnd.randint(2, 30)); marks['charge'] = len(log); step(A)
    K = rnd.choice([None, rnd.randint(77, 130)]); c = marks['charge']
    if K is not None:
        while len(log) < c + K: step()
        marks['popup'] = len(log); step(A)
    until([14]); w(10); w(15, 0, 0, 70); w(25, A); w(12, 0, 0, -70); w(rnd.randint(2, 30)); marks['partner'] = len(log); step(A)
    until([15, 16, 18, 19, 20, 21, 22, 27, 28, 32, 13], 600); marks['enemy0'] = len(log)
    def g(f): return A if GUARD and f % 3 == 0 else 0
    until([13], 4000, g); marks['menu2'] = len(log); w(int(os.environ.get('TAIL', '240')))
except Exception as ex:
    out['error'] = str(ex)
out['marks'] = marks; out['log'] = log; out['hp'] = log[-1]['hp'] if log else None
json.dump(out, open(OUT, 'w'))
print('%08x d%d g%d marks %s hp %s err %s' % (seed, dseed, GUARD, marks, out['hp'], out.get('error')))
