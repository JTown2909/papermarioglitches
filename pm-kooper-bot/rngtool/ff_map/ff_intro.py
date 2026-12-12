"""Blooper's intro message (tik_01): its shaking text draws rand_int(10000) twice per shaking character per frame (msg_draw.c,
char jitter) for as long as the box stays up. Walk left from states/ff_tik01.st into the trigger, hold the message HOLD frames
after its first draw, press A, then step to Mario's first battle menu (A every 15 frames outside menus, as btl.to_first_menu).
Logs draws by site in three phases: walk (to the first message draw), message (to the A), battle start (A to the menu).
usage: M64P_DBG=1 ff_intro.py OUT.json HOLD[,..] [SEEDHEX,..]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
out, HOLDS = sys.argv[1], [int(x) for x in sys.argv[2].split(',')]
SEEDS = [int(x, 16) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [0x12345678, 0x9ABCDEF0]
f = FF('ffi'); res = []


def sites(rows):
    d = {}
    for r in rows:
        for c in r['c']: k = '%s(%d)' % c; d[k] = d.get(k, 0) + 1
    return d


for sd in SEEDS:
    for H in HOLDS:
        f.load('states/ff_tik01.st', sd); m0 = None
        for k in range(600):
            r = f.step(0, -80, 0)
            if any(c[1] == 10000 for c in r['c']): m0 = len(f.rows) - 1; break
        f.idle(H - 1); a = len(f.rows); f.step(A)
        k = 0
        while k < 4000 and not (bstate(f.e) == 13 and k > 30):
            f.step(A if (k % 15 == 0 and bstate(f.e) not in (13, 14, 17)) else 0); k += 1
        menu = len(f.rows)
        ph = dict(walk=f.rows[:m0], message=f.rows[m0:a], battle_start=f.rows[a:menu])
        d = dict(seed='%08x' % sd, hold=H, walk_frames=m0, menu_frames_after_A=menu - a,
                 **{p + '_adv': sum(r['n'] for r in rr) for p, rr in ph.items()}, **{p + '_sites': sites(rr) for p, rr in ph.items()},
                 msg_per_frame=[sum(1 for c in r['c'] if c[1] == 10000) for r in f.rows[m0:m0 + 12]])
        res.append(d)
        print('%08x hold %d walk %d f/%d adv | message %d adv (%.2f/frame) | A->menu %d f, %d adv' % (
            sd, H, m0, d['walk_adv'], d['message_adv'], d['message_adv'] / max(1, H), menu - a, d['battle_start_adv']),
            d['msg_per_frame'], d['battle_start_sites'], flush=True)
json.dump(res, open(out, 'w'), indent=1)
