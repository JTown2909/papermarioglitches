"""Spike (Lakilester, battle 0x1905) state for the route timing (run from bot1/). From states/nok13_e0_laki2.st (as
high_caps/laki_battle_state.py): DIAGNOSTIC SETUP WRITES before the battle only: every nok_13 encounter -> battle 0x1905 (own stage),
partners owned Goombario + Sushie (current Goombario, Sushie normal rank), badges Power Jump (0x121) + Power Bounce (0xE4) owned and
equipped, Mario 10/10 HP, 10/10 FP, BP 15, items Shooting Star (0x83) and Whacka's Bump (0x93), action commands on, no first strike.
Saves states/spike_menu.st at Mario's first menu."""
import os, sys, math
from emu import *
from pm import *
from nav import stick_world
from btl import to_first_menu, bstate
ENC = 0x800B0EF0
e = Emu('pm-jp.z64', '/dev/shm/pmbot/sp%d' % os.getpid())
e.load('states/nok13_e0_laki2.st'); e.step(0, 0, 0, 2)
for i in range(e.s8(ENC + 0x1C)):
    p = e.u32(ENC + 0x28 + 4 * i)
    if 0x80000000 < p < 0x80800000: e.w16(p + 0x44, 0x1905); e.w16(p + 0x46, 0xFFFF)
PD = PLAYER_DATA
for p in range(1, 12): e.w8(PD + 0x14 + 8 * p, 0)
for p in (1, 7): e.w8(PD + 0x14 + 8 * p, 1); e.w8(PD + 0x14 + 8 * p + 1, 0)   # owned, rank normal
e.w8(PD + 0x12, 1)
for i in range(64): e.w16(PD + 0xB4 + 2 * i, 0)
for i in range(64): e.w16(PD + 0x208 + 2 * i, 0)
for i, b in enumerate([0x121, 0xE4]): e.w16(PD + 0xB4 + 2 * i, b); e.w16(PD + 0x208 + 2 * i, b)
e.w8(PD + 2, 10); e.w8(PD + 3, 10); e.w8(PD + 4, 10); e.w8(PD + 5, 10); e.w8(PD + 6, 10); e.w8(PD + 7, 10); e.w8(PD + 8, 15)
for i in range(10): e.w16(PD + 0x1B4 + 2 * i, 0)
e.w16(PD + 0x1B4, 0x83); e.w16(PD + 0x1B6, 0x93)
e.w8(PD + 0xA, 1)
tx, tz = -650, -150
for f in range(400):
    pl = player(e); e.w8(ENC + 4, 0)
    if e.s16(GAME_MODE) != GM_WORLD: break
    yaw = math.degrees(math.atan2(tx - pl['x'], -(tz - pl['z']))) % 360
    e.step(0, *stick_world(e, yaw), 2)
for i in range(600):
    if e.s32(0x800DC048) <= 1: e.w8(ENC + 4, 0)
    e.step(0, 0, 0, 2)
n = to_first_menu(e); print('menu after', n, 'state', bstate(e), 'HP', e.s8(PD + 2), 'FP', e.s8(PD + 5), 'partner', e.s8(PD + 0x12), flush=True)
e.save('states/spike_menu.st')
