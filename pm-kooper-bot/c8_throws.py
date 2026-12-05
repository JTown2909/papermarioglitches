"""Throw log: for each seed, the frames a Dry Bones / Hammer Bro starts a projectile (its hitbox NPC leaves the parked
spot) and the outcome. c8_throws.py state 'prog' nseeds [pre]"""
import os, sys, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c8_sim import *
st, prog, n = sys.argv[1], json.loads(sys.argv[2]), int(sys.argv[3]); pre = int(sys.argv[4]) if len(sys.argv) > 4 else 11
r = Room(st); e = r.e
rnd = random.Random(12345); seeds = [rnd.getrandbits(32) for _ in range(n)]
for s in seeds:
    e.load(st); e.w32(SEED, s); e.w32(SEED2, s)
    f = 0; res = None; live = {}; throws = []
    for b, x, y, k in [(0, 0, 0, pre)] + prog + [(0, 0, 0, 200)]:
        for i in range(k):
            e.step(b if i == 0 else b & ~Z, x, y, 2); f += 1; gm = e.s16(GAME_MODE)
            for q in npcs(e):
                vis = q['id'] >= 0 and q['y'] > -500 and q['id'] not in (0, 4) and q['y'] > 5
                if vis and not live.get(q['id']): throws.append((f, q['id'], round(q['x']), round(q['z'])))
                live[q['id']] = vis
            if gm == 8: res = 'enc'
            if gm in (5, 7): res = 'exit'
            if res: break
        if res: break
    print(hex(s), res, f, throws)
