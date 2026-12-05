"""Dump the loaded room's collision and triggers (json) from a state: c8_dump.py state out.json [frames]."""
import json, sys, os
sys.path.insert(0, os.environ.get("BOT1", "/tmp/claude-0/pm/bot1"))
from emu import Emu
from pm import *
sys.path.insert(0, '.')
from dump_collision_kpa17 import read_collision, read_triggers
e = Emu('pm-jp.z64', '/dev/shm/c8/dump'); e.load(sys.argv[1])
for i in range(int(sys.argv[3]) if len(sys.argv) > 3 else 2): e.step(0, 0, 0, 2)
cols = read_collision(e); zones = read_collision(e, 0x800D91B0); trig = read_triggers(e)
json.dump({'colliders': cols, 'zones': zones, 'triggers': trig}, open(sys.argv[2], 'w'))
print(len(cols), 'colliders', sum(len(c['tris']) for c in cols), 'tris')
for t in trig: print('trigger', hex(t['flags']), 'collider', t['collider'])
