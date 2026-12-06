"""isk_05 (Dry Dry Ruins, Pyramid Stone Room) entry state: rewrite the nok_14 left exit to GotoMap(isk_05, 0), set the
partner (env PARTNER, default 2 = Kooper; 1 Goombario, 3 Bombette, 4 Parakarry all recruited), Super Hammer, Speedy Spin
equipped, walk in. env DOOR=closed also breaks nothing but sets the door shut as after the Stone Chomp ambush.
Run with cwd = the bot working copy (pm-jp.z64, states/); saves states/isk05_e0_p<PARTNER>.st"""
import os, struct, sys
sys.path.insert(0, os.getcwd())
from emu import *
from pm import *
PARTNER = int(os.environ.get('PARTNER', '2'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/isk05mk%d' % os.getpid())
e.load(os.environ.get('NOK14', 'states/nok14_start_goombario.st'))
e.step(0, 0, 0, 2)
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(0x80200000, 0x80400000, 4))
hits = []; i = raw.find(b'nok_13\x00')
while i >= 0: hits.append(0x80200000 + i); i = raw.find(b'nok_13\x00', i + 1)
patched = False
for s in hits:
    needle = struct.pack('>II', s, 2); j = raw.find(needle)
    while j >= 0:
        a = 0x80200000 + j
        for k, ch in enumerate(b'isk_05\x00\x00'): e.w8(s + k, ch)
        e.w32(a + 4, 0); patched = True; j = raw.find(needle, j + 1)
assert patched
for p in (1, 2, 3, 4): e.w8(PLAYER_DATA + 0x14 + 8 * p, 1)
e.w8(PLAYER_DATA + 0x12, PARTNER)
e.w8(PLAYER_DATA + 1, 1)                 # hammerLevel 1 = Super Hammer
e.w16(PLAYER_DATA + 0x208, 0x11F)        # Speedy Spin in the first equipped slot
for i in range(300):
    e.step(0, -80, 0, 2)
    if where(e)[0] == 11 and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(200): e.step(0, 0, 0, 2)
print('now in', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12))
print('npcs', [(n['id'], round(n['x']), round(n['y']), round(n['z']), hex(n['flags'])) for n in npcs(e)])
e.save('states/isk05_e0_p%d.st' % PARTNER); print('saved')
