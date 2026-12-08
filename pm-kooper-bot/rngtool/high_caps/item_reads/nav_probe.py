"""Find the battle-menu path to the Items list: put Fire Flower (0x80) in invItems[0], try 'right x k' on the main menu.
(run from bot1, M64P_DBG=1 M64P_R4300=0)  usage: nav_probe.py STATE"""
import sys, os
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); os.chdir('/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
ST = sys.argv[1]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/nav%d' % os.getpid())
INV = PLAYER_DATA + 0x1B4
for k in range(0, 6):
    for dirx in (70, -70):
        e.load(ST); e.step(0, 0, 0, 2)
        pass                                   # DIAGNOSTIC setup: Fire Flower in slot 0
        for i in range(40): e.step(0, 0, 0, 2)
        for j in range(k):
            e.step(0, dirx, 0, 2)
            for i in range(10): e.step(0, 0, 0, 2)
        e.step(A, 0, 0, 2)
        for i in range(20): e.step(0, 0, 0, 2)
        e.step(A, 0, 0, 2)
        for i in range(20): e.step(0, 0, 0, 2)
        e.step(A, 0, 0, 2)
        for i in range(60): e.step(0, 0, 0, 2)
        print('k', k, 'dir', dirx, 'inv0', hex(e.u16(INV)), 'bstate', bstate(e), flush=True)
        if e.u16(INV) != 0x80: sys.exit(0)
