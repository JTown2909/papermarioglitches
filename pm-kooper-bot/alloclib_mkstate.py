"""alloclib: make world states in any room with any partner (setup only; the scenarios themselves use inputs only).

Loads a world state (default /dev/shm/pmbot/apglib/omo10_saveload.st, omo_10 with Goompa), patches every GotoMap
(map-name string, entry) pair in RAM 0x80200000-0x80400000 to (MAP, ENTRY) (as hammer_predict_mkstate.py), sets the
partner (PlayerData.partners[p].enabled and currentPartner) and the hammer, walks out of the room in each direction
until the map changes, then idles IDLE steps and saves.  The partner is spawned by the room load, so it is a normal
world partner in the new room.

usage: alloclib_mkstate.py OUT.st MAP ENTRY PARTNER [IDLE]   (env SRC, HAMMER=0, BOOTS=0)
Run with cwd /tmp/claude-0/pm/bot1, M64P_DBG=1 M64P_R4300=0."""
import os, sys, struct, re
from emu import *
from pm import *

out, MAP, ENTRY, PART = sys.argv[1], sys.argv[2].encode(), int(sys.argv[3]), int(sys.argv[4])
IDLE = int(sys.argv[5]) if len(sys.argv) > 5 else 120
SRC = os.environ.get('SRC', '/dev/shm/pmbot/apglib/omo10_saveload.st')
TMP = '/dev/shm/pmbot/alloclib'
os.makedirs(TMP, exist_ok=True)
e = Emu('pm-jp.z64', os.path.join(TMP, 'd%d' % os.getpid()))
e.load(SRC); e.step(0, 0, 0, 2)
start_where = where(e)
lo, hi = 0x80200000, 0x80400000
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
n = 0
for m in re.finditer(rb'[a-z]{3}_[0-9]{2}\x00', raw):
    s = lo + m.start()
    if s & 3: continue
    for ent in range(0, 8):
        needle = struct.pack('>II', s, ent)
        j = raw.find(needle)
        while j >= 0:
            if (j & 3) == 0:
                for k, ch in enumerate(MAP + b'\x00\x00'): e.w8(s + k, ch)
                e.w32(lo + j + 4, ENTRY); n += 1
            j = raw.find(needle, j + 1)
assert n, 'no GotoMap args found'
for p in range(1, 12): e.w8(PLAYER_DATA + 0x14 + 8 * p, 0)
if PART:
    e.w8(PLAYER_DATA + 0x14 + 8 * PART, 1)
e.w8(PLAYER_DATA + 0x12, PART)
e.w8(PLAYER_DATA + 1, int(os.environ.get('HAMMER', '0')))
e.w8(PLAYER_DATA + 0, int(os.environ.get('BOOTS', '0')))
tmp = os.path.join(TMP, 'mk_base%d.st' % os.getpid())
e.save(tmp); e.step(0, 0, 0, 1)
done = False
EXIT = os.environ.get('EXIT', '-330,330,225')       # omo_10 (save block start): walk to (x, z), then hold yaw
from nav import go_to, stick_world
ex, ez, eyaw = map(float, EXIT.split(','))
e.load(tmp); e.step(0, 0, 0, 2)
go_to(e, ex, ez, maxf=900, tol=4)
for f in range(600):
    e.step(0, *stick_world(e, eyaw), 2)
    if where(e) != start_where and e.s16(GAME_MODE) == GM_WORLD:
        done = True; break
os.remove(tmp)
assert done, 'no exit found'
for i in range(IDLE): e.step(0, 0, 0, 2)
print('now in', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), 'mode', e.s16(GAME_MODE), flush=True)
e.save(out); e.step(0, 0, 0, 1)
print('saved', out)
