"""(run from bot1, M64P_DBG=1 M64P_R4300=0, PYTHONPATH=.) Lakilester battle 0x1905, Mario's T1 Super Charge (badge 0x10C; Jump menu,
down twice): for each run a seed and a confirm delay, every rand_int call (caller, max, value) per frame from the confirm to +80,
the seed before each frame. DIAGNOSTIC: gRandSeed set at the state load (stands for an unknown run).
usage: lc_log.py STATE NRUNS RNGSEED OUT.json"""
import sys, os, json, random
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, rand_int, adv
st, NR, RS, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
rnd = random.Random(RS)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lcl%d' % os.getpid())
e.bp_add(RAND_INT); e.dbg_log(1)
runs = []
for r in range(NR):
    seed = rnd.getrandbits(32); delay = rnd.randint(0, 40)
    e.load(st); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_events()
    seq = [0] * 20 + [A] + [0] * 21 + [(0, -70)] + [0] * 14 + [(0, -70)] + [0] * 14 + [A] + [0] * 30 + [0] * delay + [A]
    conf = len(seq) - 1; L = []
    for i, x in enumerate(seq + [0] * 85):
        b, y = (x, 0) if not isinstance(x, tuple) else (0, x[1])
        s0 = e.u32(SEED); e.step(b, 0, y, 2); s1 = e.u32(SEED); s = s0; calls = []
        for v in e.dbg_events():
            mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
            s, val = rand_int(s, mx); calls.append([hex(v['ra']), mx, val])
        k = 0
        while s != s1 and k < 200: s = adv(s); k += 1
        L.append({'s0': s0, 's1': s1, 'c': calls, 'x': k})
    runs.append({'seed': seed, 'delay': delay, 'conf': conf, 'L': L})
    cr = next((i for i, f in enumerate(L) if any(c[0] == '0xe00d6160' for c in f['c'])), None)
    print(r, '%08x' % seed, delay, 'creation-conf', None if cr is None else cr - conf, flush=True)
json.dump(runs, open(OUT, 'w'))
