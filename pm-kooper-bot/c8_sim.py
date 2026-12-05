"""Chapter 8 room runner: load a room state, set gRandSeed (DIAGNOSTIC: stands in for the run's unknown RNG), play an
input program and report how it ends (exit = the next map loads, enc = a battle starts, time = neither).
A program is a list of (buttons, stick_x, stick_y, frames) steps in game frames (one step = 2 rendered frames).
Buttons: A 0x80, B 0x40, Z 0x20 (spin)."""
import os, sys, json
sys.path.insert(0, os.environ.get("BOT1", "/tmp/claude-0/pm/bot1"))
from emu import *
from pm import *
SEED, SEED2 = 0x800743F0, 0x8007413C
A, B, Z = 0x80, 0x40, 0x20

class Room:
    def __init__(self, state, tmp=None):
        self.e = Emu('pm-jp.z64', tmp or '/dev/shm/c8/sim%d' % os.getpid())
        self.state = state
    def state_tmp(self):
        return '/dev/shm/c8/base%d.st' % os.getpid()
    def run(self, prog, seed=None, maxf=900, trace=False, load=True, pre=0, park=False):
        e = self.e
        if load: e.load(self.state)
        if seed is not None: e.w32(SEED, seed & 0xffffffff); e.w32(SEED2, seed & 0xffffffff)    # DIAGNOSTIC (setup only)
        m0 = where(e)[1]; f = 0; tr = []
        steps = [(0, 0, 0, pre)] + list(prog)
        def tick(b, x, y):
            nonlocal f
            if park:      # DIAGNOSTIC (geometry checks only): every enemy NPC parked at y -1000
                for n in npcs(e):
                    if n['id'] >= 0 and n['y'] > -900: e.wf32(n['addr'] + 0x3C, -1000.0)
            e.step(b, x, y, 2); f += 1
            gm = e.s16(GAME_MODE)
            if trace and f % 1 == 0:
                p = player(e); tr.append((f, round(p['x'], 2), round(p['z'], 2), p['action']))
            if gm == 8: return 'enc'
            if gm in (5, 7) or where(e)[1] != m0: return 'exit'
            return None
        for b, x, y, n in steps:
            for i in range(n):
                r = tick(b if i == 0 else (b & ~Z), x, y)
                if r: return r, f, tr
        while f < maxf:
            r = tick(0, 0, 0)
            if r: return r, f, tr
        return 'time', f, tr
if __name__ == '__main__':
    r = Room(sys.argv[1]); prog = json.loads(sys.argv[2]); seeds = [int(s, 0) for s in sys.argv[3].split(',')]
    for s in seeds:
        out, f, tr = r.run(prog, s, trace=True)
        print(hex(s), out, f, tr[-1] if tr else None)
