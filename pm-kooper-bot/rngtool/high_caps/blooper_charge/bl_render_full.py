"""Blooper T1 menu -> Charge (badge 0x10A) -> rays -> 2 s more, a Glide64 screenshot of every game frame (s%04d.png),
for the capture simulation (jr_charge/jc_capsim.py) and the page test. DIAGNOSTIC: gRandSeed set at load.
usage: DISPLAY.. M64P_GFX.. render_full.py SEEDHEX DELAY OUTDIR   (writes OUTDIR/truth.json)"""
import sys, os, json, subprocess
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2
seed, delay, OUT = int(sys.argv[1], 16), int(sys.argv[2]), sys.argv[3]
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/rf%d' % os.getpid())
for i in range(30): e.step(0, 0, 0, 2)
e.load(os.environ.get('ST', 'states/blooper_c10a_menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
seq = [0] * 40 + [A] + [0] * 21 + [(0, -70)] + [0] * 14 + [A] + [0] * 19 + [0] * delay + [A]
conf = len(seq) - 1; S = []
for i, x in enumerate(seq + [0] * 140):
    b, y = (x, 0) if not isinstance(x, tuple) else (0, x[1])
    S.append(e.u32(SEED)); e.step(b, 0, y, 2)
    subprocess.run(['import', '-window', 'root', '-crop', '640x480+80+60', '+repage', '%s/s%04d.png' % (OUT, i)], check=True)
json.dump({'seed': seed, 'conf': conf, 'c': conf + 13, 'truth': '%08x' % S[conf + 13], 'n': len(S)}, open(OUT + '/truth.json', 'w'))
print('seed %08x conf %d truth %08x frames %d' % (seed, conf, S[conf + 13], len(S)))
