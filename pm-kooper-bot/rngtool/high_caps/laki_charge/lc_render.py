"""Lakilester T1 menu -> Super Charge (badge 0x10C; Jump, down twice) -> rays -> 2 s more: a Glide64 screenshot of every game frame
(s%04d.png) for the capture simulation (jr_charge/jc_capsim.py), the native e2e (lc_e2e.py) and the page test; truth.json has the
seed at the rays' frame 0, the first coin frame q and the next flower frame (frame-0 numbering, from the replayed model).
DIAGNOSTIC: gRandSeed set at load. usage: DISPLAY.. M64P_GFX.. lc_render.py SEEDHEX DELAY OUTDIR [NAFTER=140]"""
import sys, os, json, subprocess, shutil
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2
seed, delay, OUT = int(sys.argv[1], 16), int(sys.argv[2]), sys.argv[3]
NA = int(sys.argv[4]) if len(sys.argv) > 4 else 140
os.makedirs(OUT, exist_ok=True)
dd = '/dev/shm/pmbot/lcr%d' % os.getpid(); os.makedirs(dd, exist_ok=True)
shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', dd)
e = Emu('pm-jp.z64', dd)
for i in range(30): e.step(0, 0, 0, 2)
e.load(os.environ.get('ST', 'states/boss_1905_sc_menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
seq = [0] * 20 + [A] + [0] * 21 + [(0, -70)] + [0] * 14 + [(0, -70)] + [0] * 14 + [A] + [0] * 30 + [0] * delay + [A]
conf = len(seq) - 1; S = []
for i, x in enumerate(seq + [0] * NA):
    b, y = (x, 0) if not isinstance(x, tuple) else (0, x[1])
    S.append(e.u32(SEED)); e.step(b, 0, y, 2)
    subprocess.run(['import', '-window', 'root', '-crop', '640x480+80+60', '+repage', '%s/s%04d.png' % (OUT, i)], check=True)
json.dump({'seed': seed, 'delay': delay, 'conf': conf, 'c': conf + 13, 'truth': '%08x' % S[conf + 13], 'n': len(S), 'seeds': S}, open(OUT + '/truth.json', 'w'))
print('seed %08x conf %d truth %08x frames %d' % (seed, conf, S[conf + 13], len(S)))
shutil.rmtree(dd, ignore_errors=True)
