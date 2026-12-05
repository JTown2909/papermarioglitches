"""Shared model for every heap that uses the game's one allocator (src/43F0.c _heap_create / _heap_malloc /
_heap_malloc_tail / _heap_free / _heap_realloc), JP addresses.

Heaps (head = the HeapNode list head passed in a0; all four use the same allocator):
  general    0x802FB800  0x54000  general_heap_*, and heap_malloc/heap_free in the world context (effects always)
  battle     0x803DA800  0x25800  heap_malloc/heap_free and collision_heap_* outside the world context
  collision  0x80268000  0x18000  collision_heap_malloc/free in the world context
  sprite     0x8034F800  0x40000  sprite rasters/anims/component lists, imgfx vertex buffers (direct _heap_* calls)
Not this allocator (separate regions, cannot touch the four heaps; see notes_heapall.md):
  audio heap (nuAuHeap, alHeapAlloc: bump allocator, init only, never freed), world/battle entity data
  (gEntityHeapBase/Bottom stack, PANIC when full), TextureHeap (bump pointer, reset per map), fixed-size arrays
  (gEffectInstances[96], gEffectSharedData[15], ...).

Exact rules beyond heapsim.Heap:
  * a free whose block lies in another heap than the head passed (battle heap_free on a general block, caller
    0x8014A20C): the node is freed and merged with the next node only (the previous-node walk runs over the other
    list and never meets it). Generic for any pair of heaps.
  * _heap_realloc that has to move calls _heap_malloc + _heap_free itself (those hit their own breakpoints), so the
    realloc event itself is a no-op then (fbheap_sim.BHeap).
  * _heap_create(addr, size) resets that heap to one free node of size - 0x10 (after aligning addr).
"""
import json, os, bisect
from heapsim import Heap, align16, MALLOC, MALLOC_TAIL, FREE, REALLOC
from fbheap_sim import BHeap

HERE = os.path.dirname(os.path.abspath(__file__))
CREATE = 0x80028FF0
HEAP_FNS = (CREATE, MALLOC, MALLOC_TAIL, FREE, REALLOC)
NEXT_ID = 0x80074250
HEAPS = {0x802FB800: ('general', 0x54000), 0x803DA800: ('battle', 0x25800),
         0x80268000: ('collision', 0x18000), 0x8034F800: ('sprite', 0x40000)}
HEAD = {v[0]: k for k, v in HEAPS.items()}
# src/heap.c wrappers (JP): entry breakpoints on the forwarding ones give the real caller in their ra
WRAPPERS = {0x8002ABE8: 'general_heap_malloc', 0x8002AC10: 'general_heap_malloc_tail', 0x8002AC38: 'general_heap_free',
            0x8002ACA4: 'heap_malloc', 0x8002ACEC: 'heap_free', 0x8002AD70: 'collision_heap_malloc',
            0x8002ADB4: 'collision_heap_free'}
WRAP_LO, WRAP_HI = 0x8002ABC0, 0x8002ADF8         # general_heap_create .. collision_heap_free (incl. creates)
REALLOC_LO, REALLOC_HI = 0x80029284, 0x80029380
CREATE_EFFECT, REMOVE_EFFECT = 0x80059F6C, 0x8005A100
EFFECT_INSTANCES, EFFECT_SHARED = 0x800B4378, 0x800A1E10
# separate allocators, read every step (JP symbols)
W_ENTITY_LOADED, B_ENTITY_LOADED = 0x8015669C, 0x801566A0   # words; world PANIC above 0x5FFC words
TEXTURE_HEAP_BASE_PTR, TEXTURE_HEAP_POS = 0x801507F8, 0x801583A8
GAME_MODE, GAME_STATUS_PTR = 0x8009E700, 0x8007417C
KIND = {CREATE: 'c', MALLOC: 'm', MALLOC_TAIL: 't', FREE: 'f', REALLOC: 'r'}

