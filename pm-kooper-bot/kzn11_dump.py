"""kzn_11 collision summary: floors (walkable, by height) with their x/z extents, so the route's safe ground is known."""
import json, sys
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import Emu
from pm import *
from dump_collision_kpa17 import read_collision
e = Emu('pm-jp.z64', '/dev/shm/kzn11/d')
e.load('states/kzn11_e0_speedy.st')
for i in range(5): e.step(0, 0, 0, 2)
cols = read_collision(e)
json.dump(cols, open('/dev/shm/kzn11/coll.json', 'w'))
for c in cols:
    fl = [t for t in c['tris'] if t['n'][1] > 0.7]
    if not fl: continue
    xs = [v[0] for t in fl for v in t['v']]; ys = [v[1] for t in fl for v in t['v']]; zs = [v[2] for t in fl for v in t['v']]
    print(c['id'], hex(c['flags']), 'floor tris', len(fl), 'x %.0f..%.0f y %.0f..%.0f z %.0f..%.0f' % (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)))
