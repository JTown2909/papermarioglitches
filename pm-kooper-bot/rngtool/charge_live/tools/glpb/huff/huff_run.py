"""Huff N. Puff (v328): run.py with the enemy turns played too - ENEMY="none|guard:N|mash|mashg:N,..." one per enemy phase (guard:N: A on
the enemy phase's frame N; mash: A every 2nd frame; mashg:N: both). NOHP99=1: Mario's real HP (no 99 / 1 swap).
DIAGNOSTIC fight driver: from a menu state, run a script of menu macros (one per menu reached: Mario 13 / partner 14).
Macro: space-separated tokens  BTN[/wait] (A, B, Z, SD, SU, SL, SR), T/d (wait for the target screen, then d frames, then A = the
target-screen A), PB/per/first (A presses at d+first-3+per*k after the last T A, k < 40), J/x (A x frames after the T A: Jump's 2nd hit),
M/n (mash A every 2nd frame for n frames), W/n (wait n frames), S/tag (save state now as st/tag.st). Enemy turns: Mario's HP 99, back to 1
at the turn's end (DIAGNOSTIC: no Close Call / KO). Logs per frame: seed, bs, coin draws, non-step draws; per menu: seed, coin next.
usage: huff_run.py STATE OUTJSON MACRO1 | MACRO2 | ...   env SEED=hex (DIAGNOSTIC: write the seed at frame 0), TGT=enemy idx for HP log"""
import sys, os, json, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *
ST, OUT = sys.argv[1], sys.argv[2]
macros = [m.strip() for m in ' '.join(sys.argv[3:]).split('|')]
e = new_emu('run')
e.load(ST); e.step(0, 0, 0, 2)
if os.environ.get('SEED'):
    sd = int(os.environ['SEED'], 16); e.w32(SEED, sd); e.w32(SEED2, sd)
if os.environ.get('HPSET'):     # DIAGNOSTIC: enemy i's HP: HPSET=i:hp
    i_, h_ = map(int, os.environ['HPSET'].split(':')); e.w8(e.u32(BSTATUS + 0xE0 + 4 * i_) + 0x1B8, h_)
e.dbg_log(1); e.dbg_events()
MAXF = int(os.environ.get('MAXF', '6000'))
SHOTS = set(int(x) for x in os.environ.get('SHOTS', '').split(',') if x)
log = []; menus = []; f = 0; mi = 0; plan = []; lastA = None; presses = set(); s = e.u32(SEED); hp99 = False
def ehp(): return [x['hp'] for x in enemies(e)]
def step(b=0, x=0, y=0):
    global f, s
    s0 = e.u32(SEED)
    e.step(b, x, y, 2)
    calls = []
    for c in e.dbg_events():
        mx = sval(c['a0']); s, v = rand_int(s, mx)
        if c['ra'] != STEP_RA: calls.append((hex(c['ra']), mx, v))
        else: calls.append(('s', 1, v))
    if s != e.u32(SEED): s = e.u32(SEED)
    if f in SHOTS:
        from PIL import ImageGrab
        ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save(H + 'shots/%s_%d.png' % (os.environ.get('TAG', 'x'), f))
    if f % 300 == 0 and os.environ.get('PROG'): print('  f', f, 'bs', bstate(e), 'hp', ehp(), flush=True)
    log.append(dict(f=f, s0=s0, bs=bstate(e), b=b, c=calls, hp=ehp(), mhp=e.s8(PLAYER_DATA + 2)))
    f += 1
