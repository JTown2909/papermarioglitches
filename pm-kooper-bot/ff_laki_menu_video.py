"""Video: riding Lakilester, C-right pressed on the exact frame the Forest Fuzzy's touch starts the encounter -> the
battle starts with the partner popup still open (WorldMenuState HOLD), through Run Away and back on the field
(popup still up; B closes it; Lakilester remounts; count back to the riding lock).  mim_04, JP.
Setup (not recorded): ff_mim04_ride_in.st, battle 1 with a switch to Goombario + flee, Lakilester FORCED recruited and
a Mushroom FORCED into the bag, C-right -> Lakilester, C-down ride.  The encounter frame is found by a dry run from a
state saved in this same process, then the recorded run replays it with the press on that frame.
Run like ff_av.py (DISPLAY, M64P_GFX, M64P_DATA, M64P_AUDIO, AUDCAP_FILE); usage: ff_laki_menu_video.py OUT.mp4"""
import os, sys, json
from fflib import *
import ff_av

LAKI_LOCK, LAKI_MOUNT = 0x802BFE94, 0x802BFE9C
WMS = {0: 'none', 1: 'DELAY', 2: 'OPEN', 3: 'HOLD', 4: 'CLOSE', 10: 'UNPAUSE'}
out = sys.argv[1]
tmp = os.environ.get('PM_TMP', '/dev/shm/pmbot/lmvid')
e = Emu('pm-jp.z64', tmp)
e.load('/dev/shm/seedstates/ff_mim04_ride_in.st')
ride_to_fuzzy(e); battle_flee(e, 3); wait_field(e)
for x, z in [(330, -130), (340, 0)]: go(e, x, z)
e.w8(PLAYER_DATA + 0x14 + 8 * 8, 1)        # FORCED: Lakilester recruited
e.w16(PLAYER_DATA + 0x1B4, 0x8A)           # FORCED: a Mushroom
for i in range(10): e.step(0, 0, 0, 2)
e.step(R_CBUTTON, 0, 0, 2)
for i in range(30): e.step(0, 0, 0, 2)
for i in range(4):
    e.step(0, 0, -70, 2); e.step(0, 0, -70, 2)
    for j in range(8): e.step(0, 0, 0, 2)
e.step(A, 0, 0, 2)
for i in range(150): e.step(0, 0, 0, 2)
e.step(D_CBUTTON, 0, 0, 2)
for i in range(120): e.step(0, 0, 0, 2)
S = os.path.join(tmp, 'lm_vid_start.st')
e.save(S)


def drive():
    fz = [q for q in npcs(e) if q['id'] == 1]
    return stick_world(e, world_yaw_to(player(e), fz[0]['x'], fz[0]['z']))


E = None
for f in range(600):
    e.step(0, *drive(), 2)
    if e.s32(ENCOUNTER_STATE) != 2: E = f; break
print('encounter frame', E, flush=True)
e.load(S)
rec = ff_av.FFRec(e, os.path.join(tmp, 'raw')); rec.spring = True; rec.begin()
phase = ['riding Lakilester at the Fuzzy']


def step(b, x, y):
    m = e.s8(CUR_PARTNER) == 8
    rec.note = '%s | menu %s | Laki mount %s lock %s' % (phase[0], WMS.get(e.s16(WORLD_MENU_STATE), e.s16(WORLD_MENU_STATE)),
                                                        e.u32(LAKI_MOUNT) if m else '-', e.u32(LAKI_LOCK) if m else '-')
    rec.step(b, x, y)


for f in range(E):
    step(0, *drive())
phase[0] = 'C-right on the encounter frame'
step(R_CBUTTON, *drive())
ok = e.s32(ENCOUNTER_STATE) == 3 and e.s16(WORLD_MENU_STATE) == 1
print('menu-in-battle reached:', ok, flush=True)
phase[0] = 'battle loads with the partner popup open'
for f in range(400):
    step(0, 0, 0)
    if e.s16(GAME_MODE) == 8 and e.s32(BSTATE) == 13: break
for f in range(30): step(0, 0, 0)
phase[0] = 'battle: Run Away (popup still HOLD)'
battle_flee(e, None, step=step)
phase[0] = 'field: popup still open, Mario frozen'
for f in range(60): step(0, 0, 0)
phase[0] = 'B closes the popup -> menu lock released, Lakilester remounts'
step(B, 0, 0)
for f in range(90): step(0, 0, 0)
phase[0] = 'end: count back to the riding lock (1)'
for f in range(30): step(0, 0, 0)
s = ff_status(e)
print('end', short(s), flush=True)
json.dump(dict(encounter_frame=E, reached=ok, log=rec.log), open(os.path.join(tmp, 'lm_vid_log.json'), 'w'), default=str)
rec.finish(out, 'Lakilester + C-right on the touch frame: battle with the menu open (JP)')