_T = None


def tables():
    global _T
    if _T is None:
        _T = json.load(open(os.path.join(HERE, 'data', 'heapall', 'tables.json')))
        _T['_fa'] = sorted((int(k, 16), v) for k, v in _T['funcs'].items())
        _T['_fk'] = [a for a, v in _T['_fa']]
        _T['_ov'] = sorted((int(k, 16), v) for k, v in _T['effect_overlays'].items())
    return _T


# known JP code addresses that the symbol file does not name (from earlier captures and notes)
EXTRA_NAMES = {0x80059FC8: 'create_effect_instance', 0x8005A320: 'load_effect', 0x80059B64: 'update_effects(gfx free)',
               0x8014A20C: 'battle_hud(cross free)', 0x8012B7B4: 'draw_msg(tmp 0x400)', 0x8012B24C: 'get_msg_properties(tmp 0x400)'}


# JP function starts identified by hand (decomp source matched to the call site); the symbol file lacks them
FUNC_ALIASES = {0x801461B0: 'hud_element_clear_cache'}


def alias(nm):
    """replace func_XXXXXXXX of a known function in a stored name"""
    if nm.startswith('func_'):
        try:
            a = int(nm[5:13], 16)
        except ValueError:
            return nm
        if a in FUNC_ALIASES: return FUNC_ALIASES[a] + nm[13:]
    return nm


def name(addr):
    """function name for a code address: JP symbol + offset, effect overlay name, or a region label"""
    if not addr: return '-'
    if addr in EXTRA_NAMES: return EXTRA_NAMES[addr]
    if 0xE0000000 <= addr < 0xE0200000:
        t = tables()
        i = bisect.bisect_right([a for a, v in t['_ov']], addr) - 1
        return 'fx:%s' % t['_ov'][i][1] if i >= 0 and addr - t['_ov'][i][0] < 0x2000 else 'fx@%x' % addr
    if 0x80240000 <= addr < 0x80270000: return 'map_overlay@%x' % addr
    if 0x80200000 <= addr < 0x80240000 and not (0x80200000 <= addr < 0x80210000): pass
    t = tables()
    i = bisect.bisect_right(t['_fk'], addr) - 1
    if i >= 0 and addr - t['_fa'][i][0] < 0x1000:
        return '%s+0x%x' % (t['_fa'][i][1], addr - t['_fa'][i][0])
    if 0x8021B000 <= addr < 0x80240000 and addr >= 0x80218000: return 'battle_area@%x' % addr
    return '%08x' % addr


def func_start(e, addr, maxback=0x6000):
    """start of the function containing a code address, found in RAM: the first non-nop word after the nearest
    preceding 'jr ra' (+ delay slot) that is an 'addiu sp,sp,-N' (or the word itself for leaf functions)"""
    a = addr & ~3
    lo = a - maxback
    p = a - 8
    while p > lo:
        if e.u32(p) == 0x03E00008:
            q = p + 8
            while q < a and e.u32(q) == 0: q += 4
            for k in range(4):              # the frame setup may be scheduled after a lui or two
                w = e.u32(q + 4 * k)
                if (w >> 16) == 0x27BD and (w & 0x8000): return q
        p -= 4
    return None


def name_e(e, addr, where=None):
    """name using the live RAM: functions in static code are named by their detected start (symbol if the decomp
    names it, else func_XXXXXXXX), so the offset is always within the right function"""
    if not addr: return '-'
    if addr in EXTRA_NAMES: return EXTRA_NAMES[addr]
    if 0xE0000000 <= addr < 0xE0200000: return name(addr)
    st = func_start(e, addr)
    if st is None: return name(addr)
    t = tables()
    i = bisect.bisect_right(t['_fk'], addr) - 1
    if i >= 0 and st < t['_fa'][i][0] <= addr:
        st = t['_fa'][i][0]                      # a named symbol inside the detected range wins
    fn = t['funcs'].get('%08x' % st) or FUNC_ALIASES.get(st)
    if 0x80240000 <= addr < 0x80270000:
        base = 'map%s:func_%08x' % (('[%d,%d]' % tuple(where[:2])) if where else '', st)
    elif 0x80218000 <= addr < 0x80240000 and not fn:
        base = 'battle_ovl:func_%08x' % st
    else:
        base = fn or 'func_%08x' % st
    return '%s+0x%x' % (base, addr - st)


