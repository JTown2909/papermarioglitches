"""isk_05 collision (colliders, zones, triggers) from states/isk05_e0_p2.st -> data/isk05_collision.json (cwd = bot copy)."""
import json, sys, os
sys.path.insert(0, os.getcwd())
from emu import Emu
from pm import *
from dump_collision_kpa62 import read_collision, read_triggers
OUT = sys.argv[1] if len(sys.argv) > 1 else '/dev/shm/isk05_collision.json'
e = Emu('pm-jp.z64', '/dev/shm/pmbot/i05d')
e.load(os.environ.get('ST', 'states/isk05_e0_p2.st'))
for i in range(30): e.step()
cols = read_collision(e); zones = read_collision(e, 0x800D91B0); trig = read_triggers(e)
json.dump({'colliders': cols, 'zones': zones, 'triggers': trig}, open(OUT, 'w'))
print(len(cols), player(e)); print(trig)
