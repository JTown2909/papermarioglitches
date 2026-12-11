"""talk to Bub-ulb with a buffered spin (Z) and C-down (Goombario tattle / Bombette) around the talk press:
Z on frame 0 (optional), C-down on frames c..c+L, A on frame a, then A every 8 frames for 320 frames while
holding the stick toward the south exit after the talk.  Flags any frame where the seed flag is false and Mario's
input flag is clear (after the talk began), Mario moved, two boxes are open, or a map change started.
usage: seed_talk_tattle.py BASE.st OUT.jsonl"""
import sys, json, os
from seedlib import *
base, out = sys.argv[1], sys.argv[2]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/tt_' + os.path.basename(out))
hits = 0
with open(out, 'w') as fo:
    for z in (0, 1):
        for a in range(0, 16):
            for c in range(0, 16):
                for L in (1, 6):
                    e.load(base)
                    x0, z0 = player(e)['x'], player(e)['z']
                    talked = False; info = None; mxp = 0
                    for f in range(330):
                        b = Z if (z and f == 0) else 0
                        if c <= f < c + L: b |= D_CBUTTON
                        if f == a or (f > a + 8 and (f - a) % 8 == 0): b |= A
                        sx, sy = stick_to(e, 0, 680, 80)[:2] if f > a + 2 else (0, 0)
                        e.step(b, sx, sy, 2)
                        s = status(e); mxp = max(mxp, len(s['pr']))
                        if s['enc'] == 4: talked = True
                        moved = abs(s['x'] - x0) > 0.5 or abs(s['z'] - z0) > 0.5
                        if info is None and talked and s['flag'] == 0 and (s['dis'] == 0 or moved or s['mode'] != GM_WORLD or len(s['pr']) >= 2):
                            info = dict(f=f, st=s)
                    r = dict(z=z, a=a, c=c, L=L, talked=talked, mxp=mxp, hit=info, end=status(e))
                    fo.write(json.dumps(r, default=str) + '\n')
                    if info: hits += 1; print('HIT', r, flush=True)
print('done', hits)
