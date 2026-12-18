"""ChargeTime v309: a jan_15 state before the Putrid Piranha trigger with Bow at Super rank (Spook), for gl_render.py / gl_hold_render.py
(the research's jan15_p9.st, rebuilt): the nok14 Goombario state, DIAGNOSTIC setup writes (partners, story 18 = before
STORY_CH5_DEFEATED_PIRANHAS_MINIBOSS, partner ranks RANK=1), the left exit retargeted to jan_15 entry 0, walked through, idle; saved to OUT.
Run from the emulator work dir (fflib.py, harness.so, the JP ROM, states/nok14_start_goombario.st) with PYTHONPATH=.
usage: python3 gl_mk_state.py OUT.st"""
import sys, os
sys.path.insert(0, os.getcwd())
from fflib import *
OUT = sys.argv[1]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/mkj%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load('states/nok14_start_goombario.st'); e.step(0, 0, 0, 2)
setup_player(e, partners=(1, 2, 3, 9), cur=9)
for p in (1, 2, 3, 9): e.w8(PLAYER_DATA + 0x14 + 8 * p + 1, int(os.environ.get('RANK', '1')))     # Super rank: Bow's Spook
e.w8(STORY, 18)
n = warp_patch(e, 'jan_15', 0); print('patched', n)
for i in range(400):
    e.step(0, -80, 0, 2)
    if e.s16(GAME_MODE) == GM_WORLD and i > 30 and where(e)[1] == 15: break
for i in range(150): e.step(0, 0, 0, 2)
print('where', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), 'story', e.s8(STORY))
e.save(OUT); print('saved')