def walk_live(e, head, size):
    """live node list of one heap as {node: [next, len, alloc, id]}, or None if the list is not a well-formed heap
    (contiguous nodes inside [head, head+size), as the allocator always leaves them)"""
    nodes = {}
    a = head
    end = head + size
    for i in range(20000):
        nxt, ln, al, mid = e.u32(a), e.u32(a + 4), e.u16(a + 8), e.u16(a + 0xA)
        if al > 1: return None
        nodes[a] = [nxt, ln, al, mid]
        if nxt == 0:
            return nodes if a + 0x10 + ln <= end + 0x10 else None
        if nxt != a + 0x10 + ln or nxt >= end: return None
        a = nxt
    return None


def heap_stats(h):
    if h is None: return None
    w = list(h.walk())
    fr = [ln for a, nxt, ln, al, mid in w if not al]
    return {'used': sum(ln + 0x10 for a, nxt, ln, al, mid in w if al), 'free': sum(fr),
            'largest_free': max(fr, default=0), 'nodes': len(w), 'nalloc': sum(1 for x in w if x[3])}


class SimHeap(BHeap):
    def copy(self):
        h = SimHeap(self.n, self.head, self.next_id)
        return h

    def free_cross(self, node):
        """free of a node of this heap through another heap's head: merge with next only"""
        if not self.n[node][2]: return 1
        nxt, cur_len = self.n[node][0], self.n[node][1]
        if nxt and not self.n[nxt][2]:
            cur_len += self.n[nxt][1] + 0x10
            dead = nxt; nxt = self.n[nxt][0]; del self.n[dead]
        self.n[node] = [nxt, cur_len, 0, self.n[node][3]]
        return 0


def fresh_heap(head, size, next_id=0):
    h0 = align16(head)
    size -= h0 - head
    return SimHeap({h0: [0, size - 0x10, 0, 0]}, h0, next_id)


