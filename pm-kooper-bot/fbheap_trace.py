"""Final Bowser phase 2 T6 (Charge; Lakilester Do Nothing; Bowser's attack; Close Call roll) with every heap call, every
effect create/remove and every rand_int call logged in execution order (JP, debug core), and both heaps (general +
battle) simulated with fbheap_sim and checked against the live lists after every frame.

Variants (JSON list, each a dict; all keys optional):
  state  : T6 menu state (default /dev/shm/pmbot/fbh/b1/t6_menu.st)
  seed   : hex gRandSeed written at the T6 menu (DIAGNOSTIC, setup only; omitted = the state's own)
  hp     : Mario HP written at the T6 menu (DIAGNOSTIC)
  idle   : extra idle frames at Mario's T6 menu before the Charge inputs
  K      : popup A frame (confirm-relative; default 77; -1 = no press)
  P      : Lakilester's Do Nothing confirm frame (charge-confirm-relative; default ready + 1)
  Pd     : P = ready + 1 + Pd
  hold   : inputs during Bowser's turn (from P + 1): none | A | B | mashA | mashB | mashAB | stick | Z | R | C | start | guard
  pre    : inputs on the Strategies menu wait before P (none | stick-left | Z | B-held is not used: B backs out) -> none|Z|R
Run from /tmp/claude-0/pm/bot1:
  M64P_DBG=1 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_trace.py VARIANTS.json OUT.json"""
import sys, os, json
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from route import *
from route_build import TURNS
from fbheap_sim import *
from heapsim import HEAD_GENERAL

CC_RA = 0x80277518
NAMES2 = dict(NAMES); NAMES2[CC_RA] = 'cc'
OTHERS = (CREATE_EFFECT, REMOVE_EFFECT)


