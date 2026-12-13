"""Spike route timing helpers (run from bot1/, PYTHONPATH=.). Each step logs gBattleState, Spike HP, Mario HP / FP and partner."""
import os
from emu import *
from pm import *
from btl import bstate, BSTATUS
from rngsim import SEED, SEED2
U, Dn, L_, R_ = 70, -70, -70, 70
PD = PLAYER_DATA
class SP:
    def __init__(self):
        self.e = Emu('pm-jp.z64', '/dev/shm/pmbot/spl%d' % os.getpid())
        for i in range(60): self.e.step(0, 0, 0, 2)
    def load(self, st, seed=None):
        e = self.e; e.load(st); e.step(0, 0, 0, 2)
        if seed is not None: e.w32(SEED, seed); e.w32(SEED2, seed)     # DIAGNOSTIC: the seed at the start of a measured run
        self.f = 0; self.ev = []; self.last = None
    def hp(self):
        a = self.e.u32(BSTATUS + 0xE0); return self.e.s8(a + 0x1B8) if a else None
    def snap(self): e = self.e; return (bstate(e), self.hp(), e.s8(PD + 2), e.s8(PD + 5), e.s8(PD + 0x12))
    def step(self, b=0, x=0, y=0):
        self.e.step(b, x, y, 2); self.f += 1; s = self.snap()
        if s != self.last: self.ev.append((self.f,) + s); self.last = s
        return s
    def idle(self, n, b=0):
        for i in range(n): self.step(b)
    def seq(self, items):
        for (b, x, y, n) in items: self.step(b, x, y); self.idle(n - 1)
def mv(k, ax='y'):
    if ax == 'y': return [(0, 0, Dn if k > 0 else U, 10)] * abs(k)
    return [(0, R_ if k > 0 else L_, 0, 10)] * abs(k)
