"""Use Fire Flower (slot 0) or Shooting Star (slot 1) on Mario's first Blooper turn and log every rand_int call per frame
(caller RA, max, value) until Mario's next menu. DIAGNOSTIC: gRandSeed set at load.
(run from bot1, M64P_DBG=1 M64P_R4300=0)  usage: item_log.py STATE ITEM(ff|ss) SEEDHEX WAIT OUT.json"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, rand_int, adv
ST, IT, seed, WAIT, OUT = sys.argv[1], sys.argv[2], int(sys.argv[3], 16), int(sys.argv[4]), sys.argv[5]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/il%d' % os.getpid())
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []
def step(b=0, x=0, y=0):
    s0 = e.u32(SEED); e.step(b, x, y, 2); s1 = e.u32(SEED); s = s0; calls = []
    for v in e.dbg_events():
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        s, val = rand_int(s, mx); calls.append([hex(v['ra']), mx, val])
    k = 0
    while s != s1 and k < 300: s = adv(s); k += 1
    log.append({'s0': '%08x' % s0, 'c': calls, 'x': k, 'bs': bstate(e)})
for i in range(40): step()
step(0, -70); [step() for i in range(10)]
step(A); [step() for i in range(20)]
if IT == 'ss': step(0, 0, -70); [step() for i in range(10)]
step(A); [step() for i in range(20 + WAIT)]
conf = len(log); step(A)
for f in range(1500):
    step()
    if f > 60 and bstate(e) == 13: break
json.dump({'seed': '%08x' % seed, 'item': IT, 'conf': conf, 'log': log}, open(OUT, 'w'))
from collections import Counter
cc = Counter(); tot = 0
for r in log[conf:]:
    for c in r['c']: cc[(c[0], c[1])] += 1; tot += 1
print(IT, '%08x' % seed, 'frames', len(log) - conf, 'rand_int calls', tot, 'extra steps', sum(r['x'] for r in log[conf:]))
for k, n in cc.most_common(20): print('  ', k, n)
