"""Render a held message (normal core + glide64 on an X display) and save every game frame's picture plus gRandSeed after it.
Same setup as msg_probe.py: tik_01 (Blooper's room), optional message substitution MSG (DIAGNOSTIC setup write of the trigger
script's message id), seed SEED written at the start (DIAGNOSTIC). Frame k's picture is grabbed after step k; seeds[k] is
gRandSeed after that step.
usage: DISPLAY=:97 M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so PYTHONPATH=. \
       shake_render.py OUTDIR SEEDHEX MSG|- WALK HOLD      (WALK: frames of walking left before the hold, from msg_probe's first frame)"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from rngsim import SEED, SEED2
from PIL import ImageGrab
OUT, SD = sys.argv[1], int(sys.argv[2], 16)
MSG = int(sys.argv[3], 16) if sys.argv[3] != '-' else None
WALK, HOLD = int(sys.argv[4]), int(sys.argv[5])
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/smr%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load('states/ff_tik01.st'); e.step(0, 0, 0, 2)
e.w32(SEED, SD); e.w32(SEED2, SD)                                  # DIAGNOSTIC: seed
if MSG is not None:
    for a in range(0x80240000, 0x80260000, 4):
        if e.u32(a) == 0x00080000 and e.u32(a - 12) == 0x43 and 0x802C0000 <= e.u32(a - 4) < 0x802E0000:
            e.w32(a, MSG)                                          # DIAGNOSTIC: message id
seeds = []
for k in range(WALK): e.step(0, 0, -80, 2) if False else e.step(0, -80, 0, 2)
for k in range(HOLD):
    e.step(0, 0, 0, 2); seeds.append(e.u32(SEED))
    ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (OUT, k), compress_level=1)
json.dump(dict(seed0='%08x' % SD, msg=sys.argv[3], walk=WALK, seeds=['%08x' % s for s in seeds]), open(OUT + '/seeds.json', 'w'), indent=1)
print('done', len(seeds))
