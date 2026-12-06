"""screenshot chosen frames of a kzn_11 input list (per-frame (buttons, x, y) from the entry state).
Run on Xvfb with M64P_GFX set (see kzn11_video.py). usage: kzn11_render.py ROUTE.json OUTDIR f1,f2,... (frame n = after n inputs)"""
import os, sys, json, subprocess, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kzn11_lib import *
route, out, want = json.load(open(sys.argv[1])), sys.argv[2], {int(v) for v in sys.argv[3].split(',')}
os.makedirs(out, exist_ok=True)
os.makedirs('/dev/shm/kzn11/rnd', exist_ok=True)
shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', '/dev/shm/kzn11/rnd/')
e = make_emu('rnd'); e.load(STATE)
for f, (b, x, y) in enumerate(route):
    e.step(b, x, y, 2)
    if f + 1 in want:
        subprocess.run(['import', '-window', 'root', os.path.join(out, 'e%04d.png' % (f + 1))], check=True)
        p = player(e); print(f + 1, round(p['x']), round(p['y']), round(p['z']), p['action'], flush=True)
