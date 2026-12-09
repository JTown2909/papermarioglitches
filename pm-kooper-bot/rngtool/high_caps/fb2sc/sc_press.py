"""High Caps phase 2 strat: press a planned Power Bounce target A in the emulator on a sc_render.py render. OUT/y.st is the Power Bounce
target screen (the emulator runs step RB on loading it); the target A on step M + d for each d given (d in frames from the Super Charge
confirm, the page's plan numbering), the action command on the first frame of every window, the hits counted (Bowser's HP drops).
Run from /tmp/claude-0/pm/bot1 with PYTHONPATH=. (M64P_R4300=0, the same core as the render): python3 sc_press.py OUT d [d ...]"""
import sys, os, json
RNG = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RNG, 'fb2_route'))
from route import *
out = sys.argv[1]; T = json.load(open(os.path.join(out, 'truth.json'))); M, RB = T['M'], T['RB']
r = Run('hcscp', log=False); res = {}
for d in map(int, sys.argv[2:]):
    D = M + d
    if D <= RB: res[d] = None; continue
    r.load(os.path.join(out, 'y.st'))
    for i in range(D - RB - 1): r.step(0)
    r.step(A); hits = 0; last = r.bowser_hp()[0]; armed = True; dmg = []
    for f in range(800):
        q = r.e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
        if pr: armed = False
        if q != -1: armed = True
        r.step(A if pr else 0)
        h = r.bowser_hp()[0]
        if h < last: hits += 1; dmg.append(last - h)
        last = h
    res[d] = dict(hits=hits, dmg=dmg)
print(json.dumps(res))
