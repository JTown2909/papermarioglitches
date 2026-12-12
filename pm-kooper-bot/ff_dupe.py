"""Forever Forest (mim_04) Bub-ulb Magical Seed dupe, JP 1.0: the runner's method, with real controller inputs from a
riding-inside-the-ring start state (ff_make_state.py writes it; that script lists what is forced).

Phases (all controller input, camera-aware stick):
  1  ride Sushie (on land) into the Forest Fuzzy -> battle 1 -> Strategies -> Run Away (mash A)
     Sushie's pre_battle sees IsRiding: enable_player_input() (pays back the ride's disable), shouldResumeAbility.
     After the flee Sushie can't remount on land: Mario walks, partnerActionState stays USE, IsRiding stays true.
  2  walk into the Fuzzy again -> battle 2 -> Z (partner first) -> Strategies -> Change Member -> Goombario,
     then Mario: Strategies -> Run Away.  Sushie's pre_battle runs again with IsRiding still true and calls
     enable_player_input() for a disable that no longer exists; the switch clears partnerActionState.
     After the flee PlayerStatus.inputDisabledCount = -1 (input works: the 0x2000 flag is clear).
  3  run the ring clockwise and up the ramp to Bub-ulb (no gate, no loading zone: either would undo the -1)
  4  Start (pause), Start (close the pause screen), A held 2 frames from the 2nd world frame after the pause screen.
     With the -1, the pause screen's own enable brings the count to 0 while WorldMenuState is still in its 10-frame
     UNPAUSE wait (PS_FLAG_PAUSED set): A is read, check_conversation_trigger() starts the talk (hitType) but
     PAUSED blocks the TALK action, so the same A is a jump.  Then the UNPAUSE wait ends with enable_player_input():
     the conversation's own disable is cancelled and Mario has control for the whole talk.
  5  A (talk/jump) until 000F closes, A on the "got item" popup -> AddKeyItem: seed 1, GF flag still 0, MSG 0010 up
  6  run to the north gate, A (the gate script moves Mario out), north into the exit -> mim_05: the map load kills
     Bub-ulb's script inside SpeakToPlayer(0010), before Set(GF_MIM04_Gift_MagicalSeed3)
  7  south straight back into mim_04, A at the north gate, run to Bub-ulb, talk normally -> seed 2, flag 1
usage: ff_dupe.py [OUT.json]  (OUT.json: summary + every frame where the RAM state changed)   (env FF_START overrides the start state)"""
import sys, os, json
from fflib import *

START_STATE = os.environ.get('FF_START', '/dev/shm/seedstates/ff_mim04_ride_in.st')
KEY = ('mode', 'map', 'x', 'y', 'z', 'act', 'cnt', 'psf', 'enc', 'sub', 'hit', 'partner', 'pact', 'acting', 'flag',
       'seeds', 'bst')


def pause_trick(e, step, a_frame=1, close=START, hold=2):
    """Start, 45 frames, close the pause screen, then A (held `hold` frames: a 1-frame press is not read on some
    frames, see ff_window.py) starting a_frame frames after world mode is back"""
    step(START, 0, 0)
    for i in range(45): step(0, 0, 0)
    step(close, 0, 0)
    for i in range(60):
        if e.s16(GAME_MODE) == 4:
            break
        step(0, 0, 0)
    for i in range(a_frame - 1): step(0, 0, 0)
    for i in range(hold): step(A, 0, 0)


def collect_first_seed(e, step, cap=900):
    """A every 30 frames (talks to/jumps at Bub-ulb, pages 000F, dismisses the got-item popup) until AddKeyItem ran"""
    for f in range(cap):
        if n_seed3(e) >= 1:
            break
        step(A if f % 30 == 29 else 0, 0, 0)
    for i in range(8): step(0, 0, 0)


