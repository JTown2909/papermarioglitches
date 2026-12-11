"""text-storage / input-count search at the mac_02 direction sign with the runner's tools: buffer a spin (Z on
frame 0), hold C-down (partner ability: Goombario tattle / Bombette) from frame c for L frames, press A (read the
sign) on frame a.  Flags: two message boxes at once, Mario's input flag clear while a box stays open 5+ frames,
or inputDisabledCount != 0 while the flag is clear (count imbalance).
usage: seed_storage_spin.py E3_STATE.st OUT.jsonl WORKER NWORKERS"""
import sys, json, os
from seedlib import *

e3, out, wk, nw = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
e = Emu('pm-jp.z64', '/dev/shm/pmbot/spin_' + os.path.basename(out))
e.load(e3)
walk_to(e, -60, -175, tol=3, mag=60, maxf=300)
for k in range(30): e.step(A if k < 8 else 0, -70, 0, 2)
for k in range(30):
    sx, sy, d = stick_to(e, -92, -182, 50); e.step(0, sx, sy, 2)
base = '/dev/shm/pmbot/spin_' + os.path.basename(out) + '/base.st'
e.save(base)
print('at sign', status(e), flush=True)
jobs = [(z, a, c, L) for z in (0, 1) for a in range(0, 24) for c in range(0, 24) for L in (1, 4, 12, 30)]
n = 0
with open(out, 'w') as fo:
    for i, (z, a, c, L) in enumerate(jobs):
        if i % nw != wk: continue
        e.load(base)
        run = 0; info = None; mxp = 0
        for f in range(150):
            b = Z if (z and f == 0) else 0
            if c <= f < c + L: b |= D_CBUTTON
            if f == a: b |= A
            e.step(b, 0, 0, 2)
            pr = printers(e); fl = e.u32(PLAYER); cnt = e.s8(PS_INPUT_DISABLED_COUNT)
            mxp = max(mxp, len(pr))
            free = not (fl & PS_FLAG_INPUT_DISABLED)
            run = run + 1 if (pr and free) else 0
            if info is None and (len(pr) >= 2 or run >= 5 or (free and cnt != 0)):
                info = dict(f=f, st=status(e))
        r = dict(z=z, a=a, c=c, L=L, mxp=mxp, hit=info, end=status(e))
        fo.write(json.dumps(r, default=str) + '\n')
        if info: print('HIT', r, flush=True); n += 1
print('done', wk, n)
