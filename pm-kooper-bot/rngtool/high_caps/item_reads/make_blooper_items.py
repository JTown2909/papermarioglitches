"""(run from /tmp/claude-0/pm/bot1, PYTHONPATH=.) Blooper battle state with the Charge badge (CHGB hex, default 10c; the Charge is 10a) and FP/BP 10:
warp nok_14 -> tik_01, walk into Blooper, save at Mario's first menu (OUT, default /dev/shm/itemst/blooper_items_menu.st). DIAGNOSTIC setup writes only."""
"""Item-read variant of blooper_charge/bl_make_state.py: Fire Flower (0x80) and Shooting Star (0x83) x3 each in the bag.
(run from bot1/) (run from bot1/) Blooper battle state (DIAGNOSTIC setup): warp nok_14's exit to tik_01, Power Bounce (0xE4) owned and
equipped, walk left into Blooper's trigger (x < 200), advance to Mario's first battle menu, save states/blooper_menu.st."""
import os, sys, struct
from emu import *
from pm import *
from btl import *
MAP, ENTRY = 'tik_01', int(os.environ.get('ENTRY', '0'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/mk_blitems')
e.load('states/nok14_start_goombario.st'); e.step(0, 0, 0, 2)
lo, hi = 0x80200000, 0x80400000
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
hits = []; i = raw.find(b'nok_13\x00')
while i >= 0: hits.append(lo + i); i = raw.find(b'nok_13\x00', i + 1)
ok = False
for s in hits:
    j = raw.find(struct.pack('>II', s, 2))
    while j >= 0:
        for k, ch in enumerate(MAP.encode() + b'\x00\x00'): e.w8(s + k, ch)
        e.w32(lo + j + 4, ENTRY); ok = True; j = raw.find(struct.pack('>II', s, 2), j + 1)
assert ok
e.w8(STORY, int(os.environ.get('STORY', '20')))                       # DIAGNOSTIC setup: story
e.w16(PLAYER_DATA + 0xB4, 0xE4); e.w16(PLAYER_DATA + 0x208, 0xE4)   # DIAGNOSTIC setup: Power Bounce owned + equipped
import os as _o
BG=int(_o.environ.get('CHGB','10c'),16); e.w16(PLAYER_DATA + 0xB6, BG); e.w16(PLAYER_DATA + 0x20A, BG)   # DIAGNOSTIC setup: Charge badge owned + equipped
e.w8(PLAYER_DATA+5,10); e.w8(PLAYER_DATA+6,10); e.w8(PLAYER_DATA+7,10); e.w8(PLAYER_DATA + 8, 10)   # DIAGNOSTIC setup: FP 10, BP 10
pass                  # DIAGNOSTIC setup: max BP 3
e.w8(PLAYER_DATA + 0xA, 1)
for _i, _it in enumerate([0x80, 0x83, 0x80, 0x83, 0x80, 0x83]): e.w16(PLAYER_DATA + 0x1B4 + 2 * _i, _it)   # DIAGNOSTIC setup: Fire Flowers / Shooting Stars in the bag                                            # DIAGNOSTIC setup: action commands on (this save is from before the Lucky Star)
for i in range(300):
    e.step(0, -80, 0, 2)
    if where(e)[0] != 6 and e.s16(GAME_MODE) == GM_WORLD: break
print('in', where(e), player(e), flush=True)
for f in range(1500):
    if bstate(e) > 0 and e.s16(GAME_MODE) != GM_WORLD: break
    e.step(0, -80, 0, 2)
print('battle start after', f, 'mode', e.s16(GAME_MODE), 'bstate', bstate(e), flush=True)
to_first_menu(e)
e.save(_o.environ.get('OUT','/dev/shm/itemst/blooper_items_menu.st')); print('saved; boots', e.s8(PLAYER_DATA))