def run(e, step, note=lambda t: None):
    out = {}
    note('ride Sushie (on land) into the Fuzzy: battle 1')
    out['touch1'] = ride_to_fuzzy(e, step=step)
    note('battle 1: Mario Strategies -> Run Away')
    out['flee1'] = battle_flee(e, None, step=step)
    out['field1'] = wait_field(e, step=step); out['after1'] = ff_status(e)
    note('back on foot (ghost Sushie: partnerActionState USE); touch the Fuzzy again: battle 2')
    out['touch2'] = walk_into_fuzzy(e, step=step)
    note('battle 2: Z, partner Strategies -> Change Member -> Goombario, then Mario Run Away')
    out['flee2'] = battle_flee(e, 3, step=step)
    out['field2'] = wait_field(e, step=step); out['after2'] = ff_status(e)
    note('inputDisabledCount = -1; run the ring to Bub-ulb (no gate/zone)')
    for x, z in RING_CW + [(-50, 50)]:
        go(e, x, z, step=step)
    approach_bubulb(e, step=step)
    out['at_bubulb'] = ff_status(e)
    note('Start, Start, A while the pause menu closes')
    pause_trick(e, step)
    for i in range(20): step(0, 0, 0)
    out['trick'] = ff_status(e)
    note('talk runs with Mario in control (count 0, flag 0x2000 clear)')
    collect_first_seed(e, step)
    out['seed1'] = ff_status(e)
    note('seed 1 added, GF flag 0, MSG 0010 open: run to the north gate')
    for x, z in TO_NORTH_GATE:
        go(e, x, z, step=step)
    push_gate(e, 0, step=step)
    note('A at the gate (0010 stays open), north exit -> mim_05 kills the script before Set')
    out['out'] = through_gate_and_exit(e, 0, step=step)
    out['in_mim05'] = ff_status(e)
    note('mim_05: straight back south into mim_04')
    m = where(e)[:2]
    for i in range(400):
        step(0, *stick_world(e, 180))
        if e.s16(GAME_MODE) != 4 or where(e)[:2] != m:
            break
    for i in range(400):
        step(0, 0, 0)
        if e.s16(GAME_MODE) == 4 and where(e)[:2] == (AREA_MIM, MAP_MIM_04) and e.s8(PS_INPUT_DISABLED_COUNT) <= 0:
            break
    out['back'] = ff_status(e)
    note('back in mim_04: GF flag still 0; through the north gate to Bub-ulb')
    enter_gate(e, 180, step=step)
    for x, z in FROM_NORTH_GATE:
        go(e, x, z, step=step)
    approach_bubulb(e, step=step)
    note('talk again: Bub-ulb gives the seed a second time')
    out['max_seeds_talk2'] = talk_through(e, step=step)
    for i in range(30): step(0, 0, 0)
    out['end'] = ff_status(e)
    note('two Magical Seeds held, GF flag 1')
    for i in range(45): step(0, 0, 0)
    return out


if __name__ == '__main__':
    e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffdupe'))
    e.load(START_STATE)
    log = []

    def step(b, x, y):
        e.step(b, x, y, 2)
        s = ff_status(e)
        log.append(dict({k: s[k] for k in KEY}, b=b, boxes=[p[1] for p in s['pr']]))

    out = run(e, step, note=lambda t: print('--', len(log), t, flush=True))
    for k, v in out.items():
        print(k, short(v) if isinstance(v, dict) else v)
    if len(sys.argv) > 1:
        os.makedirs(os.path.dirname(sys.argv[1]) or '.', exist_ok=True)
        tl, last = [], None
        for i, s in enumerate(log):   # transitions only: frames where anything but the position changed
            k = {kk: s[kk] for kk in s if kk not in ('x', 'y', 'z', 'b')}
            if k != last:
                tl.append(dict(s, f=i)); last = k
        json.dump(dict(summary={k: ({kk: v[kk] for kk in KEY} if isinstance(v, dict) else v) for k, v in out.items()},
                       transitions=tl), open(sys.argv[1], 'w'), default=str)
        print('wrote', sys.argv[1], len(log), 'frames')
