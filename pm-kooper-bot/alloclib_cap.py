"""alloclib emulator capture: run a scenario (start state + player actions, alloclib_scen.py) in the debugger core
and log every general-heap call, every effect load (load_effect, with the effect id and the fx call's first
argument) and every remove_effect, with the step and the order inside the step; plus a per-step snapshot of
Mario, the partner and the camera, and the start conditions (heap node list, live effect instances, loaded effect
graphics).  The heap is simulated alongside (heapsim) and checked against the live list at the end.

usage: alloclib_cap.py SCENARIO.json OUT.json        (scenario: {"state": path, "actions": [...]} ; camyaw is read
       from the state when missing)
       alloclib_cap.py --info STATE                  print room / partner / camera / effects of a state
Run with cwd /tmp/claude-0/pm/bot1, M64P_DBG=1 M64P_R4300=0.  A watchdog stops a halted game (exit code 3)."""
import json, os, sys, threading
os.environ.setdefault('M64P_DBG', '1')
from emu import Emu
from pm import PLAYER, PLAYER_DATA, GAME_MODE, where, npcs
from heapsim import Heap, apply_event, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL
import alloclib_scen as S

LOAD_EFFECT, REMOVE_EFFECT = 0x8005A214, 0x8005A100
FX_INST, FX_SHARED = 0x800B4378, 0x800A1E10
CAM = 0x800B1D60
HIST_STATE, HIST_IDX, HIST_PTR = 0x8010D188, 0x8010D178, 0x8010D17C
TMP = '/dev/shm/pmbot/alloclib'
ROOMS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'alloclib', 'rooms')
SHIM_IDS = (1, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 0x18, 0x19, 0x1D, 0x21, 0x22, 0x23, 0x2C, 0x46, 0x49, 0x72, 0x73)
SKIP_SHIMS = (0x34, 0x66, 0x78, 0x79, 0x83)    # ending_decals, tubba_heart_attack, peach_star_beam, chapter_change, star_spirits_energy


def partner_npc(e):
    for n in npcs(e):
        if n['id'] == -4: return n['addr']
    return 0


def effects(e):
    """live effect instances: [slot, inst addr, effectID, numParts, data addr, flags]"""
    out = []
    for i in range(96):
        p = e.u32(FX_INST + 4 * i)
        if p:
            d = e.u32(p + 0xC)
            words = [e.u32(d + 4 * k) for k in range(64)] if 0x80000000 <= d < 0x80800000 else []
            out.append([i, p, e.s32(p + 4), e.s32(p + 8), d, e.u32(p), words])
    return out


def shared(e):
    """loaded effect types: [slot, flags, effectIndex, instanceCounter, freeDelay, graphics]"""
    out = []
    for i in range(15):
        a = FX_SHARED + 0x20 * i
        if e.u32(a): out.append([i, e.u32(a), e.s32(a + 4), e.s32(a + 8), e.s32(a + 0xC), e.u32(a + 0x1C)])
    return out


def snap(e, g):
    p = PLAYER
    m = [round(e.f32(p + 0x28), 4), round(e.f32(p + 0x2C), 4), round(e.f32(p + 0x30), 4), e.u32(p), e.u32(p + 4),
         e.s8(p + 0xB4), e.s8(p + 0xB6), round(e.f32(p + 0x54), 4), e.s16(p + 0xC0), round(e.f32(p + 0x80), 3),
         round(e.f32(p + 0x84), 3), round(e.f32(p + 0xA8), 3)]
    s = {'m': m, 'cam': round(e.f32(CAM + 0x6C), 3), 'mode': e.s16(GAME_MODE)}
    if g:
        s['p'] = [round(e.f32(g + 0x38), 4), round(e.f32(g + 0x3C), 4), round(e.f32(g + 0x40), 4), e.u32(g),
                  round(e.f32(g + 0x18), 3), round(e.f32(g + 0x0C), 3), e.s16(HIST_STATE)]
    return s


