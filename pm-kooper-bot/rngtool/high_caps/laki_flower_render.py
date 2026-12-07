"""(run from bot1/) Render the Lakilester battle menu (battle 0x1905, stage flo_01) for SEED: N frames idle, a screenshot
every frame, and each background-flower spawn's draws (x 0..250, z 0..40, life 0..30, wait 0..20). DIAGNOSTIC: gRandSeed
written at the start (setup only). usage: DISPLAY=:77 M64P_GFX=.../mupen64plus-video-glide64mk2.so PYTHONPATH=.
python3 laki_flower_render.py STATE SEEDHEX N OUTDIR"""
import sys, os, json
from emu import *
from pm import *
from btl import *
from rngsim import *
from PIL import ImageGrab
st, seed, N, OUT = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), sys.argv[4]
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lkr%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.bp_add(RAND_INT)
e.load(st); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                                   # DIAGNOSTIC: seed
e.dbg_log(1); e.dbg_events()
spawns = []
for f in range(N):
    s = e.u32(SEED); e.step(0, 0, 0, 2)
    v = []
    for x in e.dbg_events():
        s, r = rand_int(s, x['a0']); v.append((x['a0'], r))
    fl = [r for m, r in v if m in (250, 40, 30, 20)]
    if len(fl) == 4: spawns.append({'f': f, 'x': fl[0], 'z': fl[1], 'life': fl[2], 'wait': fl[3]})
    ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%04d.png' % (OUT, f), compress_level=1)
json.dump(spawns, open(OUT + '/spawns.json', 'w'))
print(len(spawns), spawns[:6])
