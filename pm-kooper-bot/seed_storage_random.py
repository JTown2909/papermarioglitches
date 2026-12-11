"""random input search for text storage around the mac_02 direction sign: random 30-frame sequences of buttons and
stick from a base state, then 60 neutral frames; a hit is Mario's input enabled (PS_FLAG_INPUT_DISABLED clear)
while a message box stays open for 5+ frames.  usage: seed_storage_random.py BASE.st N SEED"""
import sys, random, json
from seedlib import *

base, n, seed = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
rng = random.Random(seed)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/seed_r%d' % seed)
BTN = [A, A, A, D_CBUTTON, B, Z, START, U_CBUTTON]
for t in range(n):
    seq = []
    for f in range(30):
        b = rng.choice(BTN) if rng.random() < 0.25 else 0
        if rng.random() < 0.5:
            sx, sy = rng.randint(-80, 80), rng.randint(-80, 80)
        else:
            sx, sy = 0, 0
        seq.append((b, sx, sy))
    e.load(base)
    run = 0; hit = None
    for f, (b, sx, sy) in enumerate(seq + [(0, 0, 0)] * 60):
        e.step(b, sx, sy, 2)
        pr = printers(e)
        free = not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED)
        run = run + 1 if (pr and free) else 0
        if run >= 5:
            hit = (f, status(e)); break
    if hit:
        print(json.dumps(dict(t=t, seq=seq, hit=str(hit))), flush=True)
