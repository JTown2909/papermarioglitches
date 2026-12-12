"""Targeted timing sweeps for partner abilities / actions that overlap a Fuzzy battle (mim_04, JP).  For each partner
base state (ff_fuzz.py makes them) run at the Fuzzy and press the button when the distance to it drops below D
(D = 20..140), then Run Away; log the input count before/after, the minimum seen, PS flags and partnerActionState.
Candidates from the decomp audit: Goombario tattle (lock taken 3 frames before partnerActionState), Kooper shell toss
(TriggeredBattle -> post_battle re-toss), Bombette blast (unconditional enable at 40 frames, lock released by
pre_battle), spin (Z), jump (A), hammer (B).  usage: ff_targeted.py PARTNER   -> data/ff_seed/targeted_<partner>.jsonl"""
import sys, os, json, math
from fflib import *

who = sys.argv[1]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/targ_%s' % who)
BASE = '/dev/shm/pmbot/fuzzbase_%s.st' % who
BTN = dict(Cd=D_CBUTTON, A=A, B=B, Z=Z)
out = open('data/ff_seed/targeted_%s.jsonl' % who, 'w')
for bname, b in BTN.items():
    for D in range(20, 141, 10):
        for late in (0, 1):
            e.load(BASE)
            mn, pressed, f = 0, None, 0
            while f < 400 and e.s16(GAME_MODE) == 4 and e.s32(ENCOUNTER_STATE) == 2:
                fz = [q for q in npcs(e) if q['id'] == 1]
                p = player(e)
                d = math.hypot(fz[0]['x'] - p['x'], fz[0]['z'] - p['z'])
                x, y = stick_world(e, world_yaw_to(p, fz[0]['x'], fz[0]['z']))
                bb = 0
                if pressed is None and d < D:
                    pressed = f
                if pressed is not None and f in (pressed + late, pressed + late + 1):
                    bb = b
                e.step(bb, x, y, 2); f += 1
                mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
            battled = e.s16(GAME_MODE) != 4 or e.s32(ENCOUNTER_STATE) != 2
            for i in range(60):
                if e.s16(GAME_MODE) == 8: break
                e.step(0, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
            fl = battle_flee(e, None) if e.s16(GAME_MODE) == 8 else 'no battle'
            wait_field(e)
            for i in range(90): e.step(0, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
            s = ff_status(e)
            r = dict(who=who, btn=bname, D=D, late=late, pressed=pressed, battled=battled, flee=fl, min_count=mn,
                     cnt=s['cnt'], psf=s['psf'], pact=s['pact'], partner=s['partner'], act=s['act'])
            print(json.dumps(r), flush=True); out.write(json.dumps(r) + '\n')