class Cap:
    def __init__(self):
        os.makedirs(TMP, exist_ok=True)
        self.e = Emu('pm-jp.z64', os.path.join(TMP, 'd%d' % os.getpid()))
        for a in (MALLOC, MALLOC_TAIL, FREE, REALLOC, LOAD_EFFECT, REMOVE_EFFECT): self.e.bp_add(a)
        # fx_<name> shim entries: ra = the code that spawned the effect.  Every breakpoint slows the debugger core
        # (it scans the list per instruction: 128 breakpoints ~10x slower), so by default only the common world
        # effects (SHIM_IDS); SHIMS=all for 122 of the 127 effects (128 breakpoints max), SHIMS=0 for none.
        self.shims = {}
        mode = os.environ.get('SHIMS', 'common')
        if mode != '0':
            import alloclib_effects as AE
            for fx in AE.load():
                if not fx.get('name') or fx['id'] in SKIP_SHIMS: continue
                if mode == 'all' or fx['id'] in SHIM_IDS:
                    self.e.bp_add(fx['shim']); self.shims[fx['shim']] = fx['id']

    def start(self, state):
        e = self.e
        e.load(state)
        e.dbg_log(1); e.dbg_events()
        self.h0 = Heap.from_emu(e)
        self.sim = Heap(self.h0.n, HEAD_GENERAL, self.h0.next_id)
        self.g = partner_npc(e)
        self.events, self.snaps, self.nstep = [], [snap(e, self.g)], 0
        self.info0 = info(e)
        room = 'a%d_m%d' % tuple(self.info0['where'][:2])
        cp = os.path.join(ROOMS, room + '.coll.json')
        if not os.path.exists(cp):
            os.makedirs(ROOMS, exist_ok=True); dump_collision(e, cp)
        self.info0['room'] = room
        self.info0['heap'] = {'%x' % k: v for k, v in self.h0.n.items()}
        self.info0['next_id'] = self.h0.next_id

    def step(self, b, x, y):
        e = self.e
        e.step(b, x, y, 2)
        k = 0
        for ev in e.dbg_events():
            pc = ev['pc']
            if pc in (MALLOC, MALLOC_TAIL, FREE, REALLOC):
                if ev['a0'] != HEAD_GENERAL:
                    ev['heap'] = 'other'
                else:
                    r = apply_event(self.sim, ev)
                    if r is not None: ev['ret'] = r
            if pc in self.shims: ev['fx'] = self.shims[pc]
            ev['step'] = self.nstep; ev['k'] = k; k += 1
            for f in ('sp', 'frame'): ev.pop(f, None)
            self.events.append(ev)
        self.nstep += 1
        self.snaps.append(snap(e, self.g))

    def run(self, scen, timeout=600):
        self.start(scen['state'])
        cam = scen.get('camyaw', self.info0['camyaw'])
        inputs = S.expand(scen['actions'], cam)
        res = {}
        def go():
            for (b, x, y, w, m) in inputs:
                if w is not None:                   # steer toward the world yaw with the live camera
                    x, y = S.stick(self.e.f32(CAM + 0x6C), w, m)
                self.step(b, x, y)
            res['ok'] = True
        th = threading.Thread(target=go, daemon=True); th.start(); th.join(timeout)
        out = {'scenario': scen, 'camyaw': cam, 'inputs': inputs, 'start': self.info0, 'events': self.events,
               'snaps': self.snaps, 'halted': not res.get('ok')}
        if res.get('ok'):
            out['end_effects'] = effects(self.e)
            out['heap_check'] = self.sim.diff(Heap.from_emu(self.e))
        return out


