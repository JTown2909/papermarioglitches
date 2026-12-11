"""Bombette variant of the mac_02 start state: from mac02_e3.st (Goombario) switch the partner to Bombette in
PlayerData, walk south into mac_03 and back north into mac_02 so the partner reloads; saves mac02_e3_bombette.st,
then jumps into Bub-ulb's planter like bubulb_front.st (bubulb_front_bombette.st)."""
from seedlib import *
PARTNER_BOMBETTE = 3
e = Emu('pm-jp.z64', '/dev/shm/pmbot/seed')
e.load('/dev/shm/seedstates/mac02_e3.st')
e.w8(PLAYER_DATA + 0x12, PARTNER_BOMBETTE); e.w8(PLAYER_DATA + 0x14 + 8 * PARTNER_BOMBETTE, 1)
for i in range(400):
    e.step(0, 0, -80, 2)
    if where(e)[1] != MAP_MAC_02 and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(150): e.step(0, 0, 0, 2)
print('in', where(e), player(e))
for i in range(600):
    e.step(0, 0, 80, 2)
    if where(e)[1] == MAP_MAC_02 and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(200): e.step(0, 0, 0, 2)
print('back', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), [n['id'] for n in npcs(e)][:3])
e.save('/dev/shm/seedstates/mac02_e3_bombette.st')
walk_to(e, 35, 500, tol=2, mag=60)
for k in range(25): e.step(A if k < 8 else 0, 70, 0, 2)
for k in range(40):
    sx, sy, d = stick_to(e, 150, 500, 40)
    if d < 33: break
    e.step(0, sx, sy, 2)
for k in range(10): e.step(0, 0, 0, 2)
print('planter', status(e))
e.save('/dev/shm/seedstates/bubulb_front_bombette.st')
