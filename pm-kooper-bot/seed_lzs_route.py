"""Build a real-input LZS route in mac_02 (JP): from entry 3 (mac_03 side, (0,0,600)) jump onto the south exit
floor deilis (collider 3) so the exit trigger fires midair and EVT_EXIT_WALK blocks in UseExitHeading, land with a
neutral stick, then chain LZS jumps (A on the frame after the landing frame) greedily toward Bub-ulb's talk spot
(130, 480), keeping the exit stored.  The final landing state is the start of the talk test.  Writes
data/seed_lzs_route.json = {"inputs": [[buttons, x, y], ...], "jumps": [...]} (one entry per game frame, ending on
the neutral landing frame; the next input, A, starts the talk) and /dev/shm/seedstates/lzs_talk_ready.st."""
import os, sys, math, json, shutil
from lzslib_seed import *
from lzs import Lzs
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lzroute')
for i in range(5): e.step(0, 0, 0, 2)
L = Lzs(e, '/dev/shm/pmbot/lzroute_t')
D = '/dev/shm/pmbot/lzroute_s'; os.makedirs(D, exist_ok=True)
START = '/dev/shm/seedstates/mac02_e3.st'
T = (130.0, 480.0)
inputs, jumps = [], []

def add(sx, sy, ah, frames):
    land_at = frames - 1
    for f in range(land_at): inputs.append([A if f < ah else 0, sx, sy])
    inputs.append([0, 0, 0])
    jumps.append(dict(sx=sx, sy=sy, a_hold=ah, frames=frames))

r, s = L.jump(START, D + '/r0.st', 0, -80, 6)
assert r == 'ready' and stored_exit(e), (r, s)
add(0, -80, 6, s['frames']); cur = D + '/r0.st'
for step in range(10):
    e.load(cur); p = player(e); d0 = math.hypot(p['x'] - T[0], p['z'] - T[1])
    print('jump', len(jumps), 'at', round(p['x'], 1), round(p['y'], 1), round(p['z'], 1), 'dist', round(d0, 1), flush=True)
    if d0 < 5: break
    best = None; base = math.atan2(T[0] - p['x'], T[1] - p['z'])
    for da in range(-60, 61, 10):
        a = base + math.radians(da)
        for mag in (20, 30, 50, 80):
            sx, sy = int(round(mag * math.sin(a))), int(round(-mag * math.cos(a)))
            for ah in (3, 6, 12):
                r, s = L.jump(cur, D + '/c.st', sx, sy, ah)
                if r != 'ready' or not stored_exit(e): continue
                d = math.hypot(s['x'] - T[0], s['z'] - T[1])
                if best is None or d < best[0]:
                    best = (d, sx, sy, ah, s['frames']); shutil.copy(D + '/c.st', D + '/best.st')
    assert best
    add(*best[1:]); cur = D + '/s%d.st' % step; shutil.copy(D + '/best.st', cur)
# verify by straight replay
e.load(START)
for b, x, y in inputs: e.step(b, x, y, 2)
s = lz_status(e); print('replay end', s)
assert s['exit'] and s['act'] == 10
e.save('/dev/shm/seedstates/lzs_talk_ready.st')
os.makedirs('data', exist_ok=True)
json.dump(dict(start='mac02_e3.st (mac_02 entry 3, Goombario)', inputs=inputs, jumps=jumps), open('data/seed_lzs_route.json', 'w'))
print(len(inputs), 'frames', jumps)
