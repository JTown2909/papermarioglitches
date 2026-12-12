"""Second set of loop tests (Forever Forest seed dupe, JP): keep Sushie the whole time (the runner's variant), and the
ghost-Sushie state at a gate / through a loading zone.  Start: riding-inside state (ff_make_state.py); controller
input only except the test marked DIAGNOSTIC.  Writes data/ff_seed/loop2.json."""
import os, json
from fflib import *
import ff_dupe

e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffloop2'))
S0 = ff_dupe.START_STATE
STEP = lambda b, x, y: e.step(b, x, y, 2)
R = {}


def st():
    s = ff_status(e)
    d = {k: s[k] for k in ff_dupe.KEY}
    d['IsRiding'] = is_riding(e); d['has_conv_npc'] = int(bool(e.u32(PLAYER) & PS_FLAG_HAS_CONV_NPC))
    d['world_menu_paused'] = int(bool(e.u32(PLAYER) & PS_FLAG_PAUSED))
    return d


def keep(name, **kw):
    R[name] = kw
    print(name, json.dumps(kw, default=str), flush=True)


def to_bubulb():
    for x, z in RING_CW + [(-50, 50)]: go(e, x, z)
    for f in range(60): e.step(0, *stick_world(e, world_yaw_to(player(e), 0, 0), 30), 2)
    for i in range(15): e.step(0, 0, 0, 2)


def start_and_a():
    """Start (pause attempt), wait, Start, A held 2 frames, then 40 frames: report whether a pause/talk happened"""
    modes = set()
    e.step(START, 0, 0, 2)
    for i in range(45): e.step(0, 0, 0, 2); modes.add(e.s16(GAME_MODE))
    e.step(START, 0, 0, 2)
    for i in range(10): e.step(0, 0, 0, 2); modes.add(e.s16(GAME_MODE))
    e.step(A, 0, 0, 2); e.step(A, 0, 0, 2)
    enc = set()
    for i in range(60): e.step(0, 0, 0, 2); enc.add(e.s32(ENCOUNTER_STATE))
    return sorted(modes), sorted(enc)


# A: ghost state right after battle 1: straight north to the north gate (before the Fuzzy's cooldown ends), A
e.load(S0)
ride_to_fuzzy(e); battle_flee(e, None); wait_field(e)
for x, z in [(150, -330), (0, -345), (0, -385)]: go(e, x, z)
push_gate(e, 0)
g0 = st()
e.step(A, 0, 0, 2)
for i in range(90): e.step(0, 0, 0, 2)
for i in range(60): e.step(0, *stick_world(e, 0), 2)
keep('ghost_at_gate', at_gate=g0, after_A_then_north_60f=st())
# B (DIAGNOSTIC): the same ghost Mario placed past the gate walks into the north exit and back
e.wf32(PLAYER + PS_POS, 0.0); e.wf32(PLAYER + PS_POS + 8, -500.0)
for i in range(5): e.step(0, 0, 0, 2)
placed = st()
for i in range(300):
    e.step(0, *stick_world(e, 0), 2)
    if where(e)[:2] != (AREA_MIM, MAP_MIM_04): break
for i in range(250): e.step(0, 0, 0, 2)
arr = st()
for i in range(400):
    e.step(0, *stick_world(e, 180), 2)
    if e.s16(GAME_MODE) != 4 or where(e)[:2] != tuple(arr['map']): break
for i in range(250): e.step(0, 0, 0, 2)
back = st()
for i in range(120): e.step(0, *stick_world(e, 180), 2)
keep('ghost_through_zone_DIAGNOSTIC', placed=placed, arrived_mim05=arr, back_in_mim04=back, after_120f_south=st())
# C: keep Sushie: battle 1 riding, battle 2 and 3 on foot, never switch; try pause/talk at Bub-ulb after each
e.load(S0)
ride_to_fuzzy(e); battle_flee(e, None); wait_field(e)
walk_into_fuzzy(e); battle_flee(e, None); wait_field(e)
after2 = st()
e.save('/dev/shm/pmbot/ffloop2_b2.st')
to_bubulb()
at_b = st()
modes, enc = start_and_a()
keep('keep_sushie_2_battles', after_battle2=after2, at_bubulb=at_b, start_A_modes=modes, start_A_enc=enc, end=st())
e.load('/dev/shm/pmbot/ffloop2_b2.st')
for i in range(5): e.step(0, 0, 0, 2)
walk_into_fuzzy(e); battle_flee(e, None); wait_field(e)
after3 = st()
to_bubulb()
modes, enc = start_and_a()
keep('keep_sushie_3_battles', after_battle3=after3, start_A_modes=modes, start_A_enc=enc, end=st())
# D: battle 3 with the switch (count -2, partnerActionState NONE): pause trick at Bub-ulb
e.load('/dev/shm/pmbot/ffloop2_b2.st')
for i in range(5): e.step(0, 0, 0, 2)
walk_into_fuzzy(e); battle_flee(e, 3); wait_field(e)
after3s = st()
to_bubulb()
at_b = st()
ff_dupe.pause_trick(e, STEP)
ctrl = 0
for f in range(60):
    e.step(0, 0, 0, 2)
    if e.s32(ENCOUNTER_STATE) == 4 and not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED): ctrl = 1
mid = st()
for i in range(120): e.step(0, *stick_world(e, 90), 2)
keep('three_battles_switch_in_3rd', after_battle3=after3s, at_bubulb=at_b, control_during_talk=ctrl, after_trick=mid,
     after_120f_stick=st())
os.makedirs('data/ff_seed', exist_ok=True)
json.dump(R, open('data/ff_seed/loop2.json', 'w'), indent=1, default=str)
print('wrote data/ff_seed/loop2.json')
