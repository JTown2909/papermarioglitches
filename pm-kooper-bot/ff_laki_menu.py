"""Lakilester ride + world menu pressed around the touch of the Forest Fuzzy (mim_04, JP): find the "battle starts with
the menu still open" state.  Base: /dev/shm/pmbot/laki_ride.st (ff_laki.py: riding Lakilester in the ring; forced:
Lakilester recruited) plus, FORCED here, a Mushroom in the item bag so C-left has a menu to open.
Per case: ride at the Fuzzy (or wait for it: mode 'wait'); the press of BTN starts K game frames after the frame on
which the encounter started in a dry run (K < 0 = before), held H frames.  Detects menu-in-battle: WorldMenuState
(0x8010CEC0, s16) in DELAY/OPEN/HOLD/CLOSE/UNPAUSE or game mode PAUSE/UNPAUSE while gEncounterState is PRE_BATTLE or
the game is in battle.  usage: ff_laki_menu.py WORKER NWORKERS -> data/ff_seed/laki_menu.jsonl"""
import os, sys, json
from fflib import *

W, NW = int(sys.argv[1]), int(sys.argv[2])
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lakimenu%d' % W)
BASE = '/dev/shm/pmbot/laki_ride.st'
BTN = dict(Cr=R_CBUTTON, St=START, Cl=L_CBUTTON, Z=Z, B=B)


def load():
    e.load(BASE)
    e.w16(PLAYER_DATA + 0x1B4, 0x8A)      # FORCED: invItems[0] = Mushroom (C-left needs an item to open)


def drive(mode):
    fz = [q for q in npcs(e) if q['id'] == 1]
    if mode == 'ride' and fz and e.s16(GAME_MODE) == 4 and e.s32(ENCOUNTER_STATE) == 2:
        return stick_world(e, world_yaw_to(player(e), fz[0]['x'], fz[0]['z']))
    return (0, 0)


def enc_frame(mode):
    load()
    for f in range(900):
        x, y = drive(mode)
        e.step(0, x, y, 2)
        if e.s32(ENCOUNTER_STATE) != 2: return f
    return None


def case(mode, E, btn, K, H):
    load()
    hit, first, log = None, None, []
    mn = 0
    for f in range(E + 200):
        x, y = drive(mode)
        b = BTN[btn] if E + K <= f < E + K + H else 0
        e.step(b, x, y, 2)
        wms, gm, enc = e.s16(WORLD_MENU_STATE), e.s16(GAME_MODE), e.s32(ENCOUNTER_STATE)
        mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
        if (wms != 0 or gm in (10, 11)) and (enc in (3, 5) or gm == 8) and hit is None:
            hit = dict(f=f, wms=wms, mode=gm, enc=enc, cnt=e.s8(PS_INPUT_DISABLED_COUNT), psf=hex(e.u32(PLAYER)))
        if gm == 8 and e.s32(0x800DC048) >= 13: break
    s = ff_status(e)
    return dict(mode=mode, E=E, btn=btn, K=K, H=H, hit=hit, min_count=mn, end_mode=s['mode'], bst=s['bst'],
                wms=e.s16(WORLD_MENU_STATE), cnt=s['cnt'], psf=s['psf'], partner=s['partner'], pact=s['pact'])


os.makedirs('data/ff_seed', exist_ok=True)
cases = []
for mode in ('ride', 'wait'):
    for btn in ('Cr', 'St', 'Cl', 'Z', 'B'):
        for K in range(-30, 31):
            for H in (1, 2, 4):
                cases.append((mode, btn, K, H))
E = {}
for i, (mode, btn, K, H) in enumerate(cases):
    if i % NW != W: continue
    if mode not in E: E[mode] = enc_frame(mode)
    if E[mode] is None: continue
    r = case(mode, E[mode], btn, K, H)
    print(json.dumps(r), flush=True)
    with open('data/ff_seed/laki_menu.jsonl', 'a') as fh: fh.write(json.dumps(r) + '\n')
