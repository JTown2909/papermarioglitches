"""Lakilester T1 menu -> Super Charge -> popup -> partner Strategies, Do Nothing -> Lakilester's turn -> Mario's T2 menu (+ TAIL frames):
a Glide64 screenshot of every game frame (s%04d.png) for the capture simulation and the page test of the whole Super Charge flow
(test_high_caps_lkcharge.js CAP= ... TURN=1); truth.json has the seed before every frame and the frames of the marks.
DIAGNOSTIC: gRandSeed set at load. usage: DISPLAY.. M64P_GFX.. lc_render_turn.py SEEDHEX DSEED OUTDIR [TAIL=330]"""
import sys, os, json, subprocess, shutil, random
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2
seed, dseed, OUT = int(sys.argv[1], 16), int(sys.argv[2]), sys.argv[3]
TAIL = int(sys.argv[4]) if len(sys.argv) > 4 else 330
rnd = random.Random(dseed * 7919 + seed)
os.makedirs(OUT, exist_ok=True)
dd = '/dev/shm/pmbot/lcrt%d' % os.getpid(); os.makedirs(dd, exist_ok=True)
shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', dd)
e = Emu('pm-jp.z64', dd)
for i in range(30): e.step(0, 0, 0, 2)
e.load(os.environ.get('ST', 'states/boss_1905_scs_menu.st')); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)
S = []; marks = {}
def step(b=0, x=0, y=0):
    S.append(e.u32(SEED)); e.step(b, x, y, 2)
    subprocess.run(['import', '-window', 'root', '-crop', '640x480+80+60', '+repage', '%s/s%04d.png' % (OUT, len(S) - 1)], check=True)
def w(n, b=0, x=0, y=0):
    for i in range(n): step(b if i == 0 else 0, x if i == 0 else 0, y if i == 0 else 0)
def until(states, cap=3000):
    for f in range(cap):
        if bstate(e) in states: return f
        step()
    raise RuntimeError('stuck in %d' % bstate(e))
w(40); w(22, A); w(15, 0, 0, -70); w(15, 0, 0, -70); w(20, A); until([17], 60); w(rnd.randint(2, 30)); marks['charge'] = len(S); step(A)
K = rnd.choice([None, rnd.randint(77, 130)])
if K is not None:
    while len(S) < marks['charge'] + K: step()
    marks['popup'] = len(S); step(A)
until([14]); w(10); w(15, 0, 0, 70); w(25, A); w(12, 0, 0, -70); w(rnd.randint(2, 30)); marks['partner'] = len(S); step(A)
until([15, 16, 18, 19, 20, 21, 22, 27, 28, 32, 13], 600); until([13], 4000); marks['menu2'] = len(S); w(TAIL)
c = marks['charge'] + 13
json.dump({'seed': seed, 'conf': marks['charge'], 'c': c, 'truth': '%08x' % S[c], 'n': len(S), 'marks': marks, 'seeds': S}, open(OUT + '/truth.json', 'w'))
print('seed %08x truth %08x marks %s frames %d' % (seed, S[c], marks, len(S)))
shutil.rmtree(dd, ignore_errors=True)
