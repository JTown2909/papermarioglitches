"""Lakilester: T1 Super Charge (badge 0x10C) -> partner Do Nothing -> Lakilester's turn -> T2 Power Bounce with every action command
pressed (A on d + 43 + 26k), Lakilester's HP set to 127 on the T2 menu (DIAGNOSTIC) so long chains fit. Writes per run the seed at
the start of the target-A frame d, the next flower / coin frames then (relative to d), the HP drops (frame - d, damage) and the cap
rolls, for lc_pbcheck.js (laki_model.bounces with first-hit damage 4). DIAGNOSTIC: gRandSeed set at load.
usage (from bot1, M64P_DBG=1 M64P_R4300=0): lc_pb.py NRUNS RNGSEED OUT.json"""
import sys, os, json, random
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, rand_int, adv
NR, RS, OUT = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
rnd = random.Random(RS)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lcp%d' % os.getpid())
e.bp_add(RAND_INT); e.dbg_log(1)
runs = []
for r in range(NR):
    seed = rnd.getrandbits(32)
    e.load(os.environ.get('ST', 'states/boss_1905_scs_menu.st')); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_events()
    log = []; tgt = [None]
    def step(b=0, x=0, y=0):
        s0 = e.u32(SEED); e.step(b, x, y, 2); s = s0; calls = []
        for v in e.dbg_events():
            mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
            s, val = rand_int(s, mx); calls.append([hex(v['ra']), mx, val])
        log.append({'s0': s0, 'c': calls, 'bs': bstate(e), 'hp': e.s8(tgt[0] + 0x1B8) if tgt[0] else None})
    def w(n, b=0, x=0, y=0):
        for i in range(n): step(b if i == 0 else 0, x if i == 0 else 0, y if i == 0 else 0)
    def until(states, cap=3000):
        for f in range(cap):
            if bstate(e) in states: return f
            step()
        raise RuntimeError('stuck in %d' % bstate(e))
    try:
        w(20); w(22, A); w(15, 0, 0, -70); w(15, 0, 0, -70); w(20, A); until([17], 60); w(rnd.randint(2, 30)); step(A)
        until([14]); w(10); w(15, 0, 0, 70); w(25, A); w(12, 0, 0, -70); w(rnd.randint(2, 30)); step(A)
        until([15, 16, 18, 19, 20, 21, 22, 27, 28, 32, 13], 600); until([13], 4000)
        tgt[0] = e.u32(BSTATUS + 0xE0); e.w8(tgt[0] + 0x1B8, 127)                       # DIAGNOSTIC: Lakilester HP 127
        w(20); w(22, A); w(15, 0, 0, -70); w(20, A); until([17], 80); w(rnd.randint(2, 40)); d = len(log); step(A)
        PRESS = {d + 43 + 26 * k for k in range(60)}
        for f in range(1000):
            step(A if len(log) in PRESS else 0)
            if bstate(e) == 13 and f > 300: break
    except Exception as ex:
        print('error', ex); continue
    nf = nc = None
    for i in range(d):
        for a, mx, v in log[i]['c']:
            if a == '0x802d46e0' and mx == 20: nf = i + 20 + v - d
            if a == '0x80146d54': nc = i + (48 if v >= 70 else 24) - d
    hits = [(i - d, log[i - 1]['hp'] - log[i]['hp']) for i in range(d + 1, len(log)) if log[i]['hp'] is not None and log[i - 1]['hp'] is not None and log[i]['hp'] < log[i - 1]['hp']]
    rolls = [(i - d, v) for i in range(d, len(log)) for a, mx, v in log[i]['c'] if mx == 100 and a != '0x80146d54']
    runs.append({'seed': '%08x' % log[d]['s0'], 'nf': nf, 'nc': nc, 'hits': hits, 'rolls': rolls})
    print(r, runs[-1]['seed'], 'nf', nf, 'nc', nc, 'hits', len(hits), [h[1] for h in hits][:8], 'rolls', rolls[:6], flush=True)
json.dump(runs, open(OUT, 'w'))
