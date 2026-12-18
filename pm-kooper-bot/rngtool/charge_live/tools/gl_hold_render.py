"""ChargeTime v309: gl_render.py with the laugh HELD (no B: the box prints, stays open; A pressed HOLDF frames after the clean frame).
The base is the clean frame: the first frame drawing all 9 glyphs (18 shake draws). env HOLDF (default 50), the rest as gl_render.py.

Glitchless jan_15 end to end render (JP, debug core, glide64 on Xvfb): the Putrid Piranha laugh with B held from before the box,
the walk into the battle, the battle to the first menu, then (optionally) the Spook at a given target-A frame.
Every frame from 8 frames before the laugh to the end is grabbed (grab k = after step k = shows frame k-1's picture) and logged.
DIAGNOSTIC: gRandSeed written once at load (SEED arg), as plog.py.
ChargeTime v302 (charge_live/README.md v302 "End to end"). Run from the emulator work dir (fflib.py, harness.so, the JP ROM: e.g. /tmp/claude-0/pm/sm).
usage: M64P_DBG=1 DISPLAY=:93 M64P_GFX=.../mupen64plus-video-glide64mk2.so PYTHONPATH=. python3 gl_render.py OUTDIR SEEDHEX [EXTRA=60]
env: SPOOKA=frame (laugh-clean-relative target A frame; runs the Spook after the menu), MP=mash period (3), SX=stick x (80),
     PAUSE=frames of no stick after the line closes (0), STATE (a jan_15 state before the trigger with Bow as
     the partner, e.g. the research's jan15_p9.st), DOWNS (ability list moves, 2), HOLD=N (the box left open N frames: the layout's render),
     NOGRAB=1 (no pictures). The log's rows carry every frame's draws (fflib) and 'bar' (unused). Pictures: OUTDIR/g%04d.png, g = frames since the clean frame + 1."""
import sys, os, json
sys.path.insert(0, os.getcwd())
from fflib import *
from PIL import ImageGrab
OUT, SD = sys.argv[1], int(sys.argv[2], 16)
EXTRA = int(sys.argv[3]) if len(sys.argv) > 3 else 60
ST = os.environ['STATE']
SX = int(os.environ.get('SX', '80')); PAUSE = int(os.environ.get('PAUSE', '0')); MP = int(os.environ.get('MP', '3'))
SPA = int(os.environ['SPOOKA']) if os.environ.get('SPOOKA') else None
HOLDF = int(os.environ.get('HOLDF', '50')); pressed = None
os.makedirs(OUT, exist_ok=True)
SHAKE = {'8012ffd0', '8012fff0'}
PR = 0x80159C70; WS = 0x4B8; PSZ = 0x518
f = FF('gr'); f.load(ST, SD); e = f.e
wsn = lambda: max(e.u8(PR + i * PSZ + WS) for i in range(3))
def acts():
    out = []
    for i in range(24):
        a = e.u32(BSTATUS + 0xE0 + 4 * i)
        if 0x80000000 < a < 0x80800000: out.append((i, e.u8(a + 0x136), e.s8(a + 0x1B8)))
    return out
base = None; closed = None; menu = None; grab0 = None; seq = None; endf = None
for i in range(3000):
    k = None if base is None else len(f.rows) - base
    if base is None:
        b, x = 0, (0 if e.u8(PR + WS) else SX)          # v309: no B; the box prints and stays open
    else:
        b = A if (closed is None and len(f.rows) - base == HOLDF) else 0     # A on clean + HOLDF (frame index of the step about to run)
        if b: pressed = len(f.rows) - base
        x = SX if (closed is not None and len(f.rows) - closed >= PAUSE) else 0
    if e.s16(GAME_MODE) != GM_WORLD: x = 0; b = 0
    if menu is not None and SPA is not None:
        j = len(f.rows) - menu - 1                       # frames after the menu frame
        if seq is None:
            W = SPA - (menu - base) - 1 - 87             # target A = menu + 1 + W + 87 (clean-relative)
            assert W >= 0, ('SPOOKA too early', SPA, menu)
            DN = int(os.environ.get('DOWNS', '2')); mid = []
            for q in range(DN): mid += [(0, -80)] * 3 + [(0, 0)] * 8
            mid = mid[:-8] + [(0, 0)] * 10 if DN else [(0, 0)] * 24
            seq = [(0, 0)] * W + [(0x20, 0)] + [(0, 0)] * 30 + [(A, 0)] + [(0, 0)] * (15 + 24 - len(mid) if DN < 2 else 15) + mid + [(A, 0)] + [(0, 0)] * 15
            seq += [(A, 0)]
        if j < len(seq): b, y = seq[j]; x = 0
        else: b, y = 0, 0; x = -80 if ((j - len(seq)) % MP == 0) else 0
    else: y = 0
    r = f.step(b, x, y if menu is not None and SPA is not None else 0)
    r['ws'] = wsn(); r['bar'] = [e.s16(0x8029FBE0 + o) for o in (0x42, 0x44, 0x46, 0x48)]; p = player(e); r['px'] = round(p['x'], 1); r['py'] = round(p['y'], 1); r['pz'] = round(p['z'], 1); r['bs'] = bstate(e)
    if base is None and sum(1 for c in r['c'] if c[0] in SHAKE) >= 18: base = len(f.rows) - 1; grab0 = base - 8
    if base is not None and closed is None and len(f.rows) - 1 > base and r['ws'] == 0 and not any(c[0] in SHAKE for c in r['c']): closed = len(f.rows) - 1
    if menu is None and bstate(e) in (13, 14) and e.s16(GAME_MODE) != GM_WORLD:
        menu = len(f.rows) - 1
    if base is not None and not os.environ.get('NOGRAB'):
        ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/g%04d.png' % (OUT, len(f.rows) - 1 - base), compress_level=1)
    if menu is not None and SPA is None and len(f.rows) - 1 >= menu + EXTRA: break
    if os.environ.get('HOLD') and base is not None and len(f.rows) - 1 - base >= int(os.environ['HOLD']): break
    if menu is not None and SPA is not None and seq is not None and len(f.rows) - 1 - menu > len(seq) + 200:
        r['acts'] = acts()
        if len(f.rows) - 1 - menu > len(seq) + 260 or bstate(e) in (13, 14) or e.s16(GAME_MODE) == GM_WORLD: endf = len(f.rows) - 1; break
fa = acts()
rows = [dict(f=r['f'] - base, b=r['b'], x=r['x'], s0=r['s0'], s1=r['s1'], n=r['n'], d=r['c'], bs=r['bs'], gm=r['gm'], ws=r['ws'], bar=r['bar'], px=r['px'], py=r['py'], pz=r['pz']) for r in f.rows]
json.dump(dict(state=ST, seed=SD, base=base, holdF=HOLDF, pressed=pressed, closed=None if closed is None else closed - base, menu=None if menu is None else menu - base, spookA=SPA, acts=fa, gm_end=e.s16(GAME_MODE), rows=rows), open(OUT + '/log.json', 'w'))
print('base', base, 'closed', closed, 'menu', menu, 'acts', fa, 'gm', e.s16(GAME_MODE))
