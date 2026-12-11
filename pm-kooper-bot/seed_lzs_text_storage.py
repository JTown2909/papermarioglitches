"""Ordering (ii): text storage FIRST, then store the exit with LZS and carry it to Bub-ulb.
The stored box is made at the street sign with ONE forced RAM write (labelled): Mario reads the sign for real
(sidewalk_sign.st, A), and on frame 6 (box fully open, WAITING) 0x802DB264 <- 1, which is exactly what a second box
finishing its close does in real text storage.  The sign script's ShowMessageAtScreenPos returns, DisablePlayerInput(false)
runs, the script ends, and the 0x20018D box stays on screen with no script waiting on it (= the runner's clip state).
Then real inputs only: walk to the south exit area (no buttons), jump onto deilis (A) to store the mac_03 exit, LZS
jumps to Bub-ulb (greedy, lzs.Lzs) and A to talk, A every 8 frames.  Logs every frame (seed_lzs_text_lib.watch).
Writes data/seed_lzs_text_storage_route.json and /dev/shm/seedruns/lzs_text_storage_ii.json.
usage: seed_lzs_text_storage.py [route|run]"""
import sys, json, os, shutil
from seed_lzs_text_lib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/lzstor')
for i in range(5): e.step(0, 0, 0, 2)
L = Lzs(e, '/dev/shm/pmbot/lzstor_t')
START = '/dev/shm/seedstates/sidewalk_sign.st'
POKE_F = 6
mode = sys.argv[1] if len(sys.argv) > 1 else 'route'


def make_storage(rec=None):
    """from START: A at the sign, forced close on frame POKE_F; then wait until Mario is free. returns inputs used"""
    e.load(START)
    inputs = []
    for f in range(40):
        if f == POKE_F: e.w32(MSG_CLOSED, 1)
        b = A if f == 0 else 0
        e.step(b, 0, 0, 2); inputs.append([b, 0, 0])
        if rec: rec(f, 'storage')
        s = status(e)
        if f > POKE_F and s['dis'] == 0: break
    return inputs


if mode == 'route':
    pre = make_storage()
    s = status(e); print('after storage', s)
    assert s['dis'] == 0 and s['pr']
    for f in range(400):                       # walk to (0, 596) with the box up, no buttons
        sx, sy, d = stick_to(e, 0, 596, 80)
        if d < 2.5: break
        m = 80 if d > 25 else max(20, int(80 * d / 25)); sx, sy, d = stick_to(e, 0, 596, m)
        e.step(0, sx, sy, 2); pre.append([0, sx, sy])
        if stored_exit(e) or lz_status(e)['changing']: raise SystemExit('walked into an exit')
    for f in range(10): e.step(0, 0, 0, 2); pre.append([0, 0, 0])
    s = watch(e); print('at the exit', {k: s[k] for k in ('x', 'z', 'act', 'pr', 'dis')})
    e.step(0, 0, 0, 2); pre.append([0, 0, 0])
    e.save(L.tmp + '/walked.st')
    r, s = L.jump(L.tmp + '/walked.st', L.tmp + '/r0.st', 0, -80, 6)
    print('store jump', r, s['x'], s['z'], stored_exit(e), 'boxes', printers(e))
    assert r == 'ready' and stored_exit(e)
    jumps = [(0, -80, 6)]
    j, cur = greedy_route(L, L.tmp + '/r0.st', (130.0, 480.0), tol=5.0)
    jumps += j
    # rebuild: storage prefix needs the RAM poke, so do the replay by hand
    def replay(seq):
        e.load(START)
        for i, (b, x, y) in enumerate(seq):
            if i == POKE_F: e.w32(MSG_CLOSED, 1)
            e.step(b, x, y, 2)
    seq = list(pre)
    for sx, sy, ah in jumps:
        replay(seq); land = None
        for f in range(120):
            e.step(A if f < ah else 0, sx, sy, 2)
            if f > 0 and player(e)['action'] not in (3, 4, 5, 8, 9): land = f; break
        for f in range(land): seq.append([A if f < ah else 0, sx, sy])
        seq.append([0, 0, 0])
    replay(seq)
    s = watch(e); print('route end', {k: s[k] for k in ('x', 'z', 'act', 'exit', 'pr')})
    assert s['exit'] and s['act'] in (10, 11)
    json.dump(dict(start='sidewalk_sign.st', poke_frame=POKE_F, n_storage=len(make_storage()), inputs=seq, jumps=jumps),
              open('data/seed_lzs_text_storage_route.json', 'w'))
    print(len(seq), 'frames')

if mode == 'run':
    R = json.load(open('data/seed_lzs_text_storage_route.json'))
    e.load(START); log = []; ev = {}
    def note(s, k):
        if k not in ev: ev[k] = s['f']
    for i, (b, x, y) in enumerate(R['inputs']):
        if i == POKE_F: e.w32(MSG_CLOSED, 1)
        e.step(b, x, y, 2)
        s = watch(e); s['f'] = i; s['b'] = b; s['closed_flag'] = e.u32(MSG_CLOSED); log.append(s)
    t0 = len(log)
    for f in range(330):
        s0 = log[-1]
        b = A if f == 0 or (f % 8 == 0 and s0['enc'] == 4 and not s0['flag']) else 0
        e.step(b, 0, 0, 2)
        s = watch(e); s['f'] = t0 + f; s['b'] = b; s['closed_flag'] = e.u32(MSG_CLOSED); log.append(s)
        if s['changing'] and f > 5 and log[-3]['changing']: break
    last = None
    for s in log:
        key = (s['act'] if s['enc'] == 4 or s['f'] >= t0 else None, s['enc'], s['cnt'], s['ex_st'], s['sign'],
               s['closed_flag'], s['seeds'], s['flag'], s['mode'], tuple(p[1] for p in s['pr']))
        if key != last:
            ex = s['ex_st']
            print('f%03d %s pos=(%.0f,%.0f,%.0f) act=%d enc=%d cnt=%d exit=%s sign=%s D_802DB264=%d seeds=%d flag=%d mode=%d boxes=%s'
                  % (s['f'], 'A' if s['b'] & A else ' ', s['x'], s['y'], s['z'], s['act'], s['enc'], s['cnt'],
                     'none' if ex is None else ('PAUSED' if ex & 2 else 'live'), s['sign'], s['closed_flag'],
                     s['seeds'], s['flag'], s['mode'], ','.join(p[1] for p in s['pr']) or '-'))
        last = key
    print('talk starts at frame', t0)
    json.dump(dict(log=log, talk_frame=t0), open('/dev/shm/seedruns/lzs_text_storage_ii.json', 'w'), default=str)
