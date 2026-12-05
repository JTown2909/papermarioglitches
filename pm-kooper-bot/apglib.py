"""Shared helpers for the omo_11 APG action library (apglib_*.py).

- Emulator with heap breakpoints (debugger core, M64P_DBG=1 set here) and a recorder: every e.step() goes through
  R.step(), which logs the raw input (b, x, y, n) and the general-heap calls of that step (with the step number).
- Primitive actions on top of block 22 (each = a function of the emulator, so a sequence replays exactly from the
  same start state; the recorded raw inputs are kept too).
- The Super Block finish (walk under the block, wait W, jump, mash A until the popup) and the menu read-out.

Effect tags: an effect instance is malloc 0x14 (create_effect_instance, caller 0x80059FC8) followed by its data
malloc; the data size gives the effect: 0x78 walking dust (1 part), 0xCC landing dust / wall hammer (3 parts),
0xDC Super Block sparkle (5), 0x38 hammer-hit star (1), 0x16C hammer miss (6)."""
import json, os
os.environ.setdefault('M64P_DBG', '1')
from emu import *
from pm import *
from nav import go_to, stick_world, world_yaw_to
from heapsim import Heap, apply_event, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL

POP = 0x8010D85C
TX, TZ = -115.0, -112.0
FXPARTS = {0x78: 1, 0xCC: 3, 0xD0: 3, 0xDC: 5, 0x38: 1, 0x16C: 6}
TMPROOT = '/dev/shm/pmbot/apglib'


class Rec:
    """emulator + heap-call recorder"""
    def __init__(self, dbg=True):
        os.makedirs(TMPROOT, exist_ok=True)
        self.e = Emu('pm-jp.z64', os.path.join(TMPROOT, 'd%d' % os.getpid()))
        self.dbg = dbg and os.environ.get('M64P_DBG') == '1'
        if self.dbg:
            for a in (MALLOC, MALLOC_TAIL, FREE, REALLOC): self.e.bp_add(a)
        self.reset()

    def reset(self):
        self.inputs, self.events, self.nstep = [], [], 0

    def load(self, path):
        self.e.load(path)          # no extra step (note: a save right after a load is dropped by the core)
        self.reset()
        if self.dbg:
            self.e.dbg_log(1); self.e.dbg_events()
        self.start_nodes = Heap.from_emu(self.e)
        self.sim = Heap(self.start_nodes.n, HEAD_GENERAL, self.start_nodes.next_id)

    def step(self, b=0, x=0, y=0, n=2):
        self.e.step(b, x, y, n)
        self.inputs.append((b, x, y, n))
        if self.dbg:
            for ev in self.e.dbg_events():
                if ev['a0'] != HEAD_GENERAL: continue
                ev['step'] = self.nstep
                r = apply_event(self.sim, ev)
                if r is not None: ev['sim_ret'] = r
                self.events.append(ev)
        self.nstep += 1

    def check(self):
        """differences between the simulated and the live heap (should be [])"""
        return self.sim.diff(Heap.from_emu(self.e))

    def player(self):
        return player(self.e)


def popup(e):
    p = e.u32(POP)
    return p if 0x80000000 < p < 0x80800000 and e.s32(p + 0x318) == 4 and e.s32(p + 0x324) == 0 else None


# ---------------- primitive actions ----------------
FACE = {'back': (0, -1), 'front': (0, 1), 'left': (-1, 0), 'right': (1, 0)}

def _goto(R, x, z, maxf=150, tol=3.0):
    last, stuck = None, 0
    for f in range(maxf):
        p = R.player()
        if ((p['x'] - x) ** 2 + (p['z'] - z) ** 2) ** 0.5 < tol: return True
        R.step(0, *stick_world(R.e, world_yaw_to(p, x, z)), 2)
        q = R.player()
        if last and abs(q['x'] - last[0]) + abs(q['z'] - last[1]) < 0.05: stuck += 1
        else: stuck = 0
        if stuck > 15: return False
        last = (q['x'], q['z'])
    return False

