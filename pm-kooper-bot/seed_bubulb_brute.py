"""Bub-ulb conversation brute force (mac_02).  A stored message box can only do two things to the conversation:
take the same A presses as the live box, and write true to the shared closed flag D_802DB264 when it finishes
closing.  So every possible text-storage effect is covered by forcing D_802DB264 = 1 on chosen frames.
Each run: talk to Bub-ulb (A on frame 0), force the flag on frame t1 (and t2), press A/B every `mash` frames,
hold the stick toward the south exit (deilis, mac_03) or not, for 320 frames.
Reports any frame where Mario's input is enabled, Mario moves, the exit script runs or a map change starts while
GF_MAC02_Gift_MagicalSeed1 is still false, and the RAM state at the first such frame.
Extra buttons (runner's partners Goombario/Bombette): X in {none, Z, C-down, Z then C-down held}, pressed between
the A presses.  usage: seed_bubulb_brute.py WORKER NWORKERS OUT.jsonl [BASE.st]"""
import sys, json, itertools
from seedlib import *

wk, nw, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/brute%d' % wk)
BASE = sys.argv[4] if len(sys.argv) > 4 else '/dev/shm/seedstates/bubulb_front.st'
EXIT_STICK = stick = None

def run(t_inj, mash, btn, toward_exit, extra='none'):
    e.load(BASE)
    x0, z0 = player(e)['x'], player(e)['z']
    first = None; events = []
    for f in range(320):
        b = A if f == 0 else (btn if mash and f % mash == 0 else 0)
        if f > 0 and b == 0 and mash:
            ph = f % mash == mash // 2
            if extra == 'Z' and ph: b = Z
            elif extra == 'Cd' and ph: b = D_CBUTTON
            elif extra == 'ZCd': b = Z if ph else D_CBUTTON
        sx, sy = (stick_to(e, 0, 680, 80)[:2] if toward_exit and f > 0 else (0, 0))
        if f in t_inj:
            e.w32(MSG_CLOSED, 1)
        e.step(b, sx, sy, 2)
        s = status(e)
        moved = abs(s['x'] - x0) > 0.5 or abs(s['z'] - z0) > 0.5
        bad = s['flag'] == 0 and f > 0 and (s['dis'] == 0 or moved or s['mode'] != GM_WORLD or s['map'][1] != MAP_MAC_02)
        if bad and first is None:
            first = dict(f=f, **{k: v for k, v in s.items()})
        if s['flag'] == 1 and 'flag_at' not in [x[0] for x in events]:
            events.append(('flag_at', f, s['seeds'], s['dis'], s['enc']))
        if s['dis'] == 0 and 'free_at' not in [x[0] for x in events]:
            events.append(('free_at', f, s['flag'], s['seeds'], s['enc'], tuple(p[1] for p in s['pr'])))
        if s['mode'] != GM_WORLD and 'mapchange_at' not in [x[0] for x in events]:
            events.append(('mapchange_at', f, s['flag'], s['seeds']))
    s = status(e)
    return dict(t=list(t_inj), mash=mash, btn=btn, exit=toward_exit, extra=extra, bad=first, events=events,
                end=dict(flag=s['flag'], seeds=s['seeds'], map=s['map']))

jobs = [((), m, A, True, x) for m in (4, 6, 8, 12, 16) for x in ('none', 'Z', 'Cd', 'ZCd')]
for t in range(1, 260, 2):
    for mash in (4, 8, 16):
        for x in ('none', 'Z', 'Cd', 'ZCd'):
            jobs.append(((t,), mash, A, True, x))
for t1 in range(1, 240, 8):
    for t2 in range(t1 + 4, 260, 8):
        for x in ('none', 'ZCd'):
            jobs.append(((t1, t2), 8, A, True, x))
with open(out, 'w') as fo:
    for i, j in enumerate(jobs):
        if i % nw != wk: continue
        r = run(*j)
        fo.write(json.dumps(r) + '\n'); fo.flush()
        if r['bad']: print('BAD', r, flush=True)
print('done', wk)
