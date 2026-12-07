"""(run from bot1/) Lakilester (battle 0x1905, stage flo_01) battle-menu idle: every rand_int per frame (caller ra, max a0)
and the seed before each frame. DIAGNOSTIC: optional SEED=hex writes gRandSeed at the start (to compare seeds).
usage: laki_idle_log.py STATE N OUT.json"""
import sys, os, json
from emu import *
from pm import *
from btl import *
from rngsim import *
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lki%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.bp_add(RAND_INT)
st, N, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
e.load(st); e.step(0, 0, 0, 2)
if os.environ.get('SEED'):
    s = int(os.environ['SEED'], 16); e.w32(SEED, s); e.w32(SEED2, s)        # DIAGNOSTIC: seed write
e.dbg_log(1); e.dbg_events()
rows = []
for f in range(N):
    s0 = e.u32(SEED); e.step(0, 0, 0, 2)
    rows.append({'f': f, 's0': s0, 'calls': [[x['ra'], x['a0']] for x in e.dbg_events()], 'bs': bstate(e)})
json.dump(rows, open(out, 'w'))
from collections import Counter
c = Counter((hex(r), m) for row in rows for r, m in row['calls'])
print('bstate', bstate(e), c.most_common(20))
