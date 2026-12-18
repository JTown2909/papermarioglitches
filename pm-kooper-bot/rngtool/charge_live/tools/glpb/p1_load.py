"""DIAGNOSTIC: battle 2303 (phase 1) from mkend's setup: frames from the battle's start (game mode leaves the world) to the first menu, the
bolt draws (0xE00BC194) on that clock, and the first coin draw: the bolt phases relative to the load"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gl_end'))
from common_end import *
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gl_end'))
from cc_model import bolt_phases
bid = int(sys.argv[1], 16)
e = new_emu('p1l', dbg=True)
start_battle(e, bid)
setup_gl(e, 1, maxhp=10, partner=4, starbeam=1)
e.dbg_log(1); e.dbg_events()
import math
f = 0; bolts = []; menu = None; load = None
def st(b=0, x=0, y=0):
    global f
    e.step(b, x, y, 2)
    for c in e.dbg_events():
        if c['ra'] == 0xE00BC194: bolts.append(f)
    f += 1
tx, tz = -650, -150
for i in range(400):
    p = player(e); e.w8(ENC + 4, 0)
    if e.s16(GAME_MODE) != GM_WORLD: load = f; break
    yaw = math.degrees(math.atan2(tx - p['x'], -(tz - p['z']))) % 360
    st(0, *stick_world(e, yaw))
for i in range(3000):
    bs = bstate(e)
    st(A if (i % 15 == 0 and bs not in (13, 14, 17)) else 0)
    if menu is None and bstate(e) in (13, 14) and i > 50: menu = f
    if menu is not None and f > menu + 400: break
load = load or 0
print('first bs!=0', load, 'menu', menu, 'bolts', bolts[:12])
for ref in (0, load):
    b = [x - ref for x in bolts if x - ref >= 0 and x < (menu or 9999) + 300]
    ph = bolt_phases(b, (menu or 9999) + 300 - ref)
    print('ref', ref, 'phases', ph[:4], len(ph))
