"""Control runs for the Forever Forest seed dupe (mim_04, JP).  Each prints and stores the RAM state that decides it.
Writes data/ff_seed/variants.json.
  switch_in_battle1_only : one battle while really riding, switch partner, flee -> count 0 (no imbalance)
  two_battles_no_switch  : battle 1 riding + flee, battle 2 on foot + flee, no switch -> count -1 but partnerActionState
                           stays USE (ghost Sushie), so check_conversation_trigger() refuses every talk
  runner                 : battle 1 + flee, battle 2 with the switch + flee -> count -1, partnerActionState NONE
  plain_talk_at_-1       : runner state, A at Bub-ulb without the pause -> one seed, flag 1, and Mario stays frozen
                           (count -1 with the 0x2000 flag set: nothing re-enables input)
  trick_at_0             : the pause trick in the balanced state (switch_in_battle1_only, walked to Bub-ulb) -> normal
  gate_at_-1             : runner state, use the north gate before talking -> the gate's DisablePlayerInput(true/false)
                           pair leaves the 0x2000 flag set: Mario frozen in the corridor
  zone_at_-1 (DIAGNOSTIC): runner state, Mario placed by RAM write beyond the north gate, walks through the exit ->
                           after the map load the count is 0: the -1 does not survive a loading zone
  resushie_after_dupe    : after the full dupe, C-right to Sushie, touch the Fuzzy, switch to Goombario, flee -> count 0
                           (Sushie's IsRiding was reset when her overlay was loaded again)"""
import os, json
from fflib import *
import ff_dupe

e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffvar'))
S0 = ff_dupe.START_STATE
R = {}


def keep(name, **kw):
    R[name] = {k: (dict((kk, v[kk]) for kk in ff_dupe.KEY) if isinstance(v, dict) else v) for k, v in kw.items()}
    print(name, {k: (short(v) if isinstance(v, dict) else v) for k, v in kw.items()}, flush=True)


def to_bubulb():
    for x, z in RING_CW + [(-50, 50)]:
        go(e, x, z)
    approach_bubulb(e)


# 1
e.load(S0)
ride_to_fuzzy(e); battle_flee(e, 3); wait_field(e)
keep('switch_in_battle1_only', after=ff_status(e))
for i in range(5): e.step(0, 0, 0, 2)
to_bubulb()
pre = ff_status(e)
ff_dupe.pause_trick(e, lambda b, x, y: e.step(b, x, y, 2))
ctrl = 0
for f in range(60):
    e.step(0, 0, 0, 2)
    if e.s32(ENCOUNTER_STATE) == 4 and not (e.u32(PLAYER) & PS_FLAG_INPUT_DISABLED): ctrl = 1
mx = talk_through(e) if e.s32(ENCOUNTER_STATE) != 4 else 0
for f in range(900):
    s = ff_status(e)
    e.step(A if (f % 10 == 5 and s['enc'] == 4) else 0, 0, 0, 2)
    if f > 30 and e.s32(ENCOUNTER_STATE) == 2: break
keep('trick_at_0', before=pre, control_during_talk=ctrl, end=ff_status(e))
# 2
e.load(S0)
r = runner_setup(e, switch_ups=None)
for x, z in RING_CW + [(-50, 50)]: go(e, x, z)
for f in range(120): e.step(0, *stick_world(e, world_yaw_to(player(e), 0, 0), 30), 2)
has = bool(e.u32(PLAYER) & PS_FLAG_HAS_CONV_NPC)
e.step(A, 0, 0, 2)
for i in range(30): e.step(0, 0, 0, 2)
keep('two_battles_no_switch', after2=r['after2'], has_conversation_npc=has, after_A=ff_status(e))
# 3, 4
e.load(S0)
r = runner_setup(e)
e.save('/dev/shm/pmbot/ffvar_runner.st')
keep('runner', after1=r['after1'], after2=r['after2'])
to_bubulb()
mx = talk_through(e)
for i in range(60): e.step(0, *stick_world(e, 90), 2)
keep('plain_talk_at_-1', max_seeds=mx, end_after_holding_stick_60f=ff_status(e))
# 5
e.load('/dev/shm/pmbot/ffvar_runner.st')
for x, z in RING_CW[:6] + TO_NORTH_GATE[3:]: go(e, x, z)   # the long way round: the Fuzzy sits on the short one
pre = ff_status(e)
push_gate(e, 0)
e.step(A, 0, 0, 2)
for i in range(120): e.step(0, 0, 0, 2)
for i in range(60): e.step(0, *stick_world(e, 0), 2)
keep('gate_at_-1', before_gate=pre, end=ff_status(e))
# 6 (diagnostic placement)
e.load('/dev/shm/pmbot/ffvar_runner.st')
e.wf32(PLAYER + PS_POS, 0.0); e.wf32(PLAYER + PS_POS + 8, -500.0)
for i in range(5): e.step(0, 0, 0, 2)
pre = ff_status(e)
for i in range(300):
    e.step(0, *stick_world(e, 0), 2)
    if where(e)[:2] != (AREA_MIM, MAP_MIM_04): break
for i in range(200): e.step(0, 0, 0, 2)
keep('zone_at_-1', placed=pre, arrived=ff_status(e))
# 7
e.load(S0)
out = ff_dupe.run(e, lambda b, x, y: e.step(b, x, y, 2))
for i in range(10): e.step(0, 0, 0, 2)
e.step(R_CBUTTON, 0, 0, 2)
for i in range(30): e.step(0, 0, 0, 2)
for i in range(3):
    e.step(0, 0, -70, 2); e.step(0, 0, -70, 2)
    for j in range(8): e.step(0, 0, 0, 2)
e.step(A, 0, 0, 2)
for i in range(120): e.step(0, 0, 0, 2)
sw = ff_status(e)
for x, z in TO_FUZZY:
    if go(e, x, z) is None or e.s16(GAME_MODE) != 4: break
walk_into_fuzzy(e); battle_flee(e, 3); wait_field(e)
keep('resushie_after_dupe', dupe_end=out['end'], after_switch_to_sushie=sw, after_battle=ff_status(e))
os.makedirs('data/ff_seed', exist_ok=True)
json.dump(R, open('data/ff_seed/variants.json', 'w'), indent=1, default=str)
print('wrote data/ff_seed/variants.json')
