"""Make the fast-forward map's states (setup only; DIAGNOSTIC writes listed in fflib.setup_player / warp_patch).
usage (work dir with states/nok14_start_goombario.st): ff_mkstate.py MAP ENTRY OUT.st [battle] [PARTNER]
  world:  warp nok_14's west exit to MAP/ENTRY, walk in, idle 90 frames, save.
  battle: (MAP tik_01) also walk left into Blooper's trigger (x < 200) and save at Mario's first menu."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
MAP, ENTRY, OUT = sys.argv[1], int(sys.argv[2]), sys.argv[3]
BATTLE = len(sys.argv) > 4 and sys.argv[4] == 'battle'
PART = int(sys.argv[5]) if len(sys.argv) > 5 else 1
os.environ['M64P_DBG'] = os.environ.get('M64P_DBG', '0')
f = FF('mk'); e = f.e
e.load('states/nok14_start_goombario.st'); e.step(0, 0, 0, 2)
assert warp_patch(e, MAP, ENTRY)
setup_player(e, cur=PART)
w0 = where(e)
for i in range(400):
    e.step(0, -80, 0, 2)
    if where(e) != w0 and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(90): e.step(0, 0, 0, 2)
print('in', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), flush=True)
if BATTLE:
    for k in range(2000):
        if bstate(e) > 0: break               # (stays 0 until the message is closed: to_first_menu presses A)
        e.step(0, -80, 0, 2)
    print('battle after', k, flush=True)
    to_first_menu(e)
e.save(OUT); print('saved', OUT, 'bstate', bstate(e))
