"""High Caps v35 (high_caps/README.md v35; run from the emulator work dir, e.g. /tmp/claude-0/pm/ff). Blooper: which RandInt(100) of the L+4/L+5 burst is Mario's entry roll. Replays msg_trace's inputs (seed SD, HOLD, CAD, PRE) to the
start of row L+4, saves, then per test seed: DIAGNOSTIC write gRandSeed there, run to the menu logging every draw with its value and
Mario's battle actor x / home x per frame. usage: M64P_DBG=1 PYTHONPATH=. blprobe.py OUT.json SEEDHEX HOLD CAD PRE N"""
import sys, os, json, random
sys.path.insert(0, os.getcwd())
from fflib import *
def rint(s, mx):
    mx = abs(mx); m = 1000 if mx == 1 else 1009 if mx == 100 else mx; d = 0xFFFFFFFF // (m + 1) or 1
    while True:
        s = (s * 0x5D588B65 + 1) & 0xFFFFFFFF; v = s // d
        if v <= m: return s, (1 if v >= 501 else 0) if mx == 1 else v // 10 if mx == 100 else v
out, sd, H, CAD, PRE, N = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
f = FF('blp'); e = f.e
def policy_run(stop_row):
    f.load(os.environ.get('ST', 'states/ff_tik01.st'), sd); f.idle(PRE)
    for k in range(600):
        r = f.step(0, -80, 0)
        if any(c[1] == 10000 for c in r['c']): break
    f.idle(H - 1); a = len(f.rows); f.step(A); k = 0
    while k < 4000 and not (bstate(e) == 13 and k > 30):
        if stop_row is not None and len(f.rows) == stop_row: return a, k
        f.step(A if (k % CAD == CAD - 1 and bstate(e) not in (13, 14, 17)) else 0); k += 1
    return a, k
a, _ = policy_run(None); R = f.rows
L = next(i for i in range(a + 95, len(R)) if R[i]['bs'] == 1) - 1
print('A', a, 'L', L, 'L+4 draws', R[L + 4]['c'])
a, k0 = policy_run(L + 4); st = '/dev/shm/pmbot/blp_%d.st' % os.getpid(); e.save(st)
def pa():
    p = e.u32(BSTATUS + 0xD8)
    return (round(e.f32(p + 0x144), 2), round(e.f32(p + 0x138), 2), round(e.f32(p + 0x148), 2)) if 0x80000000 < p < 0x80800000 else None
res = []; rnd = random.Random(7)
for j in range(N):
    s = rnd.getrandbits(32); e.load(st); e.step(0, 0, 0, 0) if False else None
    e.w32(SEED, s); e.w32(SEED2, s)
    if os.environ.get('M64P_DBG') == '1': e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
    f.rows = []; k = k0; rows = []; menu = None
    for i in range(400):
        b = A if (k % CAD == CAD - 1 and bstate(e) not in (13, 14, 17)) else 0
        s0 = e.u32(SEED); r = f.step(b); k += 1; vals = []; x = s0
        for site_, mx in r['c']: x, v = rint(x, mx); vals.append([site_, mx, v])
        rows.append([i, vals, pa(), bstate(e)])
        if menu is None and bstate(e) == 13 and i > 30: menu = i
        if menu is not None and i >= menu + 3: break
    res.append(dict(seed='%08x' % s, menu=menu, rows=rows))
    burst = [v for v in rows[0][1] if v[0] == 'evt_RandInt']
    print('%08x' % s, 'menu', menu, 'burst', [v[2] for v in burst], 'mario@menu', rows[menu][2] if menu is not None else None, flush=True)
json.dump(dict(seed='%08x' % sd, hold=H, cad=CAD, pre=PRE, L=L, a=a, res=res), open(out, 'w'))
