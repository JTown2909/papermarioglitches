"""Can the Forever Forest seed dupe be repeated without riding Sushie from a dock again?  (mim_04, JP)
The dupe needs a fresh PlayerStatus.inputDisabledCount = -1 with partnerActionState NONE at Bub-ulb.  The only source
found is Sushie's pre_battle releasing the riding lock while IsRiding is true but no lock is held (the ghost state).
IsRiding (world_sushie, JP 0x802BFE8C) is set only by Sushie's UseAbility: mounting at a dock wall, or the
"resume riding" branch when gGameStatus.keepUsingPartnerOnMapChange is set (her EnterMap script, run by
ExitWalk/EnterWalk only while partnerActionState != NONE).  Sushie's init (run whenever she becomes the partner)
clears it.  Each test below starts from the riding-inside state (ff_make_state.py) and uses controller input only,
except the one marked DIAGNOSTIC.  Writes data/ff_seed/loop.json."""
import os, json
from fflib import *
import ff_dupe

e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffloop'))
S0 = ff_dupe.START_STATE
STEP = lambda b, x, y: e.step(b, x, y, 2)
R = {}


def st():
    s = ff_status(e)
    d = {k: s[k] for k in ff_dupe.KEY}
    d['IsRiding'] = is_riding(e)
    return d


def keep(name, **kw):
    R[name] = kw
    print(name, json.dumps(kw, default=str), flush=True)


def c_right_to(n_down):
    for i in range(10): e.step(0, 0, 0, 2)
    e.step(R_CBUTTON, 0, 0, 2)
    for i in range(30): e.step(0, 0, 0, 2)
    for i in range(n_down):
        e.step(0, 0, -70, 2); e.step(0, 0, -70, 2)
        for j in range(8): e.step(0, 0, 0, 2)
    e.step(A, 0, 0, 2)
    for i in range(120): e.step(0, 0, 0, 2)


def fuzzy_from_bubulb():
    for x, z in TO_FUZZY:
        if go(e, x, z) is None or e.s16(GAME_MODE) != 4: break


# (the ghost state at a gate and through a loading zone: ff_loop2.py)
# 3  battle 2 with a double switch (Sushie -> Goombario -> Sushie): partner unchanged, so nothing is reset
e.load(S0)
ride_to_fuzzy(e); battle_flee(e, None); wait_field(e)
walk_into_fuzzy(e)
r = battle_double_switch_flee(e); wait_field(e)
keep('battle2_double_switch', flee=r, after=st())
# 4  the dupe up to the controllable talk, then C-right to Sushie during the talk; C-down; leave; two more battles
e.load(S0)
runner_setup(e)
for x, z in RING_CW + [(-50, 50)]: go(e, x, z)
approach_bubulb(e)
ff_dupe.pause_trick(e, STEP)
for i in range(20): e.step(0, 0, 0, 2)
ff_dupe.collect_first_seed(e, STEP)
talk = st()
c_right_to(3)
sw = st()
e.step(D_CBUTTON, 0, 0, 2)
for i in range(60): e.step(0, 0, 0, 2)
cd = st()
for x, z in TO_NORTH_GATE: go(e, x, z)
push_gate(e, 0)
through_gate_and_exit(e, 0)
m05 = st()
m = where(e)[:2]
for i in range(400):
    e.step(0, *stick_world(e, 180), 2)
    if e.s16(GAME_MODE) != 4 or where(e)[:2] != m: break
for i in range(400):
    e.step(0, 0, 0, 2)
    if e.s16(GAME_MODE) == 4 and where(e)[:2] == (AREA_MIM, MAP_MIM_04) and e.s8(PS_INPUT_DISABLED_COUNT) <= 0: break
enter_gate(e, 180)
for x, z in FROM_NORTH_GATE: go(e, x, z)
backin = st()
fuzzy_from_bubulb()
walk_into_fuzzy(e); battle_flee(e, None); wait_field(e)
b1 = st()
for x, z in [(150, -310)]: go(e, x, z)
walk_into_fuzzy(e); battle_flee(e, 3); wait_field(e)
keep('switch_to_sushie_during_talk', talk_with_seed1=talk, after_c_right_sushie=sw, after_cdown=cd, in_mim05=m05,
     back_in_ring=backin, after_fuzzy_battle_flee=b1, after_second_battle_switch_flee=st())
os.makedirs('data/ff_seed', exist_ok=True)
json.dump(R, open('data/ff_seed/loop.json', 'w'), indent=1, default=str)
print('wrote data/ff_seed/loop.json')
