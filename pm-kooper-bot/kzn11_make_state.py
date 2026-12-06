"""kzn_11 (Mt. Lavalava, the two moving platforms room) entry-0 state, entered the real way (VIA=kzn_10, default):
warp into kzn_10 at its kzn_11-side entrance, then run right through its exit into kzn_11. VIA=direct warps
straight into kzn_11 (the first version; its fire bars / platforms run ~26 frames ahead of a real entry).: Lakilester out, Speedy Spin equipped.
Uses make_state_room.py's trick (rewrite nok_14's left exit to GotoMap(kzn_11, 0)). Saves the first frame the
new map runs in world mode (before Mario's walk-in ends), so the Lava Bubbles' AI and the fire bars start from
their real first frame. Run from the bot directory (emu.py, pm.py, harness.so, pm-jp.z64).
  out: states/kzn11_e0_real.st (VIA=direct: states/kzn11_e0_speedy.st)"""
import os, struct
VIA = os.environ.get('VIA', 'kzn_10')
from emu import *
from pm import *

e = Emu(os.environ.get('PM_ROM', 'pm-jp.z64'), os.environ.get('PM_TMP', '/dev/shm/kzn11/mk'))
e.load(os.environ.get('NOK14', 'states/nok14_start_goombario.st'))
e.step(0, 0, 0, 2)
lo, hi = 0x80200000, 0x80400000
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
patched = False
i = raw.find(b'nok_13\x00')
while i >= 0:
    s = lo + i
    j = raw.find(struct.pack('>II', s, 2))
    while j >= 0:
        for k, ch in enumerate((b'kzn_11' if VIA == 'direct' else b'kzn_10') + b'\x00\x00'):
            e.w8(s + k, ch)
        e.w32(lo + j + 4, 0 if VIA == 'direct' else 1)
        patched = True
        j = raw.find(struct.pack('>II', s, 2), j + 1)
    i = raw.find(b'nok_13\x00', i + 1)
assert patched
e.w8(PLAYER_DATA + 0x14 + 8 * 8, 1)      # Lakilester recruited
e.w8(PLAYER_DATA + 0x12, 8)              # and out
e.w8(PLAYER_DATA, int(os.environ.get('BOOTS', '1')))   # Super Boots
for k in range(64):
    e.w16(PLAYER_DATA + 0x208 + 2 * k, 0)
e.w16(PLAYER_DATA + 0x208, 0x11F)        # Speedy Spin
left = True; stage = 0
for f in range(1500):
    if stage == 0:                                   # leave nok_14 to the left
        e.step(0, -80 if left else 0, 0, 2)
        if e.s16(GAME_MODE) != GM_WORLD: left = False
        if VIA != 'direct' and where(e)[:2] == (18, 9) and e.s16(GAME_MODE) == GM_WORLD: stage = 1
    else:                                            # in kzn_10: run right into the kzn_11 exit
        e.step(0, 80 if e.s16(GAME_MODE) == GM_WORLD and where(e)[:2] == (18, 9) else 0, 0, 2)
    if where(e)[0] == 18 and where(e)[1] == 10 and e.s16(GAME_MODE) == GM_WORLD:
        break
print('in', where(e), 'frame', f, player(e))
print('npcs', [(n['id'], round(n['x']), round(n['y']), round(n['z'])) for n in npcs(e)])
os.makedirs('states', exist_ok=True)
out = 'states/kzn11_e0_speedy.st' if VIA == 'direct' else 'states/kzn11_e0_real.st'
e.save(out)
print('saved')