class AllHeaps:
    """one simulator per heap head; apply(ev) routes an allocator breakpoint event by a0"""
    def __init__(self, nodes_by_head=None, next_id=0):
        self.h = {}
        for hd, (nm, sz) in HEAPS.items():
            nd = (nodes_by_head or {}).get(hd)
            self.h[hd] = SimHeap(nd, hd, next_id) if nd else None
        self.notes = []

    @classmethod
    def from_emu(cls, e):
        nid = e.u32(NEXT_ID) & 0xFFFF
        return cls({hd: walk_live(e, hd, sz) for hd, (nm, sz) in HEAPS.items()}, nid)

    def copy(self):
        c = AllHeaps.__new__(AllHeaps)
        c.h = {k: (v.copy() if v else None) for k, v in self.h.items()}
        c.notes = []
        return c

    def owner_heap(self, node):
        for hd, h in self.h.items():
            if h is not None and node in h.n: return hd
        return None

    def apply(self, ev):
        """returns (result, info): result = malloc address (0 = NULL) / free status; info = '' or a note
        ('cross:<heap>', 'badfree', 'unknown-heap', 'realloc-move')"""
        pc, hd = ev['pc'], ev['a0']
        if pc == CREATE:
            if hd in HEAPS:
                self.h[hd] = fresh_heap(hd, ev['a1'])
                return hd, 'create'
            return None, 'unknown-heap'
        h = self.h.get(hd)
        if h is None:
            return None, 'unknown-heap'
        if pc == MALLOC: return h.malloc(ev['a1'], ev), ''
        if pc == MALLOC_TAIL: return h.malloc_tail(ev['a1'], ev), ''
        if pc == FREE:
            a = ev['a1']
            if not a: return 1, ''
            node = a - 0x10
            if node in h.n:
                return h.free(a), ''
            oh = self.owner_heap(node)
            if oh is not None:
                return self.h[oh].free_cross(node), 'cross:%s' % HEAPS[oh][0]
            return None, 'badfree'
        if pc == REALLOC:
            node = ev['a1'] - 0x10
            if node not in h.n: return None, 'badfree'
            r = h.realloc(ev['a1'], ev['a2'], ev)
            return r, ('realloc-move' if r is None else '')
        return None, '?'

    def check(self, e):
        """{head: diff} against the live heaps; diff = list of (node, sim, live) or 'invalid-live' / 'untracked'"""
        out = {}
        for hd, (nm, sz) in HEAPS.items():
            live = walk_live(e, hd, sz)
            sim = self.h[hd]
            if live is None and sim is None: continue
            if live is None: out[hd] = 'invalid-live'; continue
            if sim is None: out[hd] = 'untracked'; continue
            a = {k: tuple(v[:3]) for k, v in sim.n.items()}
            b = {k: tuple(v[:3]) for k, v in live.items()}
            if a != b:
                out[hd] = [('%x' % k, a.get(k), b.get(k)) for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)]
        return out

    def resync(self, e, hd):
        nd = walk_live(e, hd, HEAPS[hd][1])
        self.h[hd] = SimHeap(nd, hd, e.u32(NEXT_ID) & 0xFFFF) if nd else None

    def stats(self):
        return {HEAPS[hd][0]: heap_stats(h) for hd, h in self.h.items()}


class CallerTracker:
    """real caller of each allocator call: wrapper entry breakpoints record the outermost wrapper's ra"""
    def __init__(self):
        self.outer = None

    def feed(self, ev):
        """returns None for wrapper events (consumed), else the caller address for an allocator event"""
        pc, ra = ev['pc'], ev['ra']
        if pc in WRAPPERS:
            if not (WRAP_LO <= ra < WRAP_HI): self.outer = ra
            return None
        if WRAP_LO <= ra < WRAP_HI:
            who = self.outer if self.outer else ev.get('caller', 0)
        else:
            who = ra
        if not (REALLOC_LO <= ra < REALLOC_HI): self.outer = None
        return who


def effect_slots(e):
    out = []
    for i in range(96):
        p = e.u32(EFFECT_INSTANCES + 4 * i)
        if p: out.append((i, e.s32(p + 4), p))
    return out


def separate_allocators(e):
    """usage of the allocators that are not _heap_*: entity data stacks, texture heap, effect slots"""
    tb = e.u32(TEXTURE_HEAP_BASE_PTR)
    return {'entity_world_bytes': e.s32(W_ENTITY_LOADED) * 4, 'entity_battle_bytes': e.s32(B_ENTITY_LOADED) * 4,
            'texture_heap_bytes': (e.u32(TEXTURE_HEAP_POS) - tb) if tb else None,
            'effect_slots': sum(1 for i in range(96) if e.u32(EFFECT_INSTANCES + 4 * i)),
            'effect_shared_loaded': sum(1 for i in range(15) if e.u32(EFFECT_SHARED + 0x20 * i) & 1)}


def find_audio_heap(e):
    """nuAuHeap (ALHeap {base, cur, len, count}): search RAM for len == AUDIO_HEAP_SIZE (0x56000) with sane pointers"""
    for a in range(0x80070000, 0x80200000, 4):
        if e.u32(a + 8) == 0x56000:
            base, cur = e.u32(a), e.u32(a + 4)
            if 0x80000000 <= base < 0x80800000 and base <= cur <= base + 0x56000 and not base & 0xF:
                return a
    return None
