"""Make a world state in front of a boss scene (setup only; DIAGNOSTIC writes): warp nok_14's west exit to MAP/ENTRY (fflib.warp_patch),
setup_player (partners, badges, items), then the story byte GB_StoryProgress = STORY and the listed global flags / bytes, walk in,
idle 60 frames, save. usage: sm_mkstate.py MAP ENTRY STORY OUT.st [PARTNER] [gb:IDX=VAL ...] [gf:FLAG=0|1 ...]"""
import sys, os
sys.path.insert(0, os.getcwd())
from fflib import *
MAP, ENTRY, ST, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
PART = int(sys.argv[5]) if len(sys.argv) > 5 else 1
f = FF('mk'); e = f.e
e.load('states/nok14_start_goombario.st'); e.step(0, 0, 0, 2)
assert warp_patch(e, MAP, ENTRY)
setup_player(e, cur=PART)
e.w8(STORY, ST & 0xFF)                                   # DIAGNOSTIC: story progress
for a in sys.argv[6:]:
    k, v = a.split('=')
    if k.startswith('gb:'): e.w8(STORY + int(k[3:]), int(v) & 0xFF)   # DIAGNOSTIC: global byte
    if k.startswith('gf:'):                                            # DIAGNOSTIC: global flag (gf:0x61A=1)
        fl = int(k[3:], 0); a = SAVE + 0xFB0 + 4 * (fl // 32)
        e.w32(a, (e.u32(a) | (1 << (fl % 32))) if int(v) else (e.u32(a) & ~(1 << (fl % 32)) & 0xFFFFFFFF))
w0 = where(e)
for i in range(400):
    e.step(0, -80, 0, 2)
    if where(e) != w0 and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(int(os.environ.get('IDLE', '60'))): e.step(0, 0, 0, 2)
p = player(e)
print('in', where(e), {k: round(v) for k, v in p.items() if k in 'xyz'}, 'story', e.s8(STORY), flush=True)
e.save(OUT)
