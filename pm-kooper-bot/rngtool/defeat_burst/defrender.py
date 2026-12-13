"""Same inputs as deflog.py on the normal core + glide64; save frames F0..F1 and gRandSeed at each frame start.
usage: defrender.py STATE SEEDHEX OUTDIR F0 F1"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import bstate, BSTATUS
from rngsim import SEED, SEED2
from PIL import ImageGrab
ST, SD, OUT, F0, F1 = sys.argv[1], int(sys.argv[2], 16), sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/sdr%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, SD); e.w32(SEED2, SD)
if os.environ.get('LVL'): e.w8(PLAYER_DATA + 9, int(os.environ['LVL']))   # DIAGNOSTIC Mario level (star count)
acts = [e.u32(BSTATUS + 0xE0 + 4 * i) for i in range(24)]
for a in [a for a in acts if 0x80000000 < a < 0x80800000]: e.w8(a + 0x1B8, 1)
seeds = []; k = 0
def step(b=0):
    global k
    seeds.append(e.u32(SEED)); e.step(b, 0, 0, 2)
    if F0 <= k <= F1:
        ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (OUT, k), compress_level=1)
    k += 1
for j in range(3):
    step(A)
    for i in range(20): step()
while k <= F1: step()
json.dump(['%08x' % s for s in seeds], open(OUT + '/seeds.json', 'w'))
print('done', k)
