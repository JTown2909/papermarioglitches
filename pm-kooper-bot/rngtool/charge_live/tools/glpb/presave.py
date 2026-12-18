"""DIAGNOSTIC: run a scene (B held, A every 6 frames on messages) until message MSG opens; save the state 2 frames before. usage: presave.py STATE MSGHEX OUT  env STICK"""
import sys, os
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
e = Emu('pm-jp.z64', '/dev/shm/pmbot/ps%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load(sys.argv[1]); e.step(0, 0, 0, 2)
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518; MSG = int(sys.argv[2], 16)
sx, sy = [int(v) for v in os.environ.get('STICK', '0,0').split(',')]
for k in range(3000):
    m = [(e.u32(PR + i * PSZ + 8), e.u8(PR + i * PSZ + WS)) for i in range(3) if e.u8(PR + i * PSZ + WS)]
    if any(i == MSG for i, w in m): break
    e.save('/dev/shm/glpb/_pre_%d.st' % (k % 3))
    b = B | (A if (m and k % 6 == 0) else 0); x, y = (sx, sy) if e.s16(GAME_MODE) == GM_WORLD else (0, 0)
    e.step(b, x, y, 2)
import shutil; shutil.copy('/dev/shm/glpb/_pre_%d.st' % ((k - 2) % 3), sys.argv[3]); print('msg at', k, 'saved', sys.argv[3])
