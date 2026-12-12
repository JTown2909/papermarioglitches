"""Turn shake_measure.py output into shake_search constraints: keep char shifts with NCC >= MINS that sit within TOL capture px of
a multiple of the game-pixel size PX (one shake step = 1 game pixel); frame j = position in FRAMES (the ref frame is j = 0).
usage: shake_constraints.py MEAS.json REF FRAME[,..] [PX=3.0] [TOL=0.8] [MINS=0.6]"""
import sys, json
m = json.load(open(sys.argv[1])); REF = sys.argv[2]; FR = sys.argv[3].split(',')
PX = float(sys.argv[4]) if len(sys.argv) > 4 else 3.0
TOL = float(sys.argv[5]) if len(sys.argv) > 5 else 0.8
MINS = float(sys.argv[6]) if len(sys.argv) > 6 else 0.6
out = []
for j, f in enumerate(FR, 1):
    for k, r in enumerate(m[f]):
        if r['score'] < MINS: continue
        for a, v in ((0, r['dx']), (1, r['dy'])):
            q = round(v / PX)
            if abs(v - q * PX) <= TOL and abs(q) <= 1: out.append('%d %d %d %d' % (j, k, a, q))
print('; '.join(out))
