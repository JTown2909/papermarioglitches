"""Chapter 8 room start state: rewrite the nok_14 left exit to GotoMap(MAP, ENTRY) (env C8_MAP, C8_ENTRY), set a
Bowser's Castle loadout (Ultra Boots / Ultra Hammer, partner env PARTNER default 8 Lakilester, Speedy Spin 0x11F
in the first badge slot unless NOSPEEDY=1), walk through, and save the first frame the target map runs in world mode
(states/<map>_e<entry>_in.st). Run from the bot1 harness directory (emu.py / pm.py)."""
import os, struct, sys
sys.path.insert(0, os.environ.get("BOT1", "/tmp/claude-0/pm/bot1"))
from emu import *
from pm import *

ENTRY = int(os.environ.get('C8_ENTRY', '0'))
MAP = os.environ.get('C8_MAP', 'kpa_111')
AREA = int(os.environ.get('C8_AREA', '22'))
e = Emu(os.environ.get('PM_ROM', 'pm-jp.z64'), os.environ.get('PM_TMP', '/dev/shm/c8/mk'))
e.load(os.environ.get('NOK14', 'states/nok14_start_goombario.st'))
e.step(0, 0, 0, 2)
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(0x80200000, 0x80400000, 4))
s = 0x80200000 + raw.find(b'nok_13\x00')
j = raw.find(struct.pack('>II', s, 2)); assert j >= 0
for k, ch in enumerate(MAP.encode() + b"\x00\x00"): e.w8(s + k, ch)
e.w32(0x80200000 + j + 4, ENTRY)
for kv in filter(None, os.environ.get('GB_SET', '').split(',')):
    k, v = kv.split('='); e.w8(STORY + int(k, 0), int(v, 0))
P = int(os.environ.get('PARTNER', '8'))
e.w8(PLAYER_DATA + 0x14 + 8 * P, 1); e.w8(PLAYER_DATA + 0x12, P)
e.w8(PLAYER_DATA + 0, 2); e.w8(PLAYER_DATA + 1, 2)      # boots, hammer: ultra
for i in range(64): e.w16(PLAYER_DATA + 0x208 + 2 * i, 0)
if not os.environ.get('NOSPEEDY'): e.w16(PLAYER_DATA + 0x208, 0x11F)
for i in range(400):
    e.step(0, -80, 0, 2)
    a, m, en = where(e)
    if a == AREA and e.s16(GAME_MODE) == GM_WORLD and player(e)['y'] > -500: break
print('in', where(e), player(e), 'mode', e.s16(GAME_MODE), 'step', i)
out = os.environ.get('C8_OUT', 'states/%s_e%d_in.st' % (MAP.replace('_', ''), ENTRY))
e.save(out); print('saved', out)
for i in range(200):
    e.step(0, 0, 0, 2)
    if i % 20 == 0: print(i, e.s16(GAME_MODE), {k: round(v, 1) if isinstance(v, float) else v for k, v in player(e).items()}, [(n['id'], round(n['x']), round(n['z'])) for n in npcs(e)][:6])
