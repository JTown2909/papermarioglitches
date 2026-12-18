"""gl_end: the Glitchless endgame (Jr. Troopa, Hallway Bowser, Final Bowser 1 / 2) on the emulator. DIAGNOSTIC setup writes only.
Reuses ../glpb/common.py (the emulator, start_battle, walk_in, enemies)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'glpb'))
from common import *
# the Glitchless endgame setup (assumed; see REPORT.md): Ultra Boots, Power Bounce, Mega Rush, S.Jump Charge, P-Up D-Down, Close Call,
# Ice Power (P-Up D-Down only with PUD=1); Mario 15 max HP; Watt Ultra (Mega Shock is used on Lava Piranha in v312), Bow Super (Spook)
BADGES_GL = ['pb', 'mr', 'sjc', 'cc', 'ip'] + (['pud'] if os.environ.get('PUD') == '1' else []) + (['dd'] if os.environ.get('DD') == '1' else [])   # P-Up D-Down off: 15 - 7 - 7 = 1 (two guarded 8s)
WATT, BOW, PARAKARRY = 6, 9, 4
def setup_gl(e, hp, maxhp=15, partner=BOW, ranks={WATT: 2, BOW: 1, PARAKARRY: 1}, badges=BADGES_GL, boots=2, fp=40, starbeam=None, items=()):
    setup_player(e, boots, badges, hp, maxhp, partner, 0, fp=fp)                 # DIAGNOSTIC
    for pid, r in ranks.items(): e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1); e.w8(PLAYER_DATA + 0x15 + 8 * pid, r)
    if starbeam is not None:
        e.w8(PLAYER_DATA + 0x292, starbeam); e.w8(PLAYER_DATA + 0x28E, 7); e.w16(PLAYER_DATA + 0x290, 7 * 256)
    for i in range(10): e.w16(PLAYER_DATA + 0x1B4 + 2 * i, items[i] if i < len(items) else 0)
