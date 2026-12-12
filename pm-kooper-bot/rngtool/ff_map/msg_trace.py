"""Blooper intro message -> battle trace (debug core): every rand_int per frame, from walking into the trigger, through a held
message (HOLD frames after the first shake draw), the A, the battle start (A every CAD frames outside menus: the intro text box),
to Mario's first menu and TAIL frames on it. One JSON per run: rows [frame, LCG advances, [[site, max], ...], battle state, seed after].
env NOPRESS=N: no A for N frames after the release.
usage: M64P_DBG=1 msg_trace.py OUT.json SEEDHEX HOLD CAD [TAIL] [PRE]   (PRE idle frames in tik_01 before walking: moves the drips)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
out, sd, H, CAD = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4])
TAIL = int(sys.argv[5]) if len(sys.argv) > 5 else 200
PRE = int(sys.argv[6]) if len(sys.argv) > 6 else 0
NOP = int(os.environ.get('NOPRESS', '0'))     # no A for this many frames after the release (let the intro text print by itself)
f = FF('mt'); f.load(os.environ.get('ST', 'states/ff_tik01.st'), sd); f.idle(PRE); m0 = None
for k in range(600):
    r = f.step(0, -80, 0)
    if any(c[1] == 10000 for c in r['c']): m0 = len(f.rows) - 1; break
f.idle(H - 1); a = len(f.rows); f.step(A); k = 0
while k < 4000 and not (bstate(f.e) == 13 and k > 30):
    f.step(A if (k >= NOP and k % CAD == CAD - 1 and bstate(f.e) not in (13, 14, 17)) else 0); k += 1
menu = len(f.rows); f.idle(TAIL)
json.dump(dict(seed='%08x' % sd, hold=H, cad=CAD, pre=PRE, m0=m0, a=a, menu=menu,
               rows=[[r['f'], r['n'], [list(c) for c in r['c']], r['bs'], r['s1']] for r in f.rows]), open(out, 'w'))
print('m0', m0, 'A', a, 'menu', menu, flush=True)
