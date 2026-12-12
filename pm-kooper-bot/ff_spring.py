"""Mt. Lavalava kzn_03 "2nd spring" input-count -1 (JP), and the pause-gap control it gives.
kzn_03/entity.c: EVS_UseSpringA (ScriptSpring at (160, 30, 350)) does DisablePlayerInput(true) and never releases;
it launches Mario onto EVS_UseSpringB (ScriptSpring at (335, 265, 360), in mid-air), whose script never takes a lock
but ends with DisablePlayerInput(false): spring A's lock is paid back by spring B.  Falling onto spring B from the
470 platform above (without using spring A) runs only the release: count -1, input still on.
Setup (RAM, make_state_room.py): warp to kzn_03 entry 2 (the 470 platform), Goombario, GB_StoryProgress 29
(STORY_CH5_SMASHED_ULTRA_BLOCK, so Kolorado stands on the platform).  Everything else is controller input:
run to the west end of the platform (288, 276), hold stick south until Mario drops past the edge, then hold east
(world yaw 90) while falling: he lands on spring B, which throws him back up onto the platform with count -1.
Then Kolorado: Start, Start, A (held 2 frames) as the pause screen closes -> the talk runs with input on.
usage: ff_spring.py [OUT.json]   (start state env SPRING_START, default /dev/shm/seedstates/kzn03_e2_spring29.st)"""
import os, sys, json
from fflib import *
import ff_dupe

START_STATE = os.environ.get('SPRING_START', '/dev/shm/seedstates/kzn03_e2_spring29.st')
KEY = ('mode', 'map', 'x', 'y', 'z', 'act', 'cnt', 'psf', 'enc', 'partner', 'pact')


def run(e, step, note=lambda t: None):
    R = {}
    note('kzn_03 470 platform: run to its west end')
    for x, z in [(400, 250), (300, 260), (288, 276)]:
        go(e, x, z, tol=4 if (x, z) != (288, 276) else 3, step=step)
    R['edge'] = ff_status(e)
    note('drop off the edge (stick south), then hold east while falling onto spring B')
    mn = 0
    for f in range(120):
        p = player(e)
        step(0, *stick_world(e, 180 if p['y'] > 466 else 90))
        mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
        if f > 20 and p['action'] in (0, 1, 2) and e.s8(PS_INPUT_DISABLED_COUNT) < 0:
            break
    for i in range(10): step(0, 0, 0)
    R['after_spring'] = ff_status(e)
    note('spring B released a lock it never took: count -1, input on')
    for f in range(200):
        if e.u32(PLAYER) & PS_FLAG_HAS_CONV_NPC:
            break
        kol = [n for n in npcs(e) if n['id'] == 0]
        step(0, *stick_world(e, world_yaw_to(player(e), kol[0]['x'], kol[0]['z']), 40))
    for i in range(15): step(0, 0, 0)
    R['at_kolorado'] = ff_status(e)
    note('Kolorado: Start, Start, A while the pause menu closes')
    ff_dupe.pause_trick(e, step)
    ctrl, moved = 0, 0
    p0 = player(e)
    for f in range(40):
        step(0, 0, 0)
    for f in range(60):
        step(0, *stick_world(e, 270, 60))
        if e.s32(ENCOUNTER_STATE) == 4 and not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED):
            ctrl = 1
    p1 = player(e)
    R['control_during_talk'] = ctrl
    R['moved_during_talk'] = round(math.hypot(p1['x'] - p0['x'], p1['z'] - p0['z']), 1)
    R['talk_state'] = ff_status(e)
    note('talk still running (encounter TALK) and Mario walks: control during the talk')
    for f in range(900):
        step(A if f % 10 == 5 else 0, 0, 0)
        if f > 60 and e.s32(ENCOUNTER_STATE) == 2:
            break
    for i in range(30): step(0, 0, 0)
    R['end'] = ff_status(e)
    note('talk over: count back to -1')
    for i in range(30): step(0, 0, 0)
    R['min_count_spring'] = mn
    return R


if __name__ == '__main__':
    e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffspring'))
    e.load(START_STATE)
    log = []

    def step(b, x, y):
        e.step(b, x, y, 2)
        s = ff_status(e)
        log.append(dict({k: s[k] for k in KEY}, b=b))

    R = run(e, step, note=lambda t: print('--', len(log), t, flush=True))
    for k, v in R.items():
        print(k, short(v) if isinstance(v, dict) else v)
    if len(sys.argv) > 1:
        tl, last = [], None
        for i, s in enumerate(log):
            k = {kk: s[kk] for kk in s if kk not in ('x', 'y', 'z', 'b')}
            if k != last: tl.append(dict(s, f=i)); last = k
        json.dump(dict(summary={k: ({kk: v[kk] for kk in KEY} if isinstance(v, dict) else v) for k, v in R.items()},
                       transitions=tl), open(sys.argv[1], 'w'), default=str)