def hold_input(kind, k):
    """(buttons, stick y) on frame k (1-based) after the Do Nothing confirm"""
    if kind in (None, 'none'): return 0, 0
    if kind == 'A': return A, 0
    if kind == 'B': return B, 0
    if kind == 'mashA': return (A if k % 2 else 0), 0
    if kind == 'mashB': return (B if k % 2 else 0), 0
    if kind == 'mashAB': return ((A if k % 4 == 1 else 0) | (B if k % 4 == 3 else 0)), 0
    if kind == 'stick': return 0, (70 if (k // 7) % 2 else -70)
    if kind == 'Z': return Z, 0
    if kind == 'R': return R_TRIG, 0
    if kind == 'C': return (U_CBUTTON if k % 6 < 3 else D_CBUTTON), 0
    if kind == 'start': return (START if k in (5, 40) else 0), 0
    if kind.startswith('a@'):                       # single A presses at listed frames: a@50,51
        return (A if k in [int(x) for x in kind[2:].split(',')] else 0), 0
    raise ValueError(kind)


class TRun(Run):
    def __init__(self):
        Run.__init__(self, 'fbt', log=True)
        self.bps = False

    def load(self, st):
        e = self.e
        e.load(st); e.step(0, 0, 0, 2)
        if not self.bps:
            for a in (RAND_INT,) + HEAP_FNS + OTHERS: e.bp_add(a)
            e.dbg_log(1); self.bps = True
        e.dbg_events()
        self.f = 0; self.rows = []; self.marks = {}
        self.extra = {}
        self.H = Heaps(e); self.bad = {HEAD_GENERAL: 0, HEAD_BATTLE: 0}; self.nheap = {HEAD_GENERAL: 0, HEAD_BATTLE: 0}

    def step(self, b=0, y=0):
        e = self.e
        s0 = e.u32(SEED); e.step(b, 0, y, 2)
        d = []; fx = []; nh = {HEAD_GENERAL: 0, HEAD_BATTLE: 0}; order = []
        for x in e.dbg_events():
            pc = x['pc']
            if pc == RAND_INT:
                nm = NAMES2.get(x['ra'], '%08x' % x['ra'])
                d.append((nm, x['a0'] if x['a0'] < 0x80000000 else x['a0'] - (1 << 32)))
                order.append('r:' + nm)
            elif pc in HEAP_FNS:
                nc = len(self.H.cross)
                r = self.H.apply(x)
                if len(self.H.cross) > nc: fx.append(('xfree', '%08x' % x['a1'], '%08x' % x['caller'], '%08x' % x['ra']))
                if x['a0'] in nh: nh[x['a0']] += 1; self.nheap[x['a0']] += 1
                order.append('%s%s:%x' % ('g' if x['a0'] == HEAD_GENERAL else 'b',
                                          {MALLOC: 'm', MALLOC_TAIL: 't', FREE: 'f', REALLOC: 'r'}[pc], x['a1']))
            elif pc == CREATE_EFFECT:
                fx.append(('c', '%08x' % x['ra'])); order.append('fx+%08x' % x['ra'])
            elif pc == REMOVE_EFFECT:
                fx.append(('r', '%08x' % x['a0'])); order.append('fx-%08x' % x['a0'])
            else:
                self.extra[pc] = self.extra.get(pc, 0) + 1
        mism = {}
        for hd, df in self.H.check(e).items():
            if df:
                self.bad[hd] += 1; mism[hd] = df[:4]
                self.H.resync(e, hd)
        slots = effect_slots(e)
        hb = self.H.h[HEAD_BATTLE]; hg = self.H.h[HEAD_GENERAL]
        self.rows.append(dict(f=self.f, b=b, y=y, bs=bstate(e), s0=s0, s1=e.u32(SEED), d=d, fx=fx,
                              nfx=len(slots), fxids=sorted(set(s[1] for s in slots)),
                              nhg=nh[HEAD_GENERAL], nhb=nh[HEAD_BATTLE],
                              ug=hg.used(), ub=hb.used(), lfg=hg.largest_free(), lfb=hb.largest_free(),
                              order=order, mism={'%x' % k: [list(map(str, z)) for z in v] for k, v in mism.items()}))
        self.f += 1


def pitems_dn(): return [(0, UP, 10), (A, 0, 20), (0, DOWN, 10)]


def play(r, v):
    e = r.e
    r.load(v.get('state', '/dev/shm/pmbot/fbh/b1/t6_menu.st'))
    if v.get('seed'): r.seed(int(v['seed'], 16))                 # DIAGNOSTIC: gRandSeed at the T6 menu
    if v.get('hp'): e.w8(PLAYER_DATA + 2, v['hp'])              # DIAGNOSTIC: Mario HP at the T6 menu
    hp6 = e.s8(PLAYER_DATA + 2)
    r.idle(v.get('idle', 0))
    getattr(r, TURNS[5][0])(0, **TURNS[5][1]); M = r.marks['charge']
    K = v.get('K', 77); n = 0
    while bstate(e) != 14 and n < 900: r.step(A if (K >= 0 and r.f - M == K) else 0); n += 1
    r.idle(20)
    for b, y, k in pitems_dn(): r.step(b, y); r.idle(k - 1)
    ready = r.f - M
    P = v.get('P') or ready + 1 + v.get('Pd', 0)
    if ready >= P: return dict(v=v, skip=True, ready=ready)
    pre = v.get('pre', 'none')
    while r.f < M + P:
        r.step({'none': 0, 'Z': Z, 'R': R_TRIG}[pre])
    r.step(A); c = r.f - 1; k = 0
    while not (k > 100 and bstate(e) == 13) and k < 1500:
        k += 1
        if e.s8(PLAYER_DATA + 2) <= 0 and k > 100: break
        b, y = hold_input(v.get('hold'), k); r.step(b, y)
    rows = r.rows
    ai = next((x['f'] for x in rows[c:] for nm, mx in x['d'] if nm == 'evt'), None)
    cc = next((x['f'] for x in rows[c:] for nm, mx in x['d'] if nm == 'cc'), None)
    win = []
    if ai is not None and cc is not None:
        for x in rows[ai:cc + 1]:
            for nm, mx in x['d']: win.append((x['f'] - ai, nm, mx))
    out = dict(v=v, M=M, P=P, confirm=c - M, ready=ready, hp6=hp6, hp_end=e.s8(PLAYER_DATA + 2), ai=None if ai is None else ai - M,
               cc=None if cc is None else cc - M, ai_to_cc=None if None in (ai, cc) else cc - ai,
               win=win, nwin=len(win), nwin_nostep=len([w for w in win if w[1] != 'step']),
               bad={'%x' % h: n for h, n in r.bad.items()}, nheap={'%x' % h: n for h, n in r.nheap.items()},
               heap_other=r.H.other, lucky=(e.s8(PLAYER_DATA + 2) == hp6),
               rows=[dict((kk, x[kk]) for kk in ('f', 'b', 'y', 'bs', 's0', 'd', 'fx', 'nfx', 'fxids', 'nhg', 'nhb', 'ug', 'ub',
                                                 'lfg', 'lfb', 'mism', 'order')) for x in rows[M:]])
    for x in out['rows']: x['f'] -= M
    return out


if __name__ == '__main__':
    vs = json.load(open(sys.argv[1])); outp = sys.argv[2]
    r = TRun(); res = []
    for v in vs:
        o = play(r, v); res.append(o)
        if o.get('skip'): print(json.dumps(v), 'skip ready', o['ready'], flush=True); continue
        print(json.dumps(v), 'P %d AI %s CC %s ai->cc %s nwin %d (non-step %d) hp %d->%d heapcalls %s mismatchFrames %s other %d' % (
            o['P'], o['ai'], o['cc'], o['ai_to_cc'], o['nwin'], o['nwin_nostep'], o['hp6'], o['hp_end'], o['nheap'], o['bad'],
            o['heap_other']), flush=True)
    json.dump(res, open(outp, 'w'))
