"""Log every rand_int (ra, max, value) per frame from Mario's menu through a Jump that defeats the first enemy.
DIAGNOSTIC: seed written; target HP set to 1.  usage: deflog.py STATE SEEDHEX OUT.json [LEVEL]"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import bstate, BSTATUS
from rngsim import SEED, SEED2, RAND_INT
ST, SD, OUT = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/sdl%d' % os.getpid())
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, SD); e.w32(SEED2, SD)                       # DIAGNOSTIC seed
if len(sys.argv) > 4: e.w8(PLAYER_DATA + 9, int(sys.argv[4]))   # DIAGNOSTIC Mario level
acts = [e.u32(BSTATUS + 0xE0 + 4 * i) for i in range(24)]
acts = [a for a in acts if 0x80000000 < a < 0x80800000]
for a in acts: e.w8(a + 0x1B8, 1)                        # DIAGNOSTIC: every enemy HP 1
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []
def step(b=0):
    s0 = e.u32(SEED); e.step(b, 0, 0, 2); calls = []
    for v in e.dbg_events():
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        calls.append(['%08x' % v['ra'], mx, v.get('v0', None)])
    log.append({'s0': '%08x' % s0, 's1': '%08x' % e.u32(SEED), 'c': calls, 'bs': bstate(e), 'hp': [e.s8(a + 0x1B8) for a in acts]})
for j in range(3):
    step(A)
    for i in range(20): step()
for i in range(int(os.environ.get('N', '400'))): step()
json.dump(log, open(OUT, 'w'))

for k, r in enumerate(log):
    if 138 <= k <= 162 or os.environ.get('ALL'): print(k, r['bs'], r['s0'], [(c[0][-4:], c[1]) for c in r['c']])
