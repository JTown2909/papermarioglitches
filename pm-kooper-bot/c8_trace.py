"""Trace one run (Mario and every enemy / projectile NPC every K frames): c8_trace.py state 'prog' seed [pre] [K] [from]."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c8_sim import *
st, prog, seed = sys.argv[1], json.loads(sys.argv[2]), int(sys.argv[3], 0)
pre = int(sys.argv[4]) if len(sys.argv) > 4 else 11; K = int(sys.argv[5]) if len(sys.argv) > 5 else 5; F0 = int(sys.argv[6]) if len(sys.argv) > 6 else 0
r = Room(st); e = r.e; e.load(st); e.w32(SEED, seed); e.w32(SEED2, seed)
f = 0; res = None
for b, x, y, n in [(0, 0, 0, pre)] + prog + [(0, 0, 0, 300)]:
    for i in range(n):
        e.step(b if i == 0 else b & ~Z, x, y, 2); f += 1; gm = e.s16(GAME_MODE)
        if (f % K == 0 and f >= F0) or gm in (5, 7, 8):
            p = player(e)
            print(f, 'M(%.1f,%.1f) a%d' % (p['x'], p['z'], p['action']), ' '.join('%d:(%d,%d,%d)' % (q['id'], q['x'], q['y'], q['z']) for q in npcs(e) if q['id'] >= 0 and q['y'] > -500))
        if gm == 8: res = 'enc'
        if gm in (5, 7): res = 'exit'
        if res: break
    if res: break
print(res, f)
