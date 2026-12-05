"""Baseline on the rebuilt route: u_top22 -> two hammer swings (as omo11_route3.py HAMMER_AT=u_top22 HAMMER_N=2)
-> save OUT_AH (after_hammers22 analog) -> compare its heap with heaplog_goombario.json start_nodes ->
finish (walk under the block, wait W, jump) with heap capture -> OUT.json (events + result).
usage: apglib_baseline.py U_TOP22.st OUT_AH.st OUT.json [W]"""
import json, sys
from apglib import *
R = Rec()
R.load(sys.argv[1])
for k in range(2):
    for i in range(2): R.step(B, 0, 0, 2)
    for i in range(22): R.step()
R.e.save(sys.argv[2]); R.step()
ref = json.load(open('/home/user/papermarioglitches/pm-kooper-bot/data/omo11/heaplog_goombario.json'))['start_nodes']
live = {hex(k): v for k, v in Heap.from_emu(R.e).n.items()}
diff = sorted(k for k in set(live) | set(ref) if live.get(k) != ref.get(k))
print('after hammers: player', R.player(), flush=True)
print('heap nodes differing from the Goombario capture start:', len(diff), 'of', len(ref), flush=True)
for k in diff[:40]: print('  ', k, 'live', live.get(k), 'capture', ref.get(k))
R.e.load(sys.argv[2]); R.load(sys.argv[2])
r = finish(R, int(sys.argv[4]) if len(sys.argv) > 4 else 0)
print('RESULT', fmt(r), flush=True)
json.dump({'state': sys.argv[2], 'start_nodes': {hex(k): v for k, v in R.start_nodes.n.items()}, 'inputs': R.inputs,
           'events': label_events(R.events), 'result': r}, open(sys.argv[3], 'w'))
