"""Videos for the isk_05 slit (cwd = bot copy, under Xvfb + Glide64mk2: DISPLAY, M64P_GFX, M64P_DATA set).
MODE=closest: from the room entry, Speedy Spin chain toward world angle 72 deg (the closest real approach found,
12.4 units from invisible wall 8). MODE=forced: Mario set on the landing at (486.95, -293.57), jump toward 110 deg with his
speed held at 80 by RAM (impossible in a run) - he passes the slit corner into the void. Frames -> OUT dir (PNG, overlay)."""
import os, sys, math
sys.path.insert(0, os.getcwd()); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import ImageGrab, ImageDraw
MODE = os.environ.get('MODE', 'closest'); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'isk05_make_state.py')).read()
src = src.replace("e.save('states/isk05_e0_p%d.st' % PARTNER); print('saved')", '')
g = {}; exec(compile(src, 'isk05_make_state', 'exec'), g); e = g['e']      # the state can't be loaded under the video plugin: replay the walk-in
import isk05_slit_search as S
from pm import player, PLAYER, PS_CURSPEED
S.CAL['ax'], S.CAL['ay'] = -131.55792352080283, 139.97029431996663
e.w32(e.u32(S.GCOLL + 4) + 2 * 0x1C, 0)     # door collider solid, as after the Stone Chomp ambush (the door model still draws open)
e.step(0, 0, 0, 2)
JAMB = MODE.startswith('jamb')
def jd(x, z): return math.hypot(x - 498, z + 287)
def w8(x, z):
    if JAMB: return jd(x, z)
    ax, az, bx, bz = 429, -270, 455, -262; dx, dz = bx - ax, bz - az
    t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return math.hypot(x - ax - t * dx, z - az - t * dz)
n = [0]; best = [99.0]
def grab(inp, title, note=''):
    im = ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ['DISPLAY']); d = ImageDraw.Draw(im)
    p = player(e); dist = w8(p['x'], p['z']); best[0] = min(best[0], dist)
    d.rectangle([0, 0, 640, 58], fill=(0, 0, 0)); d.rectangle([0, 430, 640, 480], fill=(0, 0, 0))
    d.text((8, 6), title, fill=(255, 220, 120)); d.text((8, 24), note, fill=(255, 255, 255))
    d.text((8, 40), 'frame %d   input: %s' % (n[0], inp), fill=(180, 230, 255))
    lab = 'Mario centre to the lower door-frame corner (498,-287): %.1f units (closest %.1f)' if JAMB else 'Mario centre to the invisible wall sealing the slit: %.1f units (closest %.1f)'
    d.text((8, 436), lab % (dist, best[0]), fill=(255, 255, 255))
    d.text((8, 454), 'x %.1f  y %.1f  z %.1f   speed %.1f' % (p['x'], p['y'], p['z'], p['speed']), fill=(200, 200, 200))
    im.save(os.path.join(OUT, 'f%04d.png' % n[0])); n[0] += 1
def goto(tx, tz, T, note, mag=80):
    for f in range(200):
        p = player(e); dx, dz = tx - p['x'], tz - p['z']
        if math.hypot(dx, dz) < 2.5: break
        sx, sy = S.stick(math.degrees(math.atan2(dz, dx)) % 360, mag if math.hypot(dx, dz) > 8 else 30)
        e.step(0, sx, sy, 2); grab('stick (%d,%d)' % (sx, sy), T, note)
    for i in range(8): e.step(0, 0, 0, 2); grab('-', T, note)
if MODE == 'jamb':
    T = 'isk_05 Pyramid Stone Room: closest real attempt at the lower door frame'
    J = [float(v) for v in os.environ['JPLAN'].split(',')]      # tx, tz, pin_deg, P, deg, act(0 walk 1 spin 2 jump 3 tap), mag
    for i in range(15): e.step(0, 0, 0, 2); grab('-', T, 'room entry; door collision shut as after the Stone Chomp ambush (model still drawn open)')
    goto(J[0], J[1], T, 'walk down off the landing to the floor right under the near door jamb')
    psx, psy = S.stick(J[2], 80)
    for f in range(int(J[3])): e.step(0, psx, psy, 2); grab('stick pinned into the jamb (%d,%d)' % (psx, psy), T, 'pin against the lower door frame')
    sx, sy = S.stick(J[4], int(J[6])); act = int(J[5])
    for f in range(30):
        b = (0x80 if act == 2 and f < 6 else 0) | (S.Z if act == 1 and f < 2 else 0)
        tap = act == 3 and f % 2
        e.step(b, 0 if tap else sx, 0 if tap else sy, 2)
        grab(('A + ' if b & 0x80 else 'Z + ' if b else '') + ('neutral' if tap else 'stick (%d,%d)' % (sx, sy)), T, 'turn and %s from the pin' % ['walk', 'spin', 'jump', 'tap'][act])
    for i in range(25): e.step(0, 0, 0, 2); grab('-', T, 'no clip: Mario got no closer than %.1f units to the corner, still in the room' % best[0])
elif MODE == 'closest':
    T = 'isk_05 Pyramid Stone Room: closest real attempt at the slit'
    for i in range(20): e.step(0, 0, 0, 2); grab('-', T, 'room entry; door collision shut as after the Stone Chomp ambush (model still drawn open)')
    sx, sy = S.stick(72, 80)
    for f in range(70):
        b = S.Z if f % 22 == 0 else 0
        e.step(b, sx, sy, 2); grab(('Z + ' if b else '') + 'stick toward the slit (%d,%d)' % (sx, sy), T, 'Speedy Spin chain into the slit corner')
    for i in range(30): e.step(0, sx, sy, 2); grab('stick toward the slit', T, 'pinned: Mario stops about 12.4 units short - no clip')
else:
    T = 'RAM-FORCED, NOT POSSIBLE IN A RUN: speed held at 80 by memory writes'
    for k, v in (('x', 486.95), ('y', 25.0), ('z', -293.57)): e.wf32(PLAYER + {'x': 0x28, 'y': 0x2C, 'z': 0x30}[k], v)
    e.wf32(PLAYER + PS_CURSPEED, 0.0)
    for i in range(20): e.step(0, 0, 0, 2); grab('-', T, 'Mario placed on the landing (real top speed here is about 11)')
    sx, sy = S.stick(110, 80)
    for f in range(30):
        e.step(0x80 if f < 6 else 0, sx, sy, 2)
        if f >= 1: e.wf32(PLAYER + PS_CURSPEED, 80.0)
        grab('A + stick 110 deg, speed forced to 80', T, 'jump: passes the slit corner, lands in the void behind the left wall')
    for i in range(20): e.step(0, 0, 0, 2); grab('-', T, 'no floor there: not the exit passage either')
print('frames', n[0], 'closest', round(best[0], 2))
