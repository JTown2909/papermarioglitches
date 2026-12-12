"""Hold-length check (normal core, no call-site logging): walk into Blooper's trigger from states/ff_tik01.st, hold the message
H frames after its first draw (first draw found by the seed jump), press A, mash A every 2 frames outside menus to Mario's first
menu; record the menu frame (from the A) and the LCG distance of the menu seed from H0's. One more hold frame should add
12 + 1 draws (+ a coin / drip now and then) at the same menu frame.
usage: ff_hold_check.py OUT.json H0 N [SEEDHEX]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ['M64P_DBG'] = '0'
from fflib import *
out, H0, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
sd = int(sys.argv[4], 16) if len(sys.argv) > 4 else 0x12345678
f = FF('ffh'); res = []; ref = None
for H in range(H0, H0 + N):
    f.load('states/ff_tik01.st', sd); m0 = None
    for k in range(600):
        r = f.step(0, -80, 0)
        if r['n'] >= 5: m0 = len(f.rows) - 1; break        # the message's first frame draws 2 + step; full frames 13
    f.idle(H - 1); a = len(f.rows); f.step(A); k = 0
    while k < 4000 and not (bstate(f.e) == 13 and k > 30):
        f.step(A if (k % 2 == 1 and bstate(f.e) not in (13, 14, 17)) else 0); k += 1
    s = f.e.u32(SEED); menu = len(f.rows) - a
    if ref is None: ref = s
    d = dist(ref, s, 3000000)
    res.append(dict(H=H, m0=m0, menu_after_A=menu, seed='%08x' % s, dist_from_H0=d))
    print(H, 'm0', m0, 'menu', menu, '%08x' % s, 'dist', d, 'step/H', (d / (H - H0)) if H > H0 else '', flush=True)
json.dump(res, open(out, 'w'), indent=1)
