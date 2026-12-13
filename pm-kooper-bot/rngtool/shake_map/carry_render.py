"""Render a scene (normal core + glide64) from STATE with the carry_log.py policies, grab every frame from the first shaking
frame for GRAB frames, and save gRandSeed after every frame, the A presses, the page waits (windowState 5), the closing A
presses and the first-menu frame: the truth for the end-to-end check (read -> carry -> first menu).
usage: DISPLAY=:97 M64P_DATA=/usr/share/games/mupen64plus M64P_GFX=...glide64mk2.so PYTHONPATH=. \
       carry_render.py STATE POLICY OUTDIR SEEDHEX GRAB      (PREMASH=1 as in carry_log.py)"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import bstate
from rngsim import SEED, SEED2
from PIL import ImageGrab
ST, POL, OUT, SD, GRAB = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4], 16), int(sys.argv[5])
os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/cr%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, SD); e.w32(SEED2, SD)                                  # DIAGNOSTIC: seed
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518
wsn = lambda: max(e.u8(PR + i * PSZ + WS) for i in range(3))
shaking = lambda: any(e.u32(PR + i * PSZ + 8) == MSGID and e.u8(PR + i * PSZ + WS) in (4, 5, 6) for i in range(3))
MSGID = int(os.environ['MSGID'], 16)
walk = (0, 0)
if POL.startswith('walk:'):
    w, POL = POL.split('+', 1); walk = tuple(int(v) for v in w.split(':')[1:3])
seeds, Ap, waits, bits, wsl = [], [], [], [], []
HOLDB = [tuple(int(v) for v in r.split('-')) for r in os.environ.get('HOLDB', '').split(',') if r]
base = None; n = 0
while base is None and n < 4000:          # until the shaking message is up and printing (its first drawn frame)
    b = A if (os.environ.get('PREMASH') == '1' and n % 4 == 0) else 0
    e.step(b, *walk, 2); n += 1
    if shaking(): base = 0
k = 0; menu = None; prev = wsn()
rp = None; coins = []
if os.environ.get('COINLOG') == '1':      # COINLOG=1: also the status-bar coin draws (as nc_log.py: its HUD element leaves 0x80108780)
    rp = next((a - 4 for a in range(0x80200000, 0x80400000, 4) if e.u32(a) == 0x801086E8 and e.u32(a + 4) == 0x801086F8), None)
if POL.startswith('ready:'): DL = [int(v) for v in POL.split(':')[1].split(',')]
else: C, O = [int(v) for v in POL.split(':')[1:3]]
while k < 3000:
    if POL.startswith('ready:'):
        i = len(waits) - 1; d = (DL[i] if i < len(DL) else DL[-1]) if waits else None
        b = A if (waits and k == waits[-1] + d) else 0
    else: b = A if (k >= O and (k - O) % C == 0) else 0
    if menu is not None or bstate(e) in (13, 14, 17): b = 0
    if any(a <= k <= z for a, z in HOLDB) and menu is None and bstate(e) not in (13, 14, 17): b |= B   # HOLDB: B held
    bits.append(b)
    r0 = e.u32(rp) if rp else 0
    w0 = wsn(); e.step(b, 0, 0, 2); seeds.append(e.u32(SEED))
    if rp and r0 == 0x80108780 and e.u32(rp) != 0x80108780: coins.append(k)
    if b & A: Ap.append((k, w0))
    if wsn() == 5 and w0 != 5: waits.append(k)
    wsl.append(wsn())
    if k < GRAB: ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (OUT, k), compress_level=1)
    if menu is None and bstate(e) in (13, 14) and e.s16(GAME_MODE) != GM_WORLD: menu = k
    if menu is not None and k >= menu + 5: break
    k += 1
json.dump(dict(state=ST, policy=sys.argv[2], seed0='%08x' % SD, buttons=bits, ws=wsl, seeds=['%08x' % s for s in seeds], A=Ap, closes=[a for a, w in Ap if w == 5],
               waits=waits, menu=menu, coins=coins), open(OUT + '/truth.json', 'w'), indent=0)
print('closes', [a for a, w in Ap if w == 5], 'waits', waits, 'menu', menu)
