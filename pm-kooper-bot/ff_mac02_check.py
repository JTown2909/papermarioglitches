"""DIAGNOSTIC: would the Forever Forest method dupe the Toad Town (mac_02) Bub-ulb seed if the same input imbalance
existed there?  mac_02 has no enemies, so the Sushie battles can't make the -1 in that room, and every map load clears
PlayerStatus (world.c load_map_by_IDs -> player_reset_data), so a -1 made elsewhere can't be carried in.  This script
therefore WRITES PlayerStatus.inputDisabledCount = -1 in RAM (the one forced step, once Mario is in Bub-ulb's planter),
then uses only inputs: pause trick at Bub-ulb, page 0085/0086 and the popup with A, walk south into deilis (mac_03)
with 0087 open, come back and talk again.  Start: states/mac02_start.st (mac_02 entry 3, Goombario;
make_state_mac02.py).  Writes data/ff_seed/mac02_check.json.  ff_av.py --mac02 records it."""
import os, json
from fflib import *
import ff_dupe

START_STATE = 'states/mac02_start.st'


def planter(e, step):
    """into Bub-ulb's planter as in seed_make_bombette.py (walk_to, jump right, creep to (150, 500))"""
    for i in range(400):
        sx, sy, d = stick_to(e, 35, 500, 60)
        if d < 2: break
        m = 60 if d > 25 else max(20, int(60 * d / 25))
        step(0, *stick_to(e, 35, 500, m)[:2])
    for k in range(25): step(A if k < 8 else 0, 70, 0)
    for k in range(40):
        sx, sy, d = stick_to(e, 150, 500, 40)
        if d < 33: break
        step(0, sx, sy)
    for k in range(10): step(0, 0, 0)


def run(e, step, note=lambda t: None):
    R = {}
    note('mac_02: into Bub-ulb\'s planter')
    planter(e, step)
    R['planter'] = status(e)
    note('FORCED RAM write: inputDisabledCount = -1')
    e.w8(PS_INPUT_DISABLED_COUNT, 0xFF)
    step(0, 0, 0)
    note('Start, Start, A while the pause menu closes')
    ff_dupe.pause_trick(e, step)
    ctrl = 0
    for f in range(40):
        step(0, 0, 0)
        if e.s32(ENCOUNTER_STATE) == 4 and not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED): ctrl = 1
    R['control_during_talk'] = ctrl
    note('talk with control: A through 0085, 0086 and the popup')
    for f in range(900):
        if n_seeds(e) >= 1: break
        step(A if f % 30 == 29 else 0, 0, 0)
    for i in range(8): step(0, 0, 0)
    R['seed1'] = status(e)
    note('seed added, flag 0, 0087 up: walk south into deilis')
    for i in range(30): step(0, -60, 0)
    for i in range(400):
        step(0, 0, -80)
        if where(e)[1] != MAP_MAC_02: break
    for i in range(300):
        step(0, 0, 0)
        if e.s16(GAME_MODE) == 4 and where(e)[1] != MAP_MAC_02 and e.s8(PS_INPUT_DISABLED_COUNT) <= 0: break
    R['in_mac03'] = status(e)
    note('mac_03: back north')
    for i in range(600):
        step(0, 0, 80)
        if where(e)[1] == MAP_MAC_02 and e.s16(GAME_MODE) == 4: break
    for i in range(200): step(0, 0, 0)
    note('talk again')
    planter(e, step)
    step(A, 0, 0)
    for f in range(900):
        step(A if (f % 10 == 5 and e.s32(ENCOUNTER_STATE) == 4) else 0, 0, 0)
        if f > 30 and e.s32(ENCOUNTER_STATE) == 2: break
    for i in range(20): step(0, 0, 0)
    R['end'] = status(e)
    note('second Magical Seed 1, flag 1')
    for i in range(40): step(0, 0, 0)
    return R


if __name__ == '__main__':
    e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffmac02'))
    e.load(START_STATE)
    e.step(0, 0, 0, 2)
    R = run(e, lambda b, x, y: e.step(b, x, y, 2))
    for k, v in R.items(): print(k, v)
    os.makedirs('data/ff_seed', exist_ok=True)
    json.dump(R, open('data/ff_seed/mac02_check.json', 'w'), indent=1, default=str)
