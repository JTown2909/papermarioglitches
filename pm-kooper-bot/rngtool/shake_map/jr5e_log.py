"""Jr. Troopa's mid-fight line MSG_CH8_005E ("EVS_Transform_Flying", final_jr_troopa.c: at the start of his turn when his HP is
below 65 %), logged on the normal core like nc_log.py, from the read frame R (005E starts printing) to Mario's next menu.
Setup: states/jr_menu1.st = the B-held route's first Mario menu in the Jr. fight (made here from states/sm_kpa83.st with
nc_log.py's kpa83 pre-phase and B held, if missing). Then DIAGNOSTIC SETUP: Jr.'s HP is written to JRHP (default 38, below
65 % of 60; this state's Mario does 0 damage), so his first turn opens with 005E. Mario: Jump on the default target (no action
command); partner (Bombette): its default move on the default target; then B held through every box (the runner's play),
GUARD=N: also A on frame R + N (a guard attempt), until Mario's next menu.
GRAB=DIR:N (glide64 core): also save the first N frames from R as DIR/f%03d.png.
usage: PYTHONPATH=. jr5e_log.py OUT.json SEEDHEX [PREIDLE]     (SEED written at the menu state: the measurement start; PREIDLE
       idle frames on Mario's menu first, which moves the coin's phase)"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from fflib import *
from btl import bstate, BSTATUS
OUT, SD = sys.argv[1], int(sys.argv[2], 16)
PREIDLE = int(sys.argv[3]) if len(sys.argv) > 3 else 0
PR, WS, PSZ, CNT = 0x80159C70, 0x4B8, 0x518, 0x80156390
MENU = 'states/jr_menu1.st'
f = FF('j5'); e = f.e
wsn = lambda: max(e.u8(PR + i * PSZ + WS) for i in range(3))
if not os.path.exists(MENU):
    f.load('states/sm_kpa83.st', 0x12345678); k = 0
    while not any(e.u32(PR + i * PSZ + 8) == 0x13005A and e.u8(PR + i * PSZ + WS) == 4 for i in range(3)):
        e.step(A if k % 4 == 0 else 0, 0, 0, 2); k += 1
    while not (bstate(e) == 13 and e.s16(GAME_MODE) != GM_WORLD):
        e.step(B if bstate(e) not in (13, 14, 17) else 0, 0, 0, 2)
    for i in range(10): e.step(0, 0, 0, 2)
    e.save(MENU); e.step(0, 0, 0, 1); print('made', MENU)
f.load(MENU, SD)


def jr():
    for i in range(24):
        a = e.u32(BSTATUS + 0xE0 + 4 * i)
        if 0x80000000 < a < 0x80800000: return a
JRHP = int(os.environ.get('JRHP', '38'))
e.w8(jr() + 0x1B8, JRHP)                                   # DIAGNOSTIC SETUP: Jr.'s HP (one Jump then triggers 005E)
for i in range(PREIDLE): e.step(0, 0, 0, 2)


def coin_rp():
    for a in range(0x80200000, 0x80400000, 4):
        if e.u32(a) == 0x801086E8 and e.u32(a + 4) == 0x801086F8: return a - 4


def wait(n):
    for i in range(n): e.step(0, 0, 0, 2)
assert bstate(e) == 13, bstate(e)
for j in range(3): e.step(A, 0, 0, 2); wait(20)                       # Mario: Jump menu, Jump, default target
k = 0
while bstate(e) != 14: e.step(0, 0, 0, 2); k += 1; assert k < 2000
k = 0
while bstate(e) in (14, 17):                                            # partner: A through its menus (default move, target)
    e.step(A, 0, 0, 2); wait(20); k += 1; assert k < 10
k = 0
while not any(e.u32(PR + i * PSZ + 8) == 0x13005E and e.u8(PR + i * PSZ + WS) == 4 for i in range(3)):
    e.step(0, 0, 0, 2); k += 1; assert k < 3000, ('no 005E', bstate(e))
rp = coin_rp(); rows = []; menu = None; t = 0; GUARD = int(os.environ.get('GUARD', '-1'))
BFROM = int(os.environ.get('BFROM', '0'))      # BFROM=N: no B before R + N (a held page, for learning its layout)
BOFF = [tuple(int(v) for v in r.split('-')) for r in os.environ.get('BOFF', '').split(',') if r]   # BOFF=a-b,..: no B on frames [a, b)
GD, GN = (os.environ['GRAB'].split(':')[0], int(os.environ['GRAB'].split(':')[1])) if os.environ.get('GRAB') else (None, 0)
if GD:
    from PIL import ImageGrab
    os.makedirs(GD, exist_ok=True)
while t < 3000:
    b = B if (wsn() != 0 and bstate(e) not in (13, 14, 17) and t >= BFROM and not any(a <= t < z for a, z in BOFF)) else 0
    if t == GUARD: b |= A
    r0 = e.u32(rp) if rp else 0; c0 = e.u32(CNT); s0 = e.u32(SEED)
    e.step(b, 0, 0, 2)
    s1 = e.u32(SEED); r1 = e.u32(rp) if rp else 0
    rows.append(dict(f=t, s0=s0, s1=s1, n=dist(s0, s1, 200000), coin=int(r0 == 0x80108780 and r1 != 0x80108780),
                     ticks=(e.u32(CNT) - c0) & 0xFFFFFFFF, b=b, ws=wsn(), mid=e.u32(PR + 8), bs=bstate(e), gm=e.s16(GAME_MODE)))
    if t < GN: ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (GD, t), compress_level=1)
    if menu is None and bstate(e) == 13: menu = t
    if menu is not None and t >= menu + 30: break
    t += 1
json.dump(dict(seed='%08x' % SD, preidle=PREIDLE, jrhp=JRHP, coin_rp=hex(rp or 0), menu=menu, rows=rows), open(OUT, 'w'))
print('menu', menu, 'jr hp', e.s8(jr() + 0x1B8), 'coins', [r['f'] for r in rows if r['coin']][:12], 'msgs',
      sorted({hex(r['mid']) for r in rows}), 'odd ticks', [(r['f'], r['ticks']) for r in rows if r['ticks'] != 1][:8])
