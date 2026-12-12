"""Start states for the Toad + Signpost text storage of the runner's clip (mac_02, JP).
The clip (US) is at chapter 2 era with Bombette, and the blue Toad (NPC_Toad_01) walks near the Signpost.  In our
saved states GB_StoryProgress is -97 (ch1, Koopa Village), where Toad_01 runs a pacing idle script at z = -550.
From STORY_CH1_BEGAN_PEACH_MISSION on, Toad_01 has no idle script and uses BasicAI wander (Toad_Wander settings).
This sets GB_StoryProgress = STORY_CH1_RETURNED_TO_TOAD_TOWN (-73) and the partner (Bombette or Goombario) in the
save data (setup only), then walks south into mac_03 and back so mac_02 reloads its NPCs.
Writes /dev/shm/seedstates/ts_mac02_{bombette,goombario}.st.  Bub-ulb's gift script does not depend on the story."""
import sys
from seedlib import *
STORY_CH1_RETURNED_TO_TOAD_TOWN = -73
e = Emu('pm-jp.z64', '/dev/shm/pmbot/tsmk')
for who, pid in (('bombette', 3), ('goombario', 1)):
    e.load('/dev/shm/seedstates/mac02_e3.st')
    e.step(0, 0, 0, 2)
    e.w8(STORY, STORY_CH1_RETURNED_TO_TOAD_TOWN & 0xFF)
    e.w8(PLAYER_DATA + 0x12, pid); e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1)
    for i in range(400):
        e.step(0, 0, -80, 2)
        if where(e)[1] != MAP_MAC_02 and e.s16(GAME_MODE) == GM_WORLD: break
    for i in range(150): e.step(0, 0, 0, 2)
    for i in range(600):
        e.step(0, 0, 80, 2)
        if where(e)[1] == MAP_MAC_02 and e.s16(GAME_MODE) == GM_WORLD: break
    for i in range(100): e.step(0, 0, 0, 2)
    print(who, where(e), player(e), 'story', e.s8(STORY), 'partner', e.s8(PLAYER_DATA + 0x12),
          [(n['id'], round(n['x']), round(n['z'])) for n in npcs(e)])
    e.save('/dev/shm/seedstates/ts_mac02_%s.st' % who)
