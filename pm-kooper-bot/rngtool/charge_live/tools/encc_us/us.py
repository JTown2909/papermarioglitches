"""ChargeTime v307 (Any% English CC): Paper Mario US (ver/us) addresses for the emulator scripts (the decomp's ver/us/symbol_addrs.txt;
the JP equivalents of rngtool's JP scripts in comments). Run the scripts from a work dir that holds pm-kooper-bot/emu.py and its built
harness.so (../mupen64plus-core-dbg next to it, as the JP tools); ROM: US_ROM (default /dev/shm/usrom/pm-us.z64, sha1 3837f44c...);
symbols: US_SYMS (a copy of ver/us/symbol_addrs.txt). Every RAM write the scripts make is a DIAGNOSTIC setup write."""
import os as _o
ROM = _o.environ.get('US_ROM', '/dev/shm/usrom/pm-us.z64')
SEED, SEED2 = 0x80074410, 0x8007415C      # gRandSeed (JP 0x800743F0), the copy (JP 0x8007413C)
RAND_INT = 0x800299FC                      # rand_int (JP 0x800299BC)
GAME_MODE = 0x800A08F0                     # CurGameMode (JP 0x8009E700)
GAME_STATUS_PTR = 0x8007419C               # gGameStatusPtr (JP 0x8007417C)
PLAYER = 0x8010EFC8                        # gPlayerStatus (JP 0x8010F188)
PLAYER_DATA = 0x8010F290                   # gPlayerData (JP 0x8010F450)
SAVE = 0x800DACC0                          # gCurrentSaveFile (JP 0x800DACA0)
STORY = SAVE + 0x10B0
NPC_LIST_PTR = 0x800A0B90                  # gCurrentNpcListPtr (JP 0x8009E9A0)
BSTATE = 0x800DC068                        # gBattleState (JP 0x800DC048)
BSTATUS = 0x800DC070                       # gBattleStatus (JP 0x800DC050)
CUR_ENCOUNTER = 0x800B0F10                 # gCurrentEncounter (JP 0x800B0EF0)
ENC_SUBSTATE = 0x8009A5D0                  # gEncounterSubState (JP 0x8009A5B0)
FS_POS = 0x8009A668                        # gFirstStrikeMessagePos
PRINTERS = 0x80154C30                      # gMessagePrinters (JP 0x80159C70)
STEP_RA = 0x800269D8                       # step_game_loop+0x298, its rand_int return (JP 0x800269AC)
COIN_RA = 0x80141CA4                       # hud_element_update+0x5a0 (JP 0x80146D54)
SHAKE_RA = None                            # appendGfx_message+0x30C8 / +0x30E8 (set below from the symbols; JP +0x3020 / +0x3040)
PS_POS = 0x28; PS_ACTION = 0xB4
GM_WORLD = 4
import struct
from emu import *
M = 0xFFFFFFFF
def adv(s): return (s * 0x5D588B65 + 1) & M
def internal(s, mx):
    d = M // (mx + 1) or 1
    while True:
        s = adv(s); v = s // d
        if v <= mx: return s, v
def rand_int(s, mx):
    mx = abs(mx)
    if mx == 0: return s, 0
    if mx == 1: s, v = internal(s, 1000); return s, int(v >= 501)
    if mx == 100: s, v = internal(s, 1009); return s, v // 10
    return internal(s, mx)
def where(e):
    g = e.u32(GAME_STATUS_PTR); return e.s16(g + 0x86), e.s16(g + 0x8C), e.s16(g + 0x8E)
def player(e):
    return {'x': e.f32(PLAYER + PS_POS), 'y': e.f32(PLAYER + PS_POS + 4), 'z': e.f32(PLAYER + PS_POS + 8), 'action': e.s8(PLAYER + PS_ACTION)}
def npcs(e):
    lst = e.u32(NPC_LIST_PTR); out = []
    for i in range(64):
        n = e.u32(lst + 4 * i)
        if n == 0 or e.u32(n) == 0: continue
        out.append({'slot': i, 'addr': n, 'flags': e.u32(n), 'id': e.s8(n + 0xA4), 'x': e.f32(n + 0x38), 'y': e.f32(n + 0x3C), 'z': e.f32(n + 0x40)})
    return out
def bstate(e): return e.s32(BSTATE)
def fl(v): return struct.unpack('<I', struct.pack('<f', v))[0]
WS, PSZ = 0x4F8, 0x558                     # MessagePrintState.windowState, size (JP 0x4B8 / 0x518)
def wsn(e): return max(e.u8(PRINTERS + i * PSZ + WS) for i in range(3))
def mids(e): return [e.u32(PRINTERS + i * PSZ + 8) for i in range(3) if e.u8(PRINTERS + i * PSZ + WS)]
import os as _os, bisect as _b, re as _re
_SY = None
def _syms():
    global _SY
    if _SY is None:
        out = []
        for l in open(_o.environ.get('US_SYMS', 'us_syms.txt')):
            m = _re.match(r'\s*(\w+)\s*=\s*0x([0-9A-Fa-f]+);.*type:func', l)
            if m: out.append((int(m.group(2), 16), m.group(1)))
        out.sort(); _SY = ([a for a, n in out], [n for a, n in out])
    return _SY
_AG = dict(zip(_syms()[1], _syms()[0]))['appendGfx_message']
SHAKE_RA = (_AG + 0x30C8, _AG + 0x30E8)
FIXED = {STEP_RA: 'step', COIN_RA: 'coin', SHAKE_RA[0]: 'shk', SHAKE_RA[1]: 'shk', 0x802D46E0: 'evt_RandInt'}
def site(ra):
    if ra in FIXED: return FIXED[ra]
    if ra < 0x80200000 or (ra >> 24) == 0xE0:
        a, n = _syms(); i = _b.bisect_right(a, ra) - 1
        if i >= 0 and ra - a[i] < 0x4000: return '%s+%x' % (n[i], ra - a[i])
    return '%08x' % ra
def dist(s0, s1, cap=200000):
    k = 0
    while s0 != s1 and k < cap: s0 = adv(s0); k += 1
    return k if s0 == s1 else -1
class FF:
    def __init__(self, tag='ff'):
        self.e = Emu(ROM, '/dev/shm/pmbot/%s%d' % (tag, _os.getpid()))
        for i in range(60): self.e.step(0, 0, 0, 2)
        self.rows = []
    def load(self, st, seed=None):
        e = self.e; e.load(st); e.step(0, 0, 0, 2)
        if seed is not None: e.w32(SEED, seed); e.w32(SEED2, seed)
        if _os.environ.get('M64P_DBG') == '1': e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
        self.rows = []
    def step(self, b=0, x=0, y=0):
        e = self.e; s0 = e.u32(SEED); e.step(b, x, y, 2); s1 = e.u32(SEED); calls = []
        for v in (e.dbg_events() if _os.environ.get('M64P_DBG') == '1' else []):
            mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
            calls.append((site(v['ra']), mx))
        r = dict(f=len(self.rows), b=b, x=x, y=y, s0=s0, s1=s1, n=dist(s0, s1), c=calls, bs=bstate(e), gm=e.s16(GAME_MODE))
        self.rows.append(r); return r
