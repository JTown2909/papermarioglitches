"""DIAGNOSTIC: from a menu state, the seed written at frame 0, a macro whose first token waits D frames (the lever: the menu's last
confirm moves with D); every rand_int call logged (frame, max, value, caller) until the Close Call roll (caller 0x80277518) + 2 frames,
or a battle state in STOP. Mario's HP is not touched (a hit at 1 HP ends the battle).
usage: lever_log.py STATE OUT.jsonl SEEDS(csv hex) DLIST(a:b) 'MACRO with {D}'   env GUARD=frames (A that many frames before the roll)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common_end import *
ST, OUT = sys.argv[1], sys.argv[2]; seeds = [int(x, 16) for x in sys.argv[3].split(',')]
a, b = map(int, sys.argv[4].split(':')); MAC = sys.argv[5]
BTN = {'A': A, 'B': B, 'Z': Z, 'SD': (0, 0, -80), 'SU': (0, 0, 80), 'SL': (0, -80, 0), 'SR': (0, 80, 0)}
CC_RA = 0x80277518
e = new_emu('lev')
fo = open(OUT, 'a')
for sd in seeds:
    for D in range(a, b):
        e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, sd); e.w32(SEED2, sd); e.dbg_log(1); e.dbg_events()
        f = 0; s = sd; draws = []; marks = {}; cc = None
        def step(btn=0, x=0, y=0):
            global f, s
            e.step(btn, x, y, 2)
            for c in e.dbg_events():
                mx = sval(c['a0']); s, v = rand_int(s, mx)
                if c['ra'] != STEP_RA: draws.append((f, mx, v, '%x' % c['ra']))
            f += 1
        for tok in MAC.replace('{D}', str(D)).split():
            k, _, arg = tok.partition('/')
            if k == 'W': [step() for i in range(int(arg))]
            elif k == 'H': [step(A) for i in range(int(arg))]
            elif k == 'HL': [step(0, -80, 0) for i in range(int(arg))]
            elif k == 'KL': marks['K'] = f; [step(0, -80, 0) for i in range(int(arg))]
            elif k == 'K': marks['K'] = f; step(A); [step() for i in range(int(arg or 10))]
            elif k in BTN:
                bt = BTN[k]; step(*bt) if isinstance(bt, tuple) else step(bt); [step() for i in range(int(arg) if arg else 10)]
        n = 0
        while n < 1500:
            step(); n += 1
            if any(d[3] == '%x' % CC_RA for d in draws): cc = [d for d in draws if d[3] == '%x' % CC_RA][0]; step(); step(); break
            if (bstate(e) in (13, 14) and n > 30) or bstate(e) in (26, 27, 32): break
        r = dict(seed='%08x' % sd, D=D, K=marks.get('K'), cc=cc, end_bs=bstate(e), mhp=e.s8(PLAYER_DATA + 2), draws=[d for d in draws])
        fo.write(json.dumps(r) + '\n'); fo.flush()
        ai = [d for d in draws if d[1] in (80, 60, 30, 110) or (d[1] == 100 and d[3] not in ('802a1168', '80146d54') and d[3] != '%x' % CC_RA)]
        print('seed %08x D %d K %s ai %s cc %s bs %d' % (sd, D, marks.get('K'), [(x[0] - (marks.get('K') or 0), x[1], x[2]) for x in ai], cc and (cc[0] - (marks.get('K') or 0), cc[2]), bstate(e)), flush=True)
