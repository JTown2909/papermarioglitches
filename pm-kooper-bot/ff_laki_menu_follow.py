"""Follow-up of the Lakilester "battle with the world menu still open" state (mim_04, JP): from the battle start
(Mario's first menu) with the C-right partner popup or the C-left item popup still in WorldMenuState HOLD, try every
battle choice x every field choice and log the input count.  The in-battle start states are made by
ff_laki_menu.py's K=0 press (C-right / C-left on the encounter frame while riding Lakilester), replayed here:
  base /dev/shm/pmbot/laki_ride.st (+ FORCED Mushroom in the item bag), ride at the Fuzzy, press on frame 26.
Battle choices: Run Away; switch partner (Goombario/Kooper/Bombette/Sushie) then Run Away.
Field choices (after the field is back): B (cancel the popup), A (pick the cursor entry), stick down 1-4 + A,
nothing for 300 frames, C-down, Start.  -> data/ff_seed/laki_menu_follow.jsonl"""
import os, sys, json
from fflib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/lmfollow')
LAKI_LOCK, LAKI_MOUNT = 0x802BFE94, 0x802BFE9C


def make(btn):
    e.load('/dev/shm/pmbot/laki_ride.st')
    e.w16(PLAYER_DATA + 0x1B4, 0x8A)                 # FORCED: a Mushroom so C-left opens
    for f in range(26):
        fz = [q for q in npcs(e) if q['id'] == 1]
        e.step(0, *stick_world(e, world_yaw_to(player(e), fz[0]['x'], fz[0]['z'])), 2)
    e.step(btn, 0, 0, 2)
    assert e.s32(ENCOUNTER_STATE) == 3 and e.s16(WORLD_MENU_STATE) == 1, 'menu-in-battle state not reached'
    for f in range(400):
        e.step(0, 0, 0, 2)
        if e.s16(GAME_MODE) == 8 and e.s32(BSTATE) == 13: break
    p = '/dev/shm/pmbot/lmf_%x.st' % btn
    e.save(p)
    return p


rows = []
out = open('data/ff_seed/laki_menu_follow.jsonl', 'w')
for bname, btn in (('Cr', R_CBUTTON), ('Cl', L_CBUTTON)):
    st = make(btn)
    for bsw in (None, 4, 3, 2, 1):           # stick-ups from Lakilester in the battle partner list
        for fc in ('B', 'A', 'd1A', 'd2A', 'd3A', 'd4A', 'wait', 'Cd', 'St'):
            e.load(st)
            mn = 0; trace = []
            battle_flee(e, bsw)
            wait_field(e)
            seq = {'B': [(B, 1)], 'A': [(A, 1)], 'wait': [], 'Cd': [(D_CBUTTON, 1)], 'St': [(START, 1), (0, 40), (START, 1)]}
            if fc.startswith('d'):
                seq = [(-1, int(fc[1]))] + [(A, 1)]
            else:
                seq = seq[fc]
            for b, n in seq:
                if b == -1:
                    for i in range(n):
                        e.step(0, 0, -70, 2); e.step(0, 0, -70, 2)
                        for j in range(8): e.step(0, 0, 0, 2)
                else:
                    for i in range(n): e.step(b, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
            for i in range(300):
                e.step(0, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
                if e.s32(ENCOUNTER_STATE) == 3: break
            s = ff_status(e)
            r = dict(menu=bname, battle_switch_ups=bsw, field=fc, min_count=mn, cnt=s['cnt'], psf=s['psf'],
                     wms=e.s16(WORLD_MENU_STATE), enc=s['enc'], partner=s['partner'], pact=s['pact'], act=s['act'],
                     laki=[e.u32(LAKI_LOCK), e.u32(LAKI_MOUNT)] if s['partner'] == 8 else None)
            print(json.dumps(r), flush=True); out.write(json.dumps(r) + '\n')
