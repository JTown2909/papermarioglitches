"""kpa_62 collision (colliders, zones, triggers) from the entry-1 state -> data/kpa62_collision.json."""
import json, sys
import os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(HERE)
from emu import Emu
from pm import *
from dump_collision_kpa62 import read_collision, read_triggers
e = Emu('pm-jp.z64', '/dev/shm/pmbot/k62d')
e.load('states/kpa62_e1.st')
for i in range(30): e.step()
cols = read_collision(e); zones = read_collision(e, 0x800D91B0); trig = read_triggers(e)
json.dump({'colliders': cols, 'zones': zones, 'triggers': trig}, open(os.path.join(HERE, 'data', 'kpa62_collision.json'), 'w'))
print(len(cols), player(e)); print(trig)
