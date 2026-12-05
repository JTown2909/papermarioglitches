"""alloclib event engine: turns modelled game events (effect spawns, scripts, templates) into the exact general-heap
calls, in the game's order, on the exact allocator (heapsim.Heap).

Frame (step) order (main_loop.c step_game_loop, state_world.c):
  update_workers/triggers -> 'scripts' (update_scripts: partner follow code, map/entity scripts, script ends)
  -> update_messages -> update_hud_elements -> step_game_mode = state_step_world: update_encounters,
  update_npcs, 'player' (update_player: Mario's actions, surface effects, hammer), update_item_entities,
  'effects' (update_effects: every instance's update in slot order -> removals; then the graphics-free pass)
  -> 'entities' (update_entities) -> render ('render': transient buffers, imgfx cache).
The engine is told, per step and phase, what spawns; it does the effect bookkeeping exactly like effects.c:
  gEffectInstances[96] (lowest free slot), gEffectSharedData[15] (first free slot; flags LOADED/CAN_FREE,
  freeDelay 3), load_effect -> graphics malloc on first use, instance malloc 0x14, data malloc, removal after a
  number of updates (data then instance), graphics freed 4 updates after the type's last update."""
from heapsim import Heap, HEAD_GENERAL
import alloclib_effects as AE

LOADED, CAN_FREE = 1, 2

# Updates an instance gets until its update removes it ("U"), for the spawn arguments used by world code.
# Instances created before update_effects in their step get their first update in that step (removal at s+U-1);
# created after it (update_entities) -> first update at s+1 (removal at s+U).
def updates_for(name, args):
    a0 = args[0] if args else 0
    if name == 'walking_dust': return 17 if a0 == 2 else 15
    if name == 'landing_dust': return {0: 15, 1: 17, 2: 129, 3: 65}.get(a0, 15)
    if name == 'smoke_impact': return int(args[7]) + 1 if len(args) > 7 else 13
    if name == 'stars_shimmer': return int(args[7]) + 1 if len(args) > 7 else 21
    return None


# remaining updates of an instance alive in the start state, from its data words (u32 list)
def remaining_from_data(name, words, nparts):
    try:
        if name == 'walking_dust':
            t = words[27]          # unk_6C table select
            return (16 if t else 14) - words[28] + 1
        if name == 'landing_dust':
            L = {0: 14, 1: 16, 2: 128, 3: 64}.get(words[14], 14)
            return L - words[15] + 1
        if name == 'smoke_impact':
            return _s32(words[9]) + 1
        if name == 'stars_shimmer':
            return _s32(words[9]) + 1
    except IndexError:
        return None
    return None


def _s32(v):
    return v - (1 << 32) if v & 0x80000000 else v


class Engine:
    def __init__(self, start):
        """start = alloclib_cap info (heap, next_id, effects, shared)"""
        nodes = {int(k, 16): v for k, v in start['heap'].items()}
        self.h = Heap(nodes, HEAD_GENERAL, start['next_id'])
        self.log = []                         # (step, phase, op, size/addr, tag, result addr)
        self.step_no = 0
        self.phase = 'pre'
        self.slots = [None] * 96
        self.shared = [None] * 15
        self.warn = []
        fx = AE.load()
        for sl in start.get('shared', []):
            i, flags, idx, cnt, delay, gfx = sl
            self.shared[i] = {'flags': flags, 'id': idx, 'delay': delay, 'gfx': gfx or None}
        for e in start.get('effects', []):
            i, inst, eid, nparts, data, flags = e[:6]
            words = e[6] if len(e) > 6 else []
            name = fx[eid].get('name')
            rem = remaining_from_data(name, words, nparts)
            if rem is None:
                self.warn.append('start effect %s (slot %d) has an unknown lifetime: kept alive' % (name, i))
            self.slots[i] = {'id': eid, 'inst': inst, 'data': data, 'left': rem, 'tag': 'start:%s' % name}

    # ---- raw heap ops ----
    def malloc(self, size, tag):
        a = self.h.malloc(size)
        self.log.append((self.step_no, self.phase, 'malloc', size, tag, a))
        if not a: self.warn.append('step %d: malloc 0x%X (%s) -> NULL' % (self.step_no, size, tag))
        return a

    def free(self, addr, tag):
        self.h.free(addr)
        self.log.append((self.step_no, self.phase, 'free', addr, tag, None))

    # ---- effects ----
    def load_effect(self, eid):
        for s in self.shared:
            if s and s['flags'] & LOADED and s['id'] == eid:
                s['flags'] = LOADED
                return
        i = next(k for k in range(15) if not (self.shared[k] and self.shared[k]['flags'] & LOADED))
        g = AE.gfx_size(eid)
        name = AE.load()[eid]['name']
        a = self.malloc(g, 'gfx:%s' % name) if g else None
        self.shared[i] = {'flags': LOADED, 'id': eid, 'delay': 0, 'gfx': a}

    def spawn(self, eid, nparts, updates, args=(), tag=None, data_size=None):
        """fx_<name>(args): returns the slot.  updates = None -> lives until remove_slot()"""
        name = AE.load()[eid]['name']
        self.load_effect(eid)
        i = next(k for k in range(96) if self.slots[k] is None)
        inst = self.malloc(0x14, 'fx:%s' % name)
        ds = data_size if data_size is not None else AE.data_size(eid, nparts)
        data = self.malloc(ds, 'fxdata:%s' % name) if ds else 0
        self.slots[i] = {'id': eid, 'inst': inst, 'data': data, 'left': updates, 'tag': tag or name}
        return i

    def spawn_named(self, name, args, nparts=None, tag=None):
        e = AE.by_name(name)
        if nparts is None: nparts = 1
        return self.spawn(e['id'], nparts, updates_for(name, list(args)), args, tag)

    def remove_slot(self, i):
        s = self.slots[i]
        if s['data']: self.free(s['data'], 'fxdata:%s' % s['tag'])
        self.free(s['inst'], 'fx:%s' % s['tag'])
        self.slots[i] = None

    def update_effects(self):
        self.phase = 'effects'
        for s in self.shared:
            if s and s['flags'] & LOADED and not (s['flags'] & CAN_FREE):
                s['flags'] |= CAN_FREE; s['delay'] = 3
        for i in range(96):
            s = self.slots[i]
            if s is None: continue
            sh = next((x for x in self.shared if x and x['flags'] & LOADED and x['id'] == s['id']), None)
            if sh: sh['flags'] &= ~CAN_FREE
            if s['left'] is not None:
                s['left'] -= 1
                if s['left'] <= 0: self.remove_slot(i)
        for s in self.shared:
            if s and s['flags'] & LOADED and s['flags'] & CAN_FREE:
                if s['delay']: s['delay'] -= 1
                else:
                    if s['gfx']: self.free(s['gfx'], 'gfx:%s' % AE.load()[s['id']]['name'])
                    s['gfx'] = None; s['flags'] = 0

    def begin_step(self, n):
        self.step_no = n
        self.phase = 'pre'
