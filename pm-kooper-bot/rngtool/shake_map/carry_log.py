"""Log every frame's rand_int calls (site, max) from a scene state to the battle's first Mario menu (+EXTRA frames), with
the A presses given by a policy, to build the draw model from a shaking line to the Charge Timer's start (first menu).
POLICY: 'cad:C:O'  = A every C frames from frame O;  'ready:d1,d2,..' = A d_i frames after the i-th page starts waiting
        (windowState 5; the last d repeats);  'list:f1,f2,...' = A on exactly those frames;
        PREMASH=1: A every 4 frames before the read (to get there fast);
        'walk:X:Y' prefix 'walk:X:Y+' + another policy = hold the stick (X, Y) until the first shake draw, then the policy
        (frames counted from the first shake frame).
SEED: optional gRandSeed write at the start (DIAGNOSTIC).
Writes OUT.json: rows (f, b, s0 = seed before the frame, s1, n advances, d = [(site, max)], bs = battle state, gm),
shake = frames with shake draws, menu = first frame with bstate in (13, 14).
usage: M64P_DBG=1 PYTHONPATH=. carry_log.py STATE POLICY OUT.json [SEEDHEX] [EXTRA=30]"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from fflib import *
ST, POL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SD = int(sys.argv[4], 16) if len(sys.argv) > 4 and sys.argv[4] != '-' else None
EXTRA = int(sys.argv[5]) if len(sys.argv) > 5 else 30
SHAKE = {'8012ffd0', '8012fff0'}
f = FF('cl'); f.load(ST, SD); e = f.e
walk = None
PRE = os.environ.get('PREMASH') == '1'
BAT = set(int(v) for v in os.environ.get('BAT', '').split(',') if v)
HITW = int(os.environ.get('HITW', '0'))
HOLDB = [tuple(int(v) for v in r.split('-')) for r in os.environ.get('HOLDB', '').split(',') if r]                 # mash A every 4 frames before the read (earlier lines)
if POL.startswith('walk:'):
    w, POL = POL.split('+', 1); walk = tuple(int(v) for v in w.split(':')[1:3])
PR = 0x80159C70; WS = 0x4B8; PSZ = 0x518          # JP gMessagePrinters (3 x 0x518), windowState at +0x4B8 (5 = waiting for A)
wsn = lambda: max(e.u8(PR + i * PSZ + WS) for i in range(3))
waits = []                                            # frames (from base) where a page starts waiting
if POL.startswith('ready:'):
    DL = [int(v) for v in POL.split(':')[1].split(',')]
    def press(k):
        if not waits: return False
        i = len(waits) - 1; d = DL[i] if i < len(DL) else DL[-1]
        return k == waits[-1] + d or (k > waits[-1] + d and (k - waits[-1] - d) % 10 == 0 and wsn() == 5)   # retry if ignored
elif POL.startswith('cad:'):
    C, O = [int(v) for v in POL.split(':')[1:3]]; press = lambda k: k >= O and (k - O) % C == 0
else:
    L = set(int(v) for v in POL.split(':')[1].split(',') if v); press = lambda k: k in L
k0 = None
if walk:
    for i in range(1500):
        if os.environ.get('PRE53') == '1':          # kpa_53: walk east to x >= 725, hammer the fake Peach, A closes 002A
            px = player(e)['x']
            r = f.step(0, 80, 0) if px < 725 else f.step(B if i % 30 == 0 else (A if (i % 4 == 2 and wsn() == 5) else 0))
        else:
            r = f.step(A if (PRE and i % 4 == 0) else 0, *walk)
        if any(c[0] in SHAKE for c in r['c']): k0 = len(f.rows) - 1; break
    base = k0
else:
    base = 0
menu = None
for i in range(6000):
    k = len(f.rows) - base
    bs = bstate(e)
    w0 = wsn()
    b = A if (menu is None and press(k) and bs not in (13, 14, 17)) else 0
    if k in BAT: b = B                                  # BAT: B (hammer) presses, frames from the read
    if any(a <= k <= z for a, z in HOLDB) and menu is None and bs not in (13, 14, 17): b |= B   # HOLDB: B held over tick ranges
    if os.environ.get('HIT53') == '1' and wsn() == 0 and e.u32(PR + 8) != 0x13002C and k >= HITW and k % 20 == HITW % 20: b = B   # hammer again once the box is gone
    if os.environ.get('PROG') and i % 50 == 0: print('prog', i, k, len(waits), hex(e.u32(PR + 8)), wsn(), bstate(e), flush=True)
    f.step(b); f.rows[-1]['ws'] = wsn(); f.rows[-1]['mid'] = e.u32(PR + 8)
    if f.rows[-1]['ws'] == 5 and w0 != 5: waits.append(len(f.rows) - 1 - base)
    if menu is None and bstate(e) in (13, 14) and e.s16(GAME_MODE) != GM_WORLD: menu = len(f.rows) - 1
    if menu is not None and len(f.rows) - 1 >= menu + EXTRA: break
rows = [dict(f=r['f'] - base, b=r['b'], s0=r['s0'], s1=r['s1'], n=r['n'], d=r['c'], bs=r['bs'], gm=r['gm'], ws=r.get('ws'), mid=r.get('mid')) for r in f.rows]
sh = [r['f'] for r in rows if any(c[0] in SHAKE for c in r['d'])]
json.dump(dict(state=ST, policy=sys.argv[2], seed=SD, base=base, waits=waits, menu=None if menu is None else menu - base, shake=sh, rows=rows), open(OUT, 'w'))
print('base', base, 'shake frames', (sh[0], sh[-1], len(sh)) if sh else None, 'menu', None if menu is None else menu - base,
      'A presses', [r['f'] for r in rows if r['b']][:40])
