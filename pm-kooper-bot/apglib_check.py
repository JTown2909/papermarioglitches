"""Check a rebuilt omo10_saveload.st against the Goombario capture: replay data/omo11/goombario_inputs.json, compare
the live general heap at step K0 (1785) with heaplog_goombario.json's start_nodes, save the step-K0 state (the
'after_hammers22' state) and report the APG menu at the end.
usage: apglib_check.py SAVELOAD.st OUT_after_hammers22.st"""
import json, sys
from emu import *
from pm import *
from heapsim import Heap
REPO = '/home/user/papermarioglitches/pm-kooper-bot/data/omo11/'
inp = json.load(open(REPO + 'goombario_inputs.json'))['steps']
ref = json.load(open(REPO + 'heaplog_goombario.json'))
K0 = ref['k0']
e = Emu('pm-jp.z64', '/dev/shm/pmbot/apglib/tmpdata')
e.load(sys.argv[1]); 
for i, (b, x, y, n) in enumerate(inp):
    if i == K0:
        live = {hex(k): v for k, v in Heap.from_emu(e).n.items()}
        same = live == ref['start_nodes']
        diff = [k for k in set(live) | set(ref['start_nodes']) if live.get(k) != ref['start_nodes'].get(k)]
        print('step', i, 'heap identical to capture start:', same, 'differing nodes', len(diff), sorted(diff)[:8], flush=True)
        print('player', player(e), flush=True)
        e.save(sys.argv[2])
    e.step(b, x, y, n)
h = Heap.from_emu(e)
menus = [(hex(b), hex(e.u32(b + 0x108)), hex(e.u32(b + 0x18C))) for b, ln, al, mid in h.blocks() if al and ln == 0x330]
print('end: 0x330 blocks', menus, 'curPartner', e.s8(PLAYER_DATA + 0x12), flush=True)
