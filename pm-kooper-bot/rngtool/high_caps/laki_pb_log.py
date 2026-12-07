"""(run from bot1/) Lakilester Power Bounce from states/laki_pb.st (battle 0x1905, target screen; DIAGNOSTIC setup: Power Bounce
equipped, FP, action commands on). DIAGNOSTIC: seed written at frame 0; HP127=1 sets Lakilester HP 127 so long chains fit.
stdin lines 'SEED D [FIRST PERIOD]': A on D, then A on D+FIRST+PERIOD*k (before each landing). Prints HP-drop frames, the cap
rolls (rand_int(100) from the Power Bounce code), and every draw source by caller."""
import sys, os, collections
from emu import *
from pm import *
from btl import *
from rngsim import *
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lpb%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.bp_add(RAND_INT)
for line in sys.stdin:
    p = line.split()
    if not p: continue
    seed, d = int(p[0], 16), int(p[1]); FIRST = int(p[2]) if len(p) > 2 else 0; PER = int(p[3]) if len(p) > 3 else 0
    e.dbg_log(0); e.load('states/laki_pb.st'); e.step(0, 0, 0, 2)
    e.w32(SEED, seed); e.w32(SEED2, seed)                                                  # DIAGNOSTIC: seed
    tgt = e.u32(BSTATUS + 0xE0)                                                             # enemy actor 0
    if os.environ.get('HP127', '1') == '1': e.w8(tgt + 0x1B8, 127)                          # DIAGNOSTIC: HP 127
    e.dbg_log(1); e.dbg_events()
    PRESS = {d} | ({d + FIRST + PER * k for k in range(60)} if FIRST else set())
    if os.environ.get('PRESS'): PRESS = {d} | {d + int(x) for x in os.environ['PRESS'].split(',')}   # explicit offsets from d
    s = seed; last = e.s8(tgt + 0x1B8); hits = []; calls = collections.defaultdict(list); rolls = []
    for f in range(int(os.environ.get('N', '900'))):
        e.step(A if f in PRESS else 0, 0, 0, 2)
        for x in e.dbg_events():
            mx = x['a0'] if x['a0'] < 0x80000000 else x['a0'] - (1 << 32)
            s, v = rand_int(s, mx); calls[(hex(x['ra']), mx)].append((f, v))
            if os.environ.get('ORDER'): print('ORD', f, hex(x['ra']), mx, v)
        h = e.s8(tgt + 0x1B8)
        if h < last: hits.append((f, last - h))
        last = h
    print('RES %08x d %d first %d per %d hits %s' % (seed, d, FIRST, PER, hits), flush=True)
    for k, v in sorted(calls.items(), key=lambda kv: -len(kv[1])):
        if k[1] != 1: print('  ', k, len(v), v[:14])
