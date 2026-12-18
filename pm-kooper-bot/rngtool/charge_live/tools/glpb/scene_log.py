"""DIAGNOSTIC: a story scene with B held from before its shaking line (the line's box prints at once, closes by itself), on to the battle's
first menu. Logs per frame: the printer's open messages, the shake draws (0x8012FFD0/FFF0) and every other draw; the clean frame (the
first with every glyph drawn); the battle's first menu; the first coin draw after it; the stream distance from the clean frame's start
seed to the seed 2 frames before that coin draw (the relock's g0). Video (GRAB=1, glide64): grabs g%04d.png (frame - clean) -10..+8.
usage (cwd /tmp/claude-0/pm/sm, M64P_DBG=1): scene_log.py STATE MSGHEX NG OUTDIR [SEEDHEX]  env STICK=x,y (walk), F0 (stick from), TP, TPF,
SCRIPT as rec.py, AMASH (A every 6 frames while another message is open), MAXF"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import bstate, BSTATUS
sys.path.insert(0, os.environ.get('PMBOT', '/tmp/claude-0/pm/bot1')); from rngsim import rand_int, adv     # bot1's rngsim (the emulator work dir: PMBOT)
ST, MSG, NG, OUT = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), sys.argv[4]
SD = int(sys.argv[5], 16) if len(sys.argv) > 5 else None
os.makedirs(OUT, exist_ok=True)
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518
SHAKE = (0x8012ffd0, 0x8012fff0)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/sl%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.bp_add(0x800299BC)
e.load(ST); e.step(0, 0, 0, 2)
if SD is not None: e.w32(0x800743F0, SD); e.w32(0x8007413C, SD)
e.dbg_log(1); e.dbg_events()
sx, sy = [int(v) for v in os.environ.get('STICK', '0,0').split(',')]; F0 = int(os.environ.get('F0', '0'))
SCRIPT = json.loads(os.environ.get('SCRIPT', '[]')); MAXF = int(os.environ.get('MAXF', '4000'))
rows = []; clean = None; menu = None; coin = None; grab = os.environ.get('GRAB') == '1'
if grab: from PIL import ImageGrab
s = e.u32(0x800743F0)
for k in range(MAXF):
    msgs = [(e.u32(PR + i * PSZ + 8), e.u8(PR + i * PSZ + WS)) for i in range(3) if e.u8(PR + i * PSZ + WS)]
    tgt = any(m == MSG for m, w in msgs)
    b = B; x, y = (sx, sy) if k >= F0 else (0, 0)
    HOLD = int(os.environ.get('HOLD', '0'))
    if HOLD and (tgt or (clean is not None and k <= clean + HOLD + 12)):     # v310: the line held open (no B), A on clean + HOLD; the message's pages before the shaking one: A every 6 frames
        if clean is not None: b = A if k == clean + HOLD else 0
        else:
            # the pages before PAGE (1-based): A once the page is printed (its shake count steady 3 frames); PAGE itself is held
            st5 = sum(1 for i in range(1, len(rows)) if rows[i]['tgt'] and any(m.endswith(':6') for m in rows[i]['m']) and not any(m.endswith(':6') for m in rows[i - 1]['m']))
            steady = len(rows) >= 3 and rows[-1]['nsh'] == rows[-2]['nsh'] == rows[-3]['nsh'] and rows[-1]['tgt']
            b = A if (st5 + 1 < int(os.environ.get('PAGE', '1')) and steady and k % 4 == 0) or (rows and rows[-1]['nsh'] == 0 and k % 6 == 0 and int(os.environ.get('PAGE', '1')) > 1 and st5 + 1 < int(os.environ.get('PAGE', '1'))) else 0
    if os.environ.get('AMASH') and k % 6 == 0 and msgs and not tgt: b |= A
    if e.s16(GAME_MODE) != GM_WORLD: x = y = 0
    for a, z, bb, xx, yy in SCRIPT:
        if a <= k <= z: b, x, y = bb, xx, yy
    if os.environ.get('TP') and k == int(os.environ.get('TPF', '1')):
        for j, v in enumerate(os.environ['TP'].split(',')): e.wf32(PLAYER + PS_POS + 4 * j, float(v))
    if menu is not None: b = 0; x = y = 0
    s0 = e.u32(0x800743F0)
    e.step(b, x, y, 2)
    calls = []
    for c in e.dbg_events():
        mx = c['a0'] if c['a0'] < 0x80000000 else c['a0'] - (1 << 32)
        calls.append(('S' if c['ra'] in SHAKE else 's' if c['ra'] == 0x800269ac else '%x' % c['ra'], mx))
    nsh = sum(1 for c in calls if c[0] == 'S')
    bs = bstate(e) if e.s16(GAME_MODE) != GM_WORLD else -1
    rows.append(dict(k=k, s0=s0, m=['%06X:%d' % t for t in msgs], tgt=tgt, nsh=nsh, c=[c for c in calls if c[0] not in ('S', 's')], ns=sum(1 for c in calls if c[0] == 's'), bs=bs, gm=e.s16(GAME_MODE)))
    pg_ = 1 + sum(1 for i in range(1, len(rows)) if rows[i]['tgt'] and any(m.endswith(':6') for m in rows[i]['m']) and not any(m.endswith(':6') for m in rows[i - 1]['m']))
    if clean is None and nsh >= 2 * NG and tgt and pg_ >= int(os.environ.get('PAGE', '1')) and not any(m.endswith(':6') for m in rows[-1]['m']): clean = k; print('clean', k, 'page', pg_, 'msgs', msgs, flush=True)
    if grab and ((clean is None and tgt) or (clean is not None and k - clean <= int(os.environ.get('HOLD', '0')) + 10)):
        ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/g%04d.png' % (OUT, k), compress_level=1)
    if clean is not None and menu is None and bs in (13, 14): menu = k; print('menu', k, flush=True)
    if menu is not None and coin is None and any(c[0] == '80146d54' for c in calls): coin = k; print('coin', k, flush=True)
    if coin is not None or (os.environ.get('STOPCLEAN') and clean is not None and k > clean + 12): break
dist = None
if coin is not None:
    target = rows[coin - 2]['s0']; s = rows[clean]['s0']
    for i in range(400000):
        if s == target: dist = i; break
        s = adv(s)
json.dump(dict(state=ST, msg='%06X' % MSG, ng=NG, seed=SD, clean=clean, menu=menu, coin=coin, dist=dist, rows=rows), open(OUT + '/log.json', 'w'))
print('RESULT clean', clean, 'menu', menu, 'coin', coin, 'dist', dist, 'frames', None if coin is None else coin - 2 - clean, flush=True)
