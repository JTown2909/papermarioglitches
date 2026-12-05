"""usage: kpa62_door_mount.py PART NPARTS OUT.jsonl
kpa_62 door corner: RAM brute force of the Laki mount at the alcove right of the upper door (x 296-330, z -321..-290),
Laki's moveSpeed forced to S on the C-down frame (as kpa17_mount_grid). Hit = Mario outside the floor polygon, y < -5,
or a map change other than the doorway exit."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(HERE)
from kpa62_door_search import inside
from emu import Emu
from pm import *
from kpa62_place import place
PART, NP, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/k62m%d' % os.getpid())
e.load('states/kpa62_e1.st'); e.w16(PLAYER_DATA + 0x208, 0x11F); e.step(0, 0, 0, 2)
place(e, 310.0, -305.0, y=0.0)
base = '/dev/shm/pmbot/k62doorm_%d.st' % os.getpid(); e.save(base); m0 = where(e)
jobs = [(x, y, z) for x in range(296, 331, 2) for z in range(-321, -289, 2) for y in (0, 30)][PART::NP]
speeds = list(range(4, 60, 4)) + list(range(60, 200, 15))
fo = open(out, 'a'); n = hits = 0
for (x, y, z) in jobs:
    for S in speeds:
        e.load(base)
        e.wf32(PLAYER + PS_POS, x); e.wf32(PLAYER + PS_POS + 4, y); e.wf32(PLAYER + PS_POS + 8, z)
        a = [q for q in npcs(e) if q['id'] == -4][0]['addr']
        e.wf32(a + 0x18, S); e.step(0x400, 0, 0, 2)
        why = None; prev = (x, y, z)
        if not inside(x, z + 0.0): continue
        for i in range(30):
            if i < 4: e.wf32(a + 0x18, S)
            e.step(0, 0, 0, 2)
            p = player(e)
            if where(e) != m0:
                if not (250 <= prev[0] <= 302 and -372 <= prev[2] <= -300): why = 'map %s from %s' % (where(e), prev)
                break
            prev = (p['x'], p['y'], p['z'])
            if i > 0 and (p['y'] < -5 or not inside(p['x'], p['z'])): why = 'oob'; break
        n += 1
        if why:
            hits += 1; fo.write(json.dumps({'x': x, 'y': y, 'z': z, 'S': S, 'why': why, 'end': [p['x'], p['y'], p['z']], 'f': i}) + '\n'); fo.flush()
print('part', PART, n, 'tries', hits, 'hits')
