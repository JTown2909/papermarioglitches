"""Render the First Strike banner (nok_13 Koopa walk-in, as fs_probe.py) with glide64 and save frames FROM..TO plus gRandSeed after each.
usage: DISPLAY=:97 M64P_DATA=/usr/share/games/mupen64plus M64P_GFX=.../mupen64plus-video-glide64mk2.so PYTHONPATH=. \
       fs_render.py OUTDIR SEEDHEX FROM TO   (SEED written at the start: DIAGNOSTIC)"""
import sys, os, json, math
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from nav import stick_world
from rngsim import SEED, SEED2
from PIL import ImageGrab
OUT, SD, A0, A1 = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4])
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/fsr%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load('states/nok13_e0_laki2.st'); e.step(0, 0, 0, 2)
e.w32(SEED, SD); e.w32(SEED2, SD)
tx, tz = -650, -150; seeds = {}
for k in range(A1 + 1):
    if e.s16(GAME_MODE) == GM_WORLD:
        p = player(e); yaw = math.degrees(math.atan2(tx - p['x'], -(tz - p['z']))) % 360
        e.step(0, *stick_world(e, yaw), 2)
    else: e.step(0, 0, 0, 2)
    seeds[k] = e.u32(SEED)
    if k >= A0: ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (OUT, k), compress_level=1)
json.dump(dict(seed0='%08x' % SD, seeds=['%08x' % seeds[k] for k in range(A1 + 1)]), open(OUT + '/seeds.json', 'w'), indent=1)