def info(e):
    g = partner_npc(e)
    m = snap(e, 0)['m'] + [e.f32(PLAYER + 0xA8)]
    out = {'where': where(e), 'partner': e.s8(PLAYER_DATA + 0x12), 'camyaw': e.f32(CAM + 0x6C),
           'effects': effects(e), 'shared': shared(e), 'mario': m, 'mode': e.s16(GAME_MODE),
           'dust_counter': e.s16(0x80109618), 'npc_dust_counter': e.s16(0x80077BE4), 'npc_land_angle': e.f32(0x80077BE0),
           'cam_mtx': [e.f32(CAM + 0xD4 + 4 * k) for k in range(16)], 'partner_npc': g, 'entities': entities(e),
           'evts': evts(e)}
    if g:
        out['g'] = [e.f32(g + o) for o in (0x38, 0x3C, 0x40, 0x0C, 0x18, 0x1C, 0x14)] + [e.u32(g), e.s16(g + 0x84), e.s16(g + 0x86)] + \
                   [e.f32(g + o) for o in (0x60, 0x64, 0x68, 0x10)] + [e.s16(g + 0x8E)]
        out['v'] = [e.s32(HIST_IDX), e.s32(HIST_PTR), e.f32(0x8010D180), e.s32(0x8010D184), e.s16(HIST_STATE),
                    e.s16(0x8010D18A), e.s16(0x80077BE4), e.f32(0x80077BE0)]
        out['ring'] = [[e.s8(0x8010CEF8 + 16 * i)] + [e.f32(0x8010CEF8 + 16 * i + 4 + 4 * k) for k in range(3)] for i in range(40)]
        out['partner_size'] = [e.s16(g + 0xA6), e.s16(g + 0xA8)]
    return out


def evts(e):
    """live general-heap blocks of length 0x170 (Evt, start_script malloc 0x168): [addr, first 0x40 bytes as u32
    words] -- word 2 = ptrNextLine, word 3 = ptrReadPos (tells map / partner / entity scripts apart)"""
    out = []
    a = HEAD_GENERAL
    for _ in range(4000):
        nxt, ln, al = e.u32(a), e.u32(a + 4), e.u16(a + 8)
        if al and ln == 0x170: out.append([a + 0x10, [e.u32(a + 0x10 + 4 * k) for k in range(16)]])
        if not nxt: break
        a = nxt
    return out


def entities(e):
    """world entities: [index, type, flags, aabb(x, y, z), pos(x, y, z), rot(x, y, z), effectiveSize]"""
    out = []
    for i in range(30):
        p = e.u32(0x801563C0 + 4 * i)
        if not (0x80000000 <= p < 0x80800000): continue
        out.append([i, e.u8(p + 0xA), e.u32(p), [e.s16(p + 0xC), e.s16(p + 0xE), e.s16(p + 0x10)],
                    [e.f32(p + 0x48 + 4 * k) for k in range(3)], [e.f32(p + 0x60 + 4 * k) for k in range(3)],
                    e.f32(p + 0xB0)])
    return out


def dump_collision(e, path):
    from apglib_trace import read_collision
    json.dump({'colliders': read_collision(e)}, open(path, 'w'))


if __name__ == '__main__':
    if sys.argv[1] == '--info':                 # --info STATE... : start info -> data/alloclib/rooms/<state>.info.json
        c = Cap()
        for st in sys.argv[2:]:
            c.start(st)
            c.info0['state'] = st
            op = os.path.join(ROOMS, os.path.basename(st).rsplit('.', 1)[0] + '.info.json')
            json.dump(c.info0, open(op, 'w'))
            print(op, c.info0['where'], 'partner', c.info0['partner'], 'entities', len(c.info0['entities']))
        sys.exit()
    if sys.argv[1] == '--batch':              # --batch SCENARIOS.json OUTDIR : {name: scenario}; skips existing outputs
        scens = json.load(open(sys.argv[2])); od = sys.argv[3]; os.makedirs(od, exist_ok=True)
        c = Cap()
        for name, scen in scens.items():
            op = os.path.join(od, name + '.json')
            if os.path.exists(op): continue
            out = c.run(scen)
            json.dump(out, open(op, 'w'))
            print(name, 'steps', c.nstep, 'events', len(out['events']), 'halted', out['halted'], 'heap_check',
                  out.get('heap_check'), flush=True)
            if out['halted']: os._exit(3)
        sys.exit()
    scen = json.load(open(sys.argv[1]))
    c = Cap()
    out = c.run(scen)
    json.dump(out, open(sys.argv[2], 'w'))
    print('steps', c.nstep, 'events', len(out['events']), 'halted', out['halted'], 'heap_check', out.get('heap_check'))
    if out['halted']: os._exit(3)
