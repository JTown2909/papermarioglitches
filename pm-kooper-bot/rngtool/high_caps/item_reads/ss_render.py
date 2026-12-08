"""Render a Shooting Star use on Blooper's first turn for SEED: a screenshot every game frame from F0 to F1 after the
target confirm, plus each star's five draws (x, z, dx, dz, frames). DIAGNOSTIC: gRandSeed set at load.
usage: DISPLAY=:N M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so M64P_DBG=1 M64P_R4300=0
python3 ss_render.py STATE SEEDHEX OUTDIR [F0 F1]"""
import sys, os, json, subprocess
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, rand_int
ST, seed, OUT = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]
F0, F1 = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (30, 170)
os.makedirs(OUT, exist_ok=True)
import shutil
DD = '/dev/shm/pmbot/ssr%d' % os.getpid(); os.makedirs(DD, exist_ok=True)
shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', DD)
e = Emu('pm-jp.z64', DD)
for i in range(30): e.step(0, 0, 0, 2)
e.bp_add(RAND_INT)
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
e.dbg_log(1); e.dbg_events()
f = 0; stars = []; conf = None
def step(b=0, x=0, y=0, shot=False):
    global f
    s = e.u32(SEED); e.step(b, x, y, 2); v = []
    for d in e.dbg_events():
        mx = d['a0'] if d['a0'] < 0x80000000 else d['a0'] - (1 << 32)
        s, r = rand_int(s, mx); v.append((hex(d['ra']), mx, r))
    st = [r for ra, mx, r in v if ra.startswith('0x802a1')]
    if conf is not None and st: stars.append({'f': f - conf, 'v': st})
    if shot: subprocess.run(['import', '-window', 'root', '-crop', '640x480+80+60', '+repage', '%s/s%04d.png' % (OUT, f - conf)], check=True)
    f += 1
for i in range(40): step()
step(0, -70); [step() for i in range(10)]
step(A); [step() for i in range(20)]
step(0, 0, -70); [step() for i in range(10)]
step(A); [step() for i in range(20)]
conf = f; step(A)
while f - conf < F1: step(shot=(f - conf) >= F0)
json.dump({'seed': '%08x' % seed, 'stars': stars}, open(OUT + '/stars.json', 'w'))
print('%08x stars %d first %s' % (seed, len(stars), stars[:3]))
