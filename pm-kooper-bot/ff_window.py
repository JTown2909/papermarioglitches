"""Timing window of the A press after closing the pause screen (Forever Forest seed dupe, JP), from the runner state
(inputDisabledCount -1) standing at Bub-ulb.  For each close button (Start or B), A delay k (game frames after the
close press) and A hold length, record the counts/flags on the frames before A and whether Mario has control while
the conversation runs.  Writes data/ff_seed/window.json."""
import os, json
from fflib import *

e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffwin'))
BASE = '/dev/shm/pmbot/ffwin_ready.st'
if not os.path.exists(BASE):
    e.load('/dev/shm/seedstates/ff_mim04_ride_in.st')
    runner_setup(e)
    for x, z in RING_CW + [(-50, 50)]: go(e, x, z)
    approach_bubulb(e)
    e.save(BASE)
rows = []
for close in (START, B):
    for hold in (1, 2):
        for k in range(0, 14):
            e.load(BASE)
            e.step(START, 0, 0, 2)
            for i in range(45): e.step(0, 0, 0, 2)
            e.step(close, 0, 0, 2)
            pre = []
            for f in range(k):
                e.step(0, 0, 0, 2)
                pre.append('%d:%d%s' % (e.s16(GAME_MODE), e.s8(PS_INPUT_DISABLED_COUNT), 'P' if e.u32(PLAYER) & PS_FLAG_PAUSED else ''))
            for h in range(hold): e.step(A, 0, 0, 2)
            act = player(e)['action']
            talk = ctrl = 0
            for f in range(60):
                e.step(0, 0, 0, 2)
                if e.s32(ENCOUNTER_STATE) == 4:
                    talk = 1
                    if not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED): ctrl = 1
            row = dict(close='Start' if close == START else 'B', hold=hold, k=k, pre=pre[-5:], act_after_A=act,
                       talk=talk, control_during_talk=ctrl)
            rows.append(row); print(row, flush=True)
os.makedirs('data/ff_seed', exist_ok=True)
json.dump(rows, open('data/ff_seed/window.json', 'w'), indent=1)
print('wrote data/ff_seed/window.json')
