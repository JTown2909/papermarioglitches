"""(run from bot1, PYTHONPATH=.) laki_battle_state.py plus the Super Charge badge (CHGB hex, default 10c; the Charge is 10a) owned and equipped before the battle,
FP/max FP 10, BP 10: battle 0x1905, saves states/boss_1905<SUF>_start.st / _menu.st. DIAGNOSTIC setup writes only. PARTNER=7: Sushie as the battle partner (the runner's). usage: AC=1 PB=1 PARTNER=7 SUF=_scs lc_make_state.py 1905"""
"""Start a battle against BATTLE (hex id, area<<8|formation) from the nok_13 Koopa encounter: DIAGNOSTIC SETUP: every
encounter in the map gets battle = BATTLE, stage = -1 (the battle's own stage). Then inputs: walk Mario into the
Koopa at (-650, -150) and wait. Saves states/boss_<id>_start.st once the battle is running and Mario's menu has
been idle a while. usage: boss_battle_start.py BATTLE"""
import os, sys, math
from emu import *
from pm import *
import sys; sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from nav import stick_world
BID = int(sys.argv[1], 16)
ENC = 0x800B0EF0
e = Emu('pm-jp.z64', '/dev/shm/pmbot/bs%d' % os.getpid())
e.load('states/nok13_e0_laki2.st'); e.step(0, 0, 0, 2)
for i in range(e.s8(ENC + 0x1C)):
    p = e.u32(ENC + 0x28 + 4 * i)
    if 0x80000000 < p < 0x80800000:
        e.w16(p + 0x44, BID); e.w16(p + 0x46, 0xFFFF)          # DIAGNOSTIC: battle id + default stage
if os.environ.get('AC'): e.w8(PLAYER_DATA + 0xA, 1)
if os.environ.get('PB'):
    e.w16(PLAYER_DATA + 0xB4, 0xE4); e.w16(PLAYER_DATA + 0x208, 0xE4); e.w8(PLAYER_DATA + 5, 30); e.w8(PLAYER_DATA + 6, 30); e.w8(PLAYER_DATA + 8, max(3, e.s8(PLAYER_DATA + 8)))   # DIAGNOSTIC: Power Bounce owned + equipped, FP                   # DIAGNOSTIC: action commands learned (Lucky Star), as in a real run after the prologue
if os.environ.get('CHGB', '10c'):
    BG = int(os.environ.get('CHGB', '10c'), 16); e.w16(PLAYER_DATA + 0xB6, BG); e.w16(PLAYER_DATA + 0x20A, BG)   # DIAGNOSTIC: (Super) Charge badge owned + equipped
    e.w8(PLAYER_DATA + 5, 10); e.w8(PLAYER_DATA + 6, 10); e.w8(PLAYER_DATA + 7, 10); e.w8(PLAYER_DATA + 8, 10)   # DIAGNOSTIC: FP 10, BP 10
if os.environ.get('PARTNER'):
    pid = int(os.environ['PARTNER']); e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1); e.w8(PLAYER_DATA + 0x12, pid)   # DIAGNOSTIC: battle partner (7 = Sushie, the runner's)
if os.environ.get('HP'):
    h = int(os.environ['HP']); e.w8(PLAYER_DATA + 2, h); e.w8(PLAYER_DATA + 3, h); e.w8(PLAYER_DATA + 4, h)   # DIAGNOSTIC: late-game HP
tx, tz = -650, -150
for f in range(400):
    p = player(e)
    if os.environ.get('NOFS'): e.w8(0x800B0EF0 + 4, 0)   # DIAGNOSTIC: no first strike
    if e.s16(GAME_MODE) != GM_WORLD: break
    yaw = math.degrees(math.atan2(tx - p['x'], -(tz - p['z']))) % 360
    e.step(0, *stick_world(e, yaw), 2)
if os.environ.get('NOFS'): e.w8(0x800B0EF0 + 4, 0)   # DIAGNOSTIC: no first strike (boss fights start neutrally)
print('left world at step', f, 'mode', e.s16(GAME_MODE), 'first strike type', e.s8(0x800B0EF0 + 4), flush=True)
for i in range(600):
    if os.environ.get('NOFS') and e.s32(0x800DC048) <= 1: e.w8(0x800B0EF0 + 4, 0)   # DIAGNOSTIC: keep it neutral until the battle has started
    e.step(0, 0, 0, 2)
print('mode', e.s16(GAME_MODE), flush=True)
e.save('states/boss_%04x%s_start.st' % (BID, os.environ.get('SUF', ''))); e.step(0, 0, 0, 1)
from btl import to_first_menu, bstate
n = to_first_menu(e); print('menu after', n, 'state', bstate(e), flush=True)
e.save('states/boss_%04x%s_menu.st' % (BID, os.environ.get('SUF', ''))); e.step(0, 0, 0, 1)
