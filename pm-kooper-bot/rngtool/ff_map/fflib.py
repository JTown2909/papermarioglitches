"""RNG fast-forward map: shared emulator helpers (JP, debug core).
Run scripts from a work dir that has the repo's *.py, harness.so, pm-jp.z64 and states/ (e.g. /tmp/claude-0/pm/ff),
with M64P_DBG=1 and PYTHONPATH=. so rand_int calls are logged with their call sites.

Every frame is logged as: seed before / after, the LCG advances between them (all draws, rejection loops included),
and each rand_int call (return address -> named call site, max). One step = one game frame (2 VIs).

DIAGNOSTIC / setup-only RAM writes (all in make_world below, never during a measured action):
  map + entry of nok_14's exit (warp), story byte, partners owned / current, badges owned + equipped
  (Power Bounce, Charge, S. Jump Charge), FP / BP, inventory items, action commands on; optionally gRandSeed
  at the start of a measurement (to repeat an action at many seeds)."""
import os, sys, struct, bisect, re, json
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT, adv

EVT_RANDINT = 0x802D46B0
DEC = os.environ.get('DECOMP', '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/decomp/pm')
_S = {}


def _syms(ver):
    if ver not in _S:
        out = []
        p = os.path.join(DEC, 'ver', ver, 'symbol_addrs.txt')
        if os.path.exists(p):
            for l in open(p):
                m = re.match(r'\s*(\w+)\s*=\s*0x([0-9A-Fa-f]+);.*type:func', l)
                if m: out.append((int(m.group(2), 16), m.group(1)))
        out.sort(); _S[ver] = ([a for a, n in out], [n for a, n in out])
    return _S[ver]


FIXED = {0x800269AC: 'step', 0x80146D54: 'coin', 0xE00861EC: 'firework', 0x802D46E0: 'evt_RandInt'}


def site(ra):
    """name a rand_int return address: known names, else the effect (0xE0xx0000 overlay, US names - the effect
    overlays share their VRAM between versions), else the nearest JP function."""
    if ra in FIXED: return FIXED[ra]
    if (ra >> 24) == 0xE0:
        a, n = _syms('us'); i = bisect.bisect_right(a, ra) - 1
        while i >= 0 and not n[i].endswith('_main'): i -= 1
        if i >= 0 and ra - a[i] < 0x8000: return 'fx:%s+%x' % (n[i][:-5], ra - a[i])
        return 'fx:%08x' % ra
    a, n = _syms('jp'); i = bisect.bisect_right(a, ra) - 1
    if i >= 0 and ra - a[i] < 0x2000: return '%s+%x' % (n[i], ra - a[i])
    return '%08x' % ra


def dist(s0, s1, cap=2000000):
    k = 0
    while s0 != s1 and k < cap: s0 = adv(s0); k += 1
    return k if s0 == s1 else -1


class FF:
    def __init__(self, tag='ff'):
        self.e = Emu('pm-jp.z64', '/dev/shm/pmbot/%s%d' % (tag, os.getpid()))
        for i in range(60): self.e.step(0, 0, 0, 2)
        self.rows = []

    def load(self, st, seed=None):
        e = self.e
        e.load(st); e.step(0, 0, 0, 2)
        if seed is not None:
            e.w32(SEED, seed); e.w32(SEED2, seed)        # DIAGNOSTIC: gRandSeed (measurement start only)
        if os.environ.get('M64P_DBG') == '1':
            e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
        self.rows = []

    def step(self, b=0, x=0, y=0):
        e = self.e
        s0 = e.u32(SEED); e.step(b, x, y, 2); s1 = e.u32(SEED)
        calls = []
        for v in (e.dbg_events() if os.environ.get('M64P_DBG') == '1' else []):
            mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
            calls.append((site(v['ra']), mx))
        r = dict(f=len(self.rows), b=b, x=x, y=y, s0=s0, s1=s1, n=dist(s0, s1, 200000), c=calls,
                 bs=bstate(e), gm=e.s16(GAME_MODE))
        self.rows.append(r)
        return r

    def idle(self, n, b=0, x=0, y=0):
        for i in range(n): self.step(b, x, y)

    def tap(self, b, n=1, x=0, y=0):
        """press b for one frame, then idle n-1"""
        self.step(b, x, y); self.idle(n - 1)


def summarize(rows, base_sites=('step', 'coin')):
    """total advances, frames, and draws by call site (excluding base_sites in 'extra')"""
    tot = sum(r['n'] for r in rows); by = {}
    for r in rows:
        for nm, mx in r['c']:
            k = '%s(%d)' % (nm, mx); by[k] = by.get(k, 0) + 1
    extra = sum(v for k, v in by.items() if k.split('(')[0] not in base_sites)
    steps = sum(1 for r in rows for nm, mx in r['c'] if nm == 'step')
    return dict(frames=len(rows), advances=tot, calls=sum(by.values()), extra_calls=extra, step_calls=steps,
                by_site=dict(sorted(by.items(), key=lambda kv: -kv[1])))


def warp_patch(e, MAP, ENTRY, src_names=None):
    """retarget every (map-name, entry) GotoMap pair in the loaded overlay RAM to (MAP, ENTRY) (setup only)"""
    lo, hi = 0x80200000, 0x80400000
    raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
    n = 0
    for m in re.finditer(rb'[a-z]{3}_[0-9]{2}\x00', raw):
        s = lo + m.start()
        if s & 3: continue
        for ent in range(0, 8):
            needle = struct.pack('>II', s, ent); j = raw.find(needle)
            while j >= 0:
                if (j & 3) == 0:
                    for k, ch in enumerate(MAP.encode() + b'\x00\x00'): e.w8(s + k, ch)
                    e.w32(lo + j + 4, ENTRY); n += 1
                j = raw.find(needle, j + 1)
    return n


ITEMS = [138, 128, 129, 130, 144, 133, 164, 143, 154, 131]   # Mushroom, Fire Flower, Snowman Doll, Thunder Rage, POW Block,
                                                              # Pebble, Honey Syrup, Sleepy Sheep, Dizzy Dial, Shooting Star


def setup_player(e, partners=(1, 2, 3), cur=1, items=ITEMS):
    """DIAGNOSTIC setup writes: partners, badges, FP/BP, items, action commands"""
    for p in range(1, 12): e.w8(PLAYER_DATA + 0x14 + 8 * p, 0)
    for p in tuple(partners) + ((cur,) if cur not in partners else ()): e.w8(PLAYER_DATA + 0x14 + 8 * p, 1)
    e.w8(PLAYER_DATA + 0x12, cur)
    e.w8(STORY, 20)
    for i, b in enumerate([0xE4, 0x10A, 0x10C]):
        e.w16(PLAYER_DATA + 0xB4 + 2 * i, b); e.w16(PLAYER_DATA + 0x208 + 2 * i, b)
    for o in (5, 6, 7): e.w8(PLAYER_DATA + o, 30)
    e.w8(PLAYER_DATA + 8, 15)
    for i, it in enumerate(items[:10]): e.w16(PLAYER_DATA + 0x1B4 + 2 * i, it)
    e.w8(PLAYER_DATA + 0xA, 1)
