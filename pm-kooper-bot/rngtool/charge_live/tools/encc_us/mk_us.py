"""US world state from a boot (DIAGNOSTIC setup writes): power on, A/START through the title and a new file; when the game enters
the world (CurGameMode 7) write the JP kzn state's save data (globals, flags, PlayerData) into US gCurrentSaveFile / gPlayerData and
the location (area, map, entry) into gGameStatus, so the game loads that map with that story. Then idle IDLE frames, save.
usage: mk_us.py JPDUMP.json OUT.st [PARTNER] [IDLE]"""
import sys, os, json
from us import *
D = json.load(open(sys.argv[1])); OUT = sys.argv[2]
PART = int(sys.argv[3]) if len(sys.argv) > 3 else None
IDLE = int(sys.argv[4]) if len(sys.argv) > 4 else 60
e = Emu(ROM, '/dev/shm/pmbot/usm%d' % os.getpid())
pd = bytearray.fromhex(D['pdata'])
if PART is not None: pd[0x12] = PART; pd[0x14 + 8 * PART] = 1
sv = bytearray.fromhex(D['save'])
sv[0x40:0x40 + len(pd)] = pd
import struct as _s
sv[0x468:0x46E] = _s.pack('>hhh', *D['where'])
done = False
for f in range(3000):
    m = e.s16(GAME_MODE)
    if m == 7 and not done:
        for i, b in enumerate(sv): e.w8(SAVE + i, b)
        for i, b in enumerate(pd): e.w8(PLAYER_DATA + i, b)
        if PART is not None: e.w8(PLAYER_DATA + 0x12, PART); e.w8(PLAYER_DATA + 0x14 + 8 * PART, 1)
        g = e.u32(GAME_STATUS_PTR)
        a, mp, en = D['where']; e.w16(g + 0x86, a); e.w16(g + 0x8C, mp); e.w16(g + 0x8E, en)
        done = True; print('wrote at', f, flush=True)
    if done and m == 4: break
    e.step((START if (f // 10) % 2 else A) if (f % 10 == 0 and not done) else 0, 0, 0, 2)
for i in range(IDLE): e.step(0, 0, 0, 2)
print('in', where(e), player(e), 'story', e.s8(STORY), 'partner', e.s8(PLAYER_DATA + 0x12), 'mode', e.s16(GAME_MODE), flush=True)
e.save(OUT)
