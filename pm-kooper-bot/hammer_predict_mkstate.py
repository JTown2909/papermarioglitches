"""Rebuild a kmr_03 hammer-block start state without the repo's missing states/: load an omo_10 world state
(default /dev/shm/pmbot/apglib/omo10_e0_goompa.st, built by apglib_mkstate.py warp), patch every GotoMap
(map-name string, entry) pair found in RAM 0x80200000-0x80400000 to (MAP, ENTRY), set the partner and the hammer,
then walk in each direction until the map changes. Then walk to the left side of the Hammer2 block (190, 308) and
face it. usage: hammer_predict_mkstate.py OUT.st   (env SRC, MAP=kmr_03, ENTRY=0, PARTNER=1, HAMMER=0, AREA=0)"""
import os, sys, struct, math
from emu import *
from pm import *
from nav import go_to, stick_world, world_yaw_to

out = sys.argv[1]
SRC = os.environ.get('SRC', '/dev/shm/pmbot/apglib/omo10_e0_goompa.st')
MAP = os.environ.get('MAP', 'kmr_03').encode()
ENTRY = int(os.environ.get('ENTRY', '0'))
PART = int(os.environ.get('PARTNER', '1'))
AREA = int(os.environ.get('AREA', '0'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/hpred/tmp%d' % os.getpid())
e.load(SRC); e.step(0, 0, 0, 2)
start_where = where(e)
print('src', start_where, player(e), flush=True)
lo, hi = 0x80200000, 0x80400000
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
import re
n = 0
for m in re.finditer(rb'[a-z]{3}_[0-9]{2}\x00', raw):
    s = lo + m.start()
    if s & 3: continue
    for ent in range(0, 8):
        needle = struct.pack('>II', s, ent)
        j = raw.find(needle)
        while j >= 0:
            if (j & 3) == 0:
                print('GotoMap(%s, %d) args at %s' % (m.group()[:6].decode(), ent, hex(lo + j)))
                for k, ch in enumerate(MAP + b'\x00\x00'): e.w8(s + k, ch)
                e.w32(lo + j + 4, ENTRY); n += 1
            j = raw.find(needle, j + 1)
assert n, 'no GotoMap args found'
for p in range(1, 12): e.w8(PLAYER_DATA + 0x14 + 8 * p, 0)
e.w8(PLAYER_DATA + 0x14 + 8 * PART, 1); e.w8(PLAYER_DATA + 0x12, PART)
e.w8(PLAYER_DATA + 1, int(os.environ.get('HAMMER', '0')))
tmp = '/dev/shm/pmbot/hpred/mk_base%d.st' % os.getpid()
e.save(tmp); e.step(0, 0, 0, 1)
done = False
for sx, sy in ((80, 0), (-80, 0), (0, 80), (0, -80), (60, 60), (-60, 60), (60, -60), (-60, -60)):
    e.load(tmp); e.step(0, 0, 0, 2)
    for f in range(400):
        e.step(0, sx, sy, 2)
        if where(e)[0] == AREA and where(e) != start_where and e.s16(GAME_MODE) == GM_WORLD:
            done = True; break
    print('dir', sx, sy, '->', where(e), flush=True)
    if done: break
os.remove(tmp)
assert done
for i in range(150): e.step(0, 0, 0, 2)
print('now in', where(e), player(e), 'hammer', e.s8(PLAYER_DATA + 1), 'partner', e.s8(PLAYER_DATA + 0x12), flush=True)
if os.environ.get('NONAV'):
    e.save(out); e.step(0, 0, 0, 1); sys.exit()
BX, BZ = 230, 310
for wx, wz in ((0, 80), (120, 80)): print(go_to(e, wx, wz, maxf=300, tol=6), player(e))
print(go_to(e, 190, 308, maxf=300, tol=1.5), player(e))
p = player(e)
for i in range(3): e.step(0, *stick_world(e, world_yaw_to(p, BX, BZ), 30), 2)
for i in range(40): e.step(0, 0, 0, 2)
print('at', player(e), flush=True)
e.save(out); e.step(0, 0, 0, 1)
print('saved', out)
