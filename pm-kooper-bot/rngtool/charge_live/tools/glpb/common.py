"""glpb common: emulator setup for the Glitchless Power Bounce fights (DIAGNOSTIC setup writes only)."""
import os, sys, math, json
sys.path.insert(0, os.environ.get('PMBOT', '/tmp/claude-0/pm/bot1'))     # the emulator work dir (emu.py, pm.py, btl.py, rngsim.py, harness.so, the JP ROM, states/)
from emu import *
from pm import *
from nav import stick_world
from btl import bstate, BSTATUS
from rngsim import *
ENC = 0x800B0EF0
H = os.environ.get('GLPB_OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')) + '/'     # states (st/), shots/, logs
BADGE = {'pb': 0xE4, 'mr': 0xF9, 'ss': 0x11F, 'cc': 0x112, 'pud': 0x113, 'dd': 0x130, 'sjc': 0x10C, 'jc': 0x10A, 'jc0': 0xF6, 'ip': 0xFA, 'fs': 0xEC}
STEP_RA = 0x800269ac

def new_emu(tag, dbg=True):
    e = Emu('pm-jp.z64', '/dev/shm/pmbot/%s%d' % (tag, os.getpid()))
    for i in range(60): e.step(0, 0, 0, 2)
    if dbg: e.bp_add(RAND_INT)
    return e

def setup_player(e, boots, badges, hp, maxhp, partner, prank, fp=40, sp=7):
    e.w8(PLAYER_DATA + 0xA, 1)                                    # action commands
    for i in range(64): e.w16(PLAYER_DATA + 0x208 + 2 * i, 0)
    for i in range(128): e.w16(PLAYER_DATA + 0xB4 + 2 * i, 0)
    for i, b in enumerate(badges): e.w16(PLAYER_DATA + 0xB4 + 2 * i, BADGE[b]); e.w16(PLAYER_DATA + 0x208 + 2 * i, BADGE[b])
    e.w8(PLAYER_DATA + 5, fp); e.w8(PLAYER_DATA + 6, fp); e.w8(PLAYER_DATA + 7, fp); e.w8(PLAYER_DATA + 8, 60)
    e.w8(PLAYER_DATA + 2, hp); e.w8(PLAYER_DATA + 3, maxhp); e.w8(PLAYER_DATA + 4, maxhp)
    e.w8(PLAYER_DATA + 0, boots)
    for pid in (1, 2, 3, 4, 6, 9):
        e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1); e.w8(PLAYER_DATA + 0x15 + 8 * pid, prank if pid == partner else 0)
    e.w8(PLAYER_DATA + 0x12, partner)
    e.w8(PLAYER_DATA + 0x28E, sp); e.w16(PLAYER_DATA + 0x290, sp * 256)

def start_battle(e, bid):
    """from nok_13 (states/nok13_e0_laki2.st): every encounter rewritten to battle BID, walk into it"""
    e.load('states/nok13_e0_laki2.st'); e.step(0, 0, 0, 2)
    for i in range(e.s8(ENC + 0x1C)):
        p = e.u32(ENC + 0x28 + 4 * i)
        if 0x80000000 < p < 0x80800000:
            e.w16(p + 0x44, bid); e.w16(p + 0x46, 0xFFFF)

def walk_in(e):
    tx, tz = -650, -150
    for f in range(400):
        p = player(e); e.w8(ENC + 4, 0)
        if e.s16(GAME_MODE) != GM_WORLD: break
        yaw = math.degrees(math.atan2(tx - p['x'], -(tz - p['z']))) % 360
        e.step(0, *stick_world(e, yaw), 2)
    e.w8(ENC + 4, 0)
    for i in range(600):
        if e.s32(0x800DC048) <= 1: e.w8(ENC + 4, 0)
        e.step(0, 0, 0, 2)

def enemies(e):
    out = []
    for i in range(24):
        a = e.u32(BSTATUS + 0xE0 + 4 * i)
        if 0x80000000 < a < 0x80800000:
            bp = e.u32(a + 8)
            out.append(dict(i=i, a=a, type=e.u8(a + 0x136), hp=e.s8(a + 0x1B8), maxhp=e.s8(a + 0x1B9), pbc=e.u8(bp + 0x1E)))
    return out

def sval(x): return x if x < 0x80000000 else x - (1 << 32)
