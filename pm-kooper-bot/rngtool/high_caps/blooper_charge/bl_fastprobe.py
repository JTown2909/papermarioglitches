"""Fast Charge render (no debug core): Blooper state, Charge on a delayed confirm, screenshots of frames confirm+10..+70.
Writes OUT.json [{'s0':..,'calls':[..]}...] in jc_probe's shape enough for jc_e2e.py: the creation frame gets a fake
creation call, the first coin after it a fake coin call (q unknown -> marked at +40). DIAGNOSTIC: gRandSeed set at load.
usage: DISPLAY.. M64P_GFX.. fastprobe.py SEEDHEX DELAY OUT.json SHOTDIR"""
import sys, os, json, subprocess
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2
seed, delay, OUT, SHOT = int(sys.argv[1], 16), int(sys.argv[2]), sys.argv[3], sys.argv[4]
os.makedirs(SHOT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/fp%d' % os.getpid())
for i in range(30): e.step(0, 0, 0, 2)
e.load(os.environ.get('ST', 'states/blooper_c10a_menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
seq = [0] * 20 + [A] + [0] * 21 + [(0, -70)] + [0] * 14 + [A] + [0] * 19 + [0] * delay + [A]
L = []; conf = None
for i, x in enumerate(seq + [0] * 90):
    b, y = (x, 0) if not isinstance(x, tuple) else (0, x[1])
    s0 = e.u32(SEED); e.step(b, 0, y, 2)
    if i == len(seq) - 1: conf = i
    L.append({'s0': s0, 'calls': [], 'in': [b, 0, y]})
    if conf is not None and conf + 10 <= i <= conf + 75:
        subprocess.run(['import', '-window', 'root', '-crop', '640x480+80+60', '+repage', '%s/%04d.png' % (SHOT, i)], check=True)
c = conf + 13; L[c]['calls'].append(['0xe00d6160', 360, 0]); L[c + 40]['calls'].append(['0x80146d54', 100, 0])
json.dump(L, open(OUT, 'w')); print('seed %08x conf %d c %d truth %08x' % (seed, conf, c, L[c]['s0']))
