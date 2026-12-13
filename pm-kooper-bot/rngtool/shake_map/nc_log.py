"""Normal-core logger (the debug core crawls in kpa_83 / kpa_53): per frame the LCG advances (seed before / after), whether
the status-bar coin drew (its HUD element's readPos leaves the HES_StatusCoin RandomRestart op 0x80108780), the ticks run
(counter at 0x80156390: +1 per main-loop step), buttons, message state, battle state, gOverrideFlags (ov: kpa_53's Heart Block sparkle timer only runs while it is 0). From STATE: the pre-phase PRE
(kpa83: A every 4 until the read; kpa53: walk to x 725 and hammer, A when waiting), then from the read frame R (the
message MSGID first printing) the inputs: B held from frame HOLD (relative to R; negative = from the start) to the first
menu. Writes OUT.json rows (f from R, s0, s1, n, coin, ticks, b, ws, mid, bs, gm) and menu.
GRAB=DIR:N (with the glide64 core: DISPLAY, M64P_GFX) also saves the first N frames from R as DIR/f%03d.png (as carry_render.py).
usage: PYTHONPATH=. nc_log.py STATE PRE MSGID HOLD OUT.json SEEDHEX [HITW]"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from fflib import *
from btl import bstate
ST, PRE, MSGID, HOLD, OUT, SD = sys.argv[1], sys.argv[2], int(sys.argv[3], 16), int(sys.argv[4]), sys.argv[5], int(sys.argv[6], 16)
HITW = int(sys.argv[7]) if len(sys.argv) > 7 else 40
f = FF('nc'); f.load(ST, SD); e = f.e
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518
wsn = lambda: max(e.u8(PR + i * PSZ + WS) for i in range(3))
CNT = 0x80156390


def coin_rp():
    for a in range(0x80200000, 0x80400000, 4):
        if e.u32(a) == 0x801086E8 and e.u32(a + 4) == 0x801086F8: return a - 4
    return None


rows = []; k = 0
hb = HOLD < 0
while True:                                  # pre-phase until the read
    if PRE == 'kpa53' and k < int(os.environ.get('IDLE53', '0')):      # stand still first (moves the torches' phase)
        e.step(0, 0, 0, 2); k += 1; continue
    if PRE == 'kpa53':
        px = player(e)['x']
        if os.environ.get('TEXTB') == '1':      # B held while a box is up (the runner's play), B taps to hammer otherwise
            b = 0 if px < 725 else (B if wsn() != 0 else (B if k % 30 == 0 else 0))
        else:
            b = 0 if px < 725 else (B if k % 30 == 0 else (A if (k % 4 == 2 and wsn() == 5) else 0))
        x = 80 if px < 725 else 0
    else:
        cad = int(PRE[6:]) if PRE.startswith('kpa83c') else 4      # kpa83cN: A every N frames before the read (moves the coin's phase)
        b, x = (A if k % cad == 0 else 0), 0
    if hb: b |= B
    e.step(b, x, 0, 2); k += 1
    if any(e.u32(PR + i * PSZ + 8) == MSGID and e.u8(PR + i * PSZ + WS) == 4 for i in range(3)): break
    assert k < 3000
rp = coin_rp(); menu = None; t = 0
GD, GN = (os.environ['GRAB'].split(':')[0], int(os.environ['GRAB'].split(':')[1])) if os.environ.get('GRAB') else (None, 0)
if GD:
    from PIL import ImageGrab
    os.makedirs(GD, exist_ok=True)
while t < 2000:
    bs = bstate(e)
    b = B if (t >= HOLD and menu is None and bs not in (13, 14, 17)) else 0
    if os.environ.get('TEXTB') == '1': b = B if (wsn() != 0 and menu is None and bs not in (13, 14, 17)) else 0
    if PRE == 'kpa53' and wsn() == 0 and e.u32(PR + 8) not in (0x13002C, 0x13002D) and menu is None and e.s16(GAME_MODE) == GM_WORLD and t >= HITW and (t - HITW) % 20 == 0:
        b |= B                                   # the 3rd hammer once the box is gone (a B tap if B is not already held)
    r0 = e.u32(rp) if rp else 0; c0 = e.u32(CNT); s0 = e.u32(SEED)
    e.step(b, 0, 0, 2)
    s1 = e.u32(SEED); r1 = e.u32(rp) if rp else 0
    rows.append(dict(f=t, s0=s0, s1=s1, n=dist(s0, s1, 200000), coin=int(r0 == 0x80108780 and r1 != 0x80108780),
                     ticks=(e.u32(CNT) - c0) & 0xFFFFFFFF, ov=e.u32(0x8009A630), b=b, ws=wsn(), mid=e.u32(PR + 8), bs=bstate(e), gm=e.s16(GAME_MODE)))
    if t < GN: ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/f%03d.png' % (GD, t), compress_level=1)
    if menu is None and bstate(e) in (13, 14) and e.s16(GAME_MODE) != GM_WORLD: menu = t
    if menu is not None and t >= menu + 30: break
    t += 1
json.dump(dict(state=ST, pre=PRE, msgid=hex(MSGID), hold=HOLD, seed='%08x' % SD, coin_rp=hex(rp or 0), menu=menu, rows=rows), open(OUT, 'w'))
print('read at pre frame', k, 'menu', menu, 'coins', [r['f'] for r in rows if r['coin']][:10], 'odd ticks', [(r['f'], r['ticks']) for r in rows if r['ticks'] != 1][:10])
