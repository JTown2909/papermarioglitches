"""Battle-time heap model (JP): heapsim.Heap for both heaps live in a battle, fed from one ordered breakpoint log.

In battle (decomp src/heap.c, src/effects.c):
- heap_malloc / heap_free / collision_heap_* go to the battle heap: _heap_*(&heap_battleHead) (0x803DA800, 0x25800 bytes);
  scripts (Evt), actor/part data, battle collision etc. live there;
- effects ALWAYS use the general heap (general_heap_malloc, heap_generalHead 0x802FB800), in battle too:
  create_effect_instance mallocs the 0x14 EffectInstance, the effect's *_main mallocs its data block (numParts * part size),
  effect graphics (load_effect) are malloc'd there too; remove_effect frees data then instance.
- gEffectInstances[96] at 0x800B4378 (JP, read from remove_effect's code), gEffectSharedData[15] at 0x800A1E10.
  create_effect_instance 0x80059F6C (JP), remove_effect 0x8005A100.
  A full slot array or a failed malloc is an ASSERT (crash), never a silent skip.

This module does not edit heapsim.py. BHeap only changes realloc: when the block must move, the game calls
_heap_malloc and _heap_free itself, and those calls hit their own breakpoints, so the realloc event is a no-op here."""
from heapsim import Heap, align16, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL

HEAD_BATTLE = 0x803DA800
BATTLE_HEAP_SIZE = 0x25800
NEXT_ID = 0x80074250
EFFECT_INSTANCES = 0x800B4378
EFFECT_SHARED = 0x800A1E10
CREATE_EFFECT = 0x80059F6C
REMOVE_EFFECT = 0x8005A100
HEAP_FNS = (MALLOC, MALLOC_TAIL, FREE, REALLOC)


class BHeap(Heap):
    def realloc(self, addr, new_size, ev=None):
        cur = addr - 0x10
        if cur not in self.n or not self.n[cur][2]: return 0
        ns = align16(new_size)
        nxt, nlen = self.n[cur][0], self.n[cur][1]
        if nxt and not self.n[nxt][2]: nlen += 0x10 + self.n[nxt][1]
        if nlen < ns: return None                       # moves: the inner malloc/free events follow
        return Heap.realloc(self, addr, new_size, ev)

    def used(self):
        return sum(ln + 0x10 for a, nxt, ln, al, mid in self.walk() if al)

    def largest_free(self):
        return max([ln for a, nxt, ln, al, mid in self.walk() if not al] or [0])


class Heaps:
    """both heaps, simulated from a live start; apply(ev) routes by a0 (the HeapNode* head argument)"""
    def __init__(self, e):
        self.h = {HEAD_GENERAL: BHeap.from_emu(e, HEAD_GENERAL, NEXT_ID), HEAD_BATTLE: BHeap.from_emu(e, HEAD_BATTLE, NEXT_ID)}
        self.other = 0                                   # heap calls on any other head (none expected)
        self.cross = []                                  # frees whose block lies in the other heap (see cross_free)

    def apply(self, ev):
        h = self.h.get(ev['a0'])
        if h is None:
            self.other += 1; return None
        pc = ev['pc']
        if pc == MALLOC: return h.malloc(ev['a1'], ev)
        if pc == MALLOC_TAIL: return h.malloc_tail(ev['a1'], ev)
        if pc == FREE:
            node = ev['a1'] - 0x10
            if ev['a1'] and node not in h.n:
                for hd2, h2 in self.h.items():
                    if h2 is not h and node in h2.n:
                        self.cross.append(ev); cross_free(h2, node, h); return None
            h.free(ev['a1']); return None
        if pc == REALLOC: return h.realloc(ev['a1'], ev['a2'], ev)

    def check(self, e):
        """{head: diff list} against the live heaps (empty lists = exact)"""
        return {hd: h.diff(Heap.from_emu(e, hd, NEXT_ID)) for hd, h in self.h.items()}

    def resync(self, e, hd):
        self.h[hd] = BHeap.from_emu(e, hd, NEXT_ID)


def cross_free(h2, node, h):
    """_heap_free(head of h, block that lives in h2): the game frees the node itself and merges it with the next node
    when that one is free; the previous-node walk starts at h's head and never meets the node (the battle heap lies
    above the general heap, so the walk stops at once), so there is no merge with the previous node."""
    if not h2.n[node][2]: return 1
    nxt, cur_len = h2.n[node][0], h2.n[node][1]
    if nxt and not h2.n[nxt][2]:
        cur_len += h2.n[nxt][1] + 0x10
        dead = nxt; nxt = h2.n[nxt][0]; del h2.n[dead]
    h2.n[node] = [nxt, cur_len, 0, h2.n[node][3]]
    return 0


def effect_slots(e):
    """[(slot, effectID, flags, numParts, data)] for the non-null gEffectInstances entries"""
    out = []
    for i in range(96):
        p = e.u32(EFFECT_INSTANCES + 4 * i)
        if p: out.append((i, e.s32(p + 4), e.u32(p), e.s32(p + 8), e.u32(p + 0xC)))
    return out
