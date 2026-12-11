"""Ordering (i), real inputs: store an exit with LZS FIRST, carry it to the mac_02 street sign, then read the sign.
route: from mac02_e3.st jump onto deilis (south exit -> mac_03, A 6 frames) so the trigger fires midair, then greedy LZS
       jumps (lzs.Lzs: A on the frame after each landing, neutral stick on the landing frame) through waypoints to the
       sign spot on the sidewalk (-73, 20, -184).  Writes data/seed_lzs_sign_route.json, /dev/shm/seedstates/lzs_sign_ready.st.
test:  from every landing near the sign, A (+ sticks) on the next frames.  A right after a neutral landing jumps again
       (touchingWallTrigger 0), so the sign is not read and the exit stays stored.
test2: last jump with the stick held into the landing (Mario WALKs into the sign), then A: the sign is read, but the
       stored exit fires in update_scripts on the A frame (WALK) and the sign box opens one frame later, in the fade.
       Writes /dev/shm/seedruns/lzs_sign_i_test2.json and data/seed_lzs_sign_test.json (the video case).
usage: seed_lzs_text_sign.py route|test|test2"""
import sys, json, math, shutil, os
from seed_lzs_text_lib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/lzsign')
for i in range(5): e.step(0, 0, 0, 2)
L = Lzs(e, '/dev/shm/pmbot/lzsign_t')
SIGN_SPOT = (-73.0, -184.0)
mode = sys.argv[1] if len(sys.argv) > 1 else 'route'
os.makedirs('/dev/shm/seedruns', exist_ok=True)

ROUTES = {
    # street sign (collider 12, MSG 0x20018D, the sign in the runner's clip): store deilis (south exit -> mac_03)
    # from entry 3 like seed_lzs_route.py, then LZS north along x = -50 and up onto the sidewalk
    'street': dict(start='/dev/shm/seedstates/mac02_e3.st', prefix=[], first=(0, -80, 6),
                   wps=[((-50.0, 420.0), 12), ((0.0, 340.0), 12), ((0.0, 240.0), 12), ((-50.0, 150.0), 12), ((-50.0, -100.0), 12), ((-50.0, -385.0), 10), ((-66.0, -338.0), 8), ((-73.0, -250.0), 8),
                        (SIGN_SPOT, 4)]),
}

if mode == 'route':
    R0 = ROUTES[sys.argv[2] if len(sys.argv) > 2 else 'street']
    START = R0['start']; prefix = R0['prefix']
    assert not prefix
    r, s = L.jump(START, L.tmp + '/r0.st', *R0['first'])
    assert r == 'ready' and stored_exit(e), (r, s)
    print('stored', stored_exit(e), s['x'], s['z'])
    jumps, cur = [tuple(R0['first'])], L.tmp + '/r0.st'
    for wp, tol in R0['wps']:
        j, cur = greedy_route(L, cur, wp, tol=tol)
        jumps += j
    inputs = norm_route(L, START, prefix, jumps)
    e.load(START)
    for b, x, y in inputs: e.step(b, x, y, 2)
    s = watch(e); print('replay end', {k: s[k] for k in ('x', 'y', 'z', 'act', 'exit')})
    assert s['exit'] and s['act'] in (10, 11)
    e.save('/dev/shm/seedstates/lzs_sign_ready.st')
    json.dump(dict(start=os.path.basename(START), inputs=inputs, jumps=jumps), open('data/seed_lzs_sign_route.json', 'w'))
    print(len(inputs), 'frames', len(jumps), 'jumps')

if mode == 'test':
    R = json.load(open('data/seed_lzs_sign_route.json')); START = '/dev/shm/seedstates/' + R['start']
    # landing states to test: the route's final landing, plus every last-jump candidate landing near the sign
    inp = R['inputs']
    # find the start of the last jump: the last A run
    k = len(inp) - 1
    while inp[k][0] != A: k -= 1
    while inp[k - 1][0] == A: k -= 1
    e.load(START)
    for b, x, y in inp[:k]: e.step(b, x, y, 2)
    e.save(L.tmp + '/before_last.st')
    cands = [('route', '/dev/shm/seedstates/lzs_sign_ready.st', None)]
    i = 0
    for ang in range(150, 391, 15):
        for mag in (15, 25, 40, 60, 80):
            sx, sy = int(round(mag * math.sin(math.radians(ang)))), int(round(-mag * math.cos(math.radians(ang))))
            for ah in (3, 6, 12):
                r, s = L.jump(L.tmp + '/before_last.st', L.tmp + '/c%d.st' % i, sx, sy, ah)
                if r == 'ready' and stored_exit(e) and math.hypot(s['x'] - SIGN_SPOT[0], s['z'] - SIGN_SPOT[1]) < 20:
                    cands.append(('j%d,%d,%d' % (sx, sy, ah), L.tmp + '/c%d.st' % i, (sx, sy, ah))); i += 1
    print(len(cands), 'landing states near the sign')
    res = []; summary = {}
    for name, st, jp in cands:
        for dl in range(0, 3):                       # A on landing+1+dl (dl>0: neutral frames before = exit fires)
            for stick in ((0, 0), (-80, 0), (-60, -20), (-60, 20)):
                e.load(st); s0 = watch(e)
                log = []
                for f in range(30):
                    b = A if f == dl else 0
                    e.step(b, *(stick if f <= dl else (0, 0)), 2)
                    s = watch(e)
                    log.append(dict(f=f, act=s['act'], ex_st=s['ex_st'], sign=s['sign'], pr=s['pr'], mode=s['mode'],
                                    changing=s['changing'], cnt=s['cnt'], inspect=s['inspect']))
                    if s['mode'] != 4: break
                sign_f = next((l['f'] for l in log if l['sign'] is not None or any('0x20018d' in p[1] for p in l['pr'])), None)
                fire_f = next((l['f'] for l in log if l['changing'] or l['mode'] != 4), None)
                out = 'sign+exit stored' if sign_f is not None and fire_f is None else \
                      'sign, exit fired' if sign_f is not None else ('exit fired' if fire_f is not None else 'no sign')
                summary[out] = summary.get(out, 0) + 1
                r = dict(cand=name, jp=jp, dl=dl, stick=stick, sign_f=sign_f, fire_f=fire_f, out=out,
                         pos=(round(s0['x'], 1), round(s0['z'], 1)), log=log if sign_f is not None else None)
                res.append(r)
                if sign_f is not None: print(name, dl, stick, 'sign f', sign_f, 'exit fire f', fire_f, flush=True)
    print('summary', summary)
    opened = [r for r in res if r['sign_f'] is not None]
    if opened:
        best = sorted(opened, key=lambda r: (r['fire_f'] is not None, r['dl'], r['cand'] != 'route'))[0]
        full = inp if best['jp'] is None else norm_route(L, START, inp[:k], [tuple(best['jp'])])
        tail = [[A if f == best['dl'] else 0, *(best['stick'] if f <= best['dl'] else (0, 0))] for f in range(best['dl'] + 1)]
        json.dump(dict(start=R['start'], inputs=full + tail, a_frame=len(full) + best['dl'], best={k2: best[k2] for k2 in
                  ('cand', 'dl', 'stick', 'sign_f', 'fire_f', 'out')}), open('data/seed_lzs_sign_test.json', 'w'))
        print('video case', {k2: best[k2] for k2 in ('cand', 'dl', 'stick', 'sign_f', 'fire_f', 'out')})
    json.dump(res, open('/dev/shm/seedruns/lzs_sign_i.json', 'w'), default=str)