BTN = {'A': (A, 0, 0), 'B': (B, 0, 0), 'Z': (Z, 0, 0), 'SD': (0, 0, -80), 'SU': (0, 0, 80), 'SL': (0, -80, 0), 'SR': (0, 80, 0), 'DD': (D_DPAD, 0, 0), 'DU': (U_DPAD, 0, 0)}
def run_macro(mac):
    global lastA
    for tok in mac.split():
        k, _, a = tok.partition('/')
        if k in BTN:
            step(*BTN[k]); [step() for i in range(int(a) if a else 10)]
        elif k == 'W': [step() for i in range(int(a))]
        elif k == 'TW':
            n = 0
            while bstate(e) != 17 and n < 200: step(); n += 1
        elif k == 'TA':
            [step() for i in range(int(a))]
            lastA = f; step(A); log[-1]['tA'] = 1
        elif k == 'T':
            n = 0
            while bstate(e) != 17 and n < 200: step(); n += 1
            [step() for i in range(int(a))]
            lastA = f; step(A); log[-1]['tA'] = 1
        elif k == 'PB':
            per, first, *nn = map(int, a.split(','))
            P = {lastA + first - 3 + per * kk for kk in range(nn[0] if nn else 40)}
            end = lastA + first + per * 40
            while f < end and bstate(e) in (18, 19, 17, 21, 20) or f < lastA + first + 5: step(A if f in P else 0)
        elif k == 'J':
            x = int(a)
            while f < lastA + x: step()
            step(A)
        elif k == 'M':
            for i in range(int(a)):
                if i > 5 and bstate(e) in (13, 14, 20, 21, 22, 23, 6, 5, 26, 27): break
                step(A if i % 2 == 0 else 0)
        elif k == 'P':
            from PIL import ImageGrab
            ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save(H + 'shots/%s.png' % a)
        elif k == 'S': e.save(H + 'st/%s.st' % a); log[-1]['save'] = a
        else: raise SystemExit('bad token ' + tok)
ENEMY = [x for x in os.environ.get('ENEMY', '').split(',') if x]; ei = -1; e0 = None
prev = None
if bstate(e) == 17:
    menus.append(dict(f=0, bs=17, s=e.u32(SEED), hp=ehp(), mac=macros[0])); run_macro(macros[0]); mi = 1; prev = 17
while f < MAXF:
    bs = bstate(e)
    if bs in (20, 21) and e0 is None: e0 = f; ei += 1
    if bs in (6, 7, 5): e0 = None
    if not os.environ.get('NOHP99'):
        if bs in (20, 21) and not hp99: e.w8(PLAYER_DATA + 2, 99); e.w8(PLAYER_DATA + 3, 99); hp99 = True
        if bs in (6, 7, 5) and hp99: e.w8(PLAYER_DATA + 2, 1); e.w8(PLAYER_DATA + 3, 10); hp99 = False
    if bs in (13, 14) and prev not in (13, 14):
        if mi >= len(macros): break
        if os.environ.get('KILLMIN'):
            keep = set(int(x) for x in os.environ['KILLMIN'].split(','))
            for x in enemies(e):
                if x['type'] not in keep and x['hp'] > 1: e.w8(x['a'] + 0x1B8, 1)      # DIAGNOSTIC: minions to 1 HP
        menus.append(dict(f=f, bs=bs, s=e.u32(SEED), hp=ehp(), mac=macros[mi], types=[x['type'] for x in enemies(e)]))
        print('menu', mi, 'f', f, 'bs', bs, 'hp', ehp(), 'types', [x['type'] for x in enemies(e)], 'seed %08x' % e.u32(SEED), flush=True)
        prev = bs; run_macro(macros[mi]); mi += 1; continue
    if bs in (26, 27, 32): break
    prev = bs
    msg = any(e.u8(0x80159C70 + i * 0x518 + 0x4B8) for i in range(3))
    pol = ENEMY[ei] if e0 is not None and 0 <= ei < len(ENEMY) else 'none'; ea = False
    if e0 is not None and not msg:
        k_, _, n_ = pol.partition(':')
        if k_ in ('guard', 'mashg') and f - e0 == int(n_): ea = True
        if k_ in ('mash', 'mashg') and (f - e0) % 2 == 0: ea = True
    step(A if ea or (msg and (f + int(os.environ.get('AOFF', '0'))) % int(os.environ.get('AMOD', '6')) == 0) else 0)
    if e0 is not None: log[-1]['e'] = [ei, f - 1 - e0]
print('end f', f, 'bs', bstate(e), 'hp', ehp())
json.dump(dict(state=ST, menus=menus, log=log), open(OUT, 'w'))