def do(R, a):
    """a = (name, args...).  Steps are 2 frames."""
    k = a[0]
    if k == 'wait':                       # stand still N steps
        for i in range(a[1]): R.step()
    elif k == 'goto':                     # walk (full stick, nav loop) to (x, z)
        _goto(R, a[1], a[2])
    elif k == 'walk':                     # hold the stick toward world yaw a[1] with magnitude a[3] for a[2] steps
        for i in range(a[2]): R.step(0, *stick_world(R.e, a[1], a[3] if len(a) > 3 else 80), 2)
    elif k == 'jog':                      # jog in place: alternate yaw a[1] and a[1]+180, a[2] steps, magnitude a[3]
        for i in range(a[2]): R.step(0, *stick_world(R.e, a[1] + (180 if i % 2 else 0), a[3] if len(a) > 3 else 80), 2)
    elif k == 'hammer':                   # face a side (2 steps), swing (B 2 steps), wait a[2] steps (default 20)
        if a[1] != 'none':
            p = R.player(); dx, dz = FACE[a[1]]
            for i in range(2): R.step(0, *stick_world(R.e, world_yaw_to(p, p['x'] + dx * 50, p['z'] + dz * 50), 30), 2)
        for i in range(2): R.step(B, 0, 0, 2)
        for i in range(a[2] if len(a) > 2 else 20): R.step()
    elif k == 'hop':                      # A held a[1] steps, stick neutral, then wait a[2] (default 25)
        for i in range(a[1]): R.step(A, 0, 0, 2)
        for i in range(a[2] if len(a) > 2 else 25): R.step()
    elif k == 'njump':                    # straight-up full jump, neutral landing (landing dust); then wait a[1]
        for i in range(5): R.step(A, 0, 0, 2)
        for i in range(a[1] if len(a) > 1 else 30): R.step()
    elif k == 'mjump':                    # jump while moving toward yaw a[1] (A held 5), neutral after takeoff, wait a[2]
        for i in range(5): R.step(A, *stick_world(R.e, a[1], 60), 2)
        for i in range(a[2] if len(a) > 2 else 30): R.step()
    elif k == 'rjump':                    # run toward yaw a[1] for a[2] steps (dust), jump keeping the stick 3 steps,
        for i in range(a[2]): R.step(0, *stick_world(R.e, a[1]), 2)        # then neutral (landing dust); wait a[3]
        for i in range(3): R.step(A, *stick_world(R.e, a[1]), 2)
        for i in range(2): R.step(A, 0, 0, 2)
        for i in range(a[3] if len(a) > 3 else 30): R.step()
    elif k == 'spin':
        for i in range(2): R.step(Z, 0, 0, 2)
        for i in range(a[1] if len(a) > 1 else 20): R.step()
    else:
        raise ValueError(a)


def finish(R, W=0, maxf=900, tx=TX, tz=TZ):
    """walk under the Super Block, wait W steps, jump (A 6 steps), mash A until the popup; returns a result dict"""
    ok = _goto(R, tx, tz, maxf=150, tol=1.5)
    e = R.e
    r = {'arrived': ok}
    if R.player()['y'] < 200: r['fell'] = True; return r
    for i in range(1 + W): R.step()
    for i in range(6): R.step(A, 0, 0, 2)
    p = None
    for f in range(maxf):
        p = popup(e)
        if p: break
        R.step(A if f % 8 == 0 else 0, 0, 0, 2)
    if not p: r['nomenu'] = True; return r
    r.update(menu=p, id=e.u32(p + 0x108), en=e.u32(p + 0x18C), icon0=e.u32(p), desc0=e.u32(p + 0x294),
             inst=[e.u32(p + 0x100 + 4 * i) for i in range(3)], step=R.nstep)
    return r


def fmt(r):
    if 'menu' not in r: return str(r)
    return 'menu %08X id %d en %08X icon %08X desc %08X inst+100 %s' % (r['menu'], r['id'], r['en'], r['icon0'], r['desc0'],
                                                                    [hex(v) for v in r['inst']])


def label_events(events):
    """add 'tag' to effect instance mallocs (fxN from the following data malloc) and 'fxdata' to the data malloc"""
    for i, ev in enumerate(events):
        if ev['pc'] == MALLOC and ev['a1'] == 0x14:
            for j in range(i + 1, min(i + 4, len(events))):
                if events[j]['pc'] == MALLOC:
                    sz = events[j]['a1']
                    ev['tag'] = 'fx%d' % FXPARTS[sz] if sz in FXPARTS else 'fx?%x' % sz
                    ev['fxdata'] = sz
                    events[j]['tag'] = 'fxdata%x' % sz
                    break
    return events