if mode == 'test2':
    # A on the frame after landing jumps again (touchingWallTrigger is 0 because the landing frame had a neutral stick,
    # so curWall was not the sign) - the exit stays stored but the sign is not read.  To read the sign the jump must
    # be suppressed: curWall == sign before the A frame.  So: last jump with the stick held INTO the landing frame
    # (toward the sign), then A (+stick) on landing+1 / landing+2.  Log sign start and exit fire frames.
    R = json.load(open('data/seed_lzs_sign_route.json')); START = '/dev/shm/seedstates/' + R['start']
    inp = R['inputs']; k = len(inp) - 1
    while inp[k][0] != A: k -= 1
    while inp[k - 1][0] == A: k -= 1
    res = []; summary = {}; best = None
    for ang in range(180, 361, 15):
        for mag in (20, 40, 60, 80):
            sx, sy = int(round(mag * math.sin(math.radians(ang)))), int(round(-mag * math.cos(math.radians(ang))))
            for ah in (3, 6, 12):
                for hold_after in (0, 1, 2):      # extra frames of stick after landing before the A frame
                    for a_stick in ((0, 0), (sx, sy), (-80, 0)):
                        e.load(START)
                        for b, x, y in inp[:k]: e.step(b, x, y, 2)
                        seq = list(inp[:k]); landed = None; log = []
                        for f in range(80):
                            b = A if f < ah else 0
                            e.step(b, sx, sy, 2); seq.append([b, sx, sy]); s = watch(e)
                            if s['changing'] or s['mode'] != 4: break
                            if f > 0 and s['act'] not in (3, 4, 5, 8, 9): landed = f; break
                        if landed is None: continue
                        for h in range(hold_after):
                            e.step(0, sx, sy, 2); seq.append([0, sx, sy])
                        e.step(A, *a_stick, 2); seq.append([A, *a_stick]); a_frame = len(seq) - 1
                        sign_f = fire_f = None
                        for f in range(25):
                            s = watch(e)
                            if sign_f is None and (s['sign'] is not None or any(p[1] == '0x20018d' for p in s['pr'])): sign_f = f
                            if fire_f is None and (s['changing'] or s['mode'] != 4): fire_f = f
                            if f < 24: e.step(0, 0, 0, 2)
                        out = ('sign+exit stored' if fire_f is None else 'sign, exit fired same/next frame') if sign_f is not None \
                              else ('exit fired' if fire_f is not None else 'no sign, exit kept')
                        summary[out] = summary.get(out, 0) + 1
                        r = dict(jump=(sx, sy, ah), hold=hold_after, a_stick=a_stick, sign_f=sign_f, fire_f=fire_f, out=out)
                        res.append(r)
                        if sign_f is not None:
                            print(r, flush=True)
                            if best is None or (fire_f is None) or (best['fire_f'] is not None and fire_f - sign_f > best['fire_f'] - best['sign_f']):
                                best = dict(r, inputs=seq, a_frame=a_frame)
    print('summary', summary)
    json.dump(res, open('/dev/shm/seedruns/lzs_sign_i_test2.json', 'w'), default=str)
    if best:
        json.dump(dict(start=R['start'], inputs=best['inputs'], a_frame=best['a_frame'],
                       best={k2: best[k2] for k2 in ('jump', 'hold', 'a_stick', 'sign_f', 'fire_f', 'out')}),
                  open('data/seed_lzs_sign_test.json', 'w'))
        print('video case', {k2: best[k2] for k2 in ('jump', 'hold', 'a_stick', 'sign_f', 'fire_f', 'out')})
