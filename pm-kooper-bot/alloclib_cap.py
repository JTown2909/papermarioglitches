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


def partner_npc(e):
    for n in npcs(e):
        if n['id'] == -4: return n['addr']
    return 0


def effects(e):
    """live effect instances: [slot, inst addr, effectID, numParts, data addr, flags]"""
    out = []
    for i in range(96):
        p = e.u32(FX_INST + 4 * i)
        if p: out.append([i, p, e.s32(p + 4), e.s32(p + 8), e.u32(p + 0xC), e.u32(p)])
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
         round(e.f32(p + 0x84), 3)]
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

    def start(self, state):
        e = self.e
        e.load(state)
        e.dbg_log(1); e.dbg_events()
        self.h0 = Heap.from_emu(e)
        self.sim = Heap(self.h0.n, HEAD_GENERAL, self.h0.next_id)
        self.g = partner_npc(e)
        self.events, self.snaps, self.nstep = [], [snap(e, self.g)], 0
        self.info0 = info(e)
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
            for (b, x, y) in inputs: self.step(b, x, y)
            res['ok'] = True
        th = threading.Thread(target=go, daemon=True); th.start(); th.join(timeout)
        out = {'scenario': scen, 'camyaw': cam, 'inputs': inputs, 'start': self.info0, 'events': self.events,
               'snaps': self.snaps, 'halted': not res.get('ok')}
        if res.get('ok'):
            out['end_effects'] = effects(self.e)
            out['heap_check'] = self.sim.diff(Heap.from_emu(self.e))
        return out


def info(e):
    return {'where': where(e), 'partner': e.s8(PLAYER_DATA + 0x12), 'camyaw': round(e.f32(CAM + 0x6C), 3),
            'effects': effects(e), 'shared': shared(e), 'mario': snap(e, 0)['m'], 'mode': e.s16(GAME_MODE)}


if __name__ == '__main__':
    if sys.argv[1] == '--info':
        c = Cap(); c.e.load(sys.argv[2]); c.e.step(0, 0, 0, 2)
        print(json.dumps(info(c.e)))
        sys.exit()
    scen = json.load(open(sys.argv[1]))
    c = Cap()
    out = c.run(scen)
    json.dump(out, open(sys.argv[2], 'w'))
    print('steps', c.nstep, 'events', len(out['events']), 'halted', out['halted'], 'heap_check', out.get('heap_check'))
    if out['halted']: os._exit(3)
