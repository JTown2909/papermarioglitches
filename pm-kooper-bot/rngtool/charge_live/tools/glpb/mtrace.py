"""trace a scene's messages / game mode / battle state (B held, A every 6 frames while a message is open). usage: mtrace.py STATE MAXF  env STICK"""
import sys, os
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
from btl import bstate
e = Emu('pm-jp.z64', '/dev/shm/pmbot/mt%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load(sys.argv[1]); e.step(0, 0, 0, 2)
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518
sx, sy = [int(v) for v in os.environ.get('STICK', '0,0').split(',')]
prev = None
for k in range(int(sys.argv[2])):
    m = [(e.u32(PR + i * PSZ + 8), e.u8(PR + i * PSZ + WS)) for i in range(3) if e.u8(PR + i * PSZ + WS)]
    b = B | (A if (m and k % 6 == 0) else 0); x, y = (sx, sy) if e.s16(GAME_MODE) == GM_WORLD else (0, 0)
    e.step(b, x, y, 2)
    gm = e.s16(GAME_MODE); bs = bstate(e) if gm != GM_WORLD else -1
    key = (tuple('%06X' % i for i, w in m), gm, bs)
    if key != prev: print(k, key, 'pos', [round(v) for v in (player(e)['x'], player(e)['z'])], flush=True); prev = key
