"""Dump the general heap of a savestate for hammer_predict.py --heap.  usage: hammer_predict_heapdump.py STATE OUT.json"""
import json, os, sys
from emu import *
from heapsim import Heap
e = Emu('pm-jp.z64', '/dev/shm/pmbot/hpred/hd%d' % os.getpid())
e.load(sys.argv[1])
h = Heap.from_emu(e)
json.dump({'state': sys.argv[1], 'start_nodes': {hex(k): v for k, v in h.n.items()}, 'start_next_id': h.next_id},
          open(sys.argv[2], 'w'))
print('nodes', len(h.n))
