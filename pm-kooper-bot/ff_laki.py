"""Lakilester riding vs. the input-lock counter (JP, mim_04 with the Forest Fuzzy).
Setup (RAM, forced): from ff_mim04_ride_in.st, battle 1 with a switch to Goombario + flee (count 0, on foot in the
ring), then Lakilester marked recruited (PlayerData.partners[8]); then inputs: C-right -> Lakilester, C-down to ride.
Lakilester's world BSS (JP, overlay at 0x802BD100): LockingPlayerInput 0x802BFE94, PlayerCollisionDisabled
0x802BFE98, MountState 0x802BFE9C (US 0x802BFF04.. minus 0x70).
Each case: ride at the Fuzzy; at offset K game frames from the frame the touch starts the encounter (negative =
before) do PRE (C-right partner menu -> partner D / C-left item menu closed with B / Start-Start pause / B / C-down);
in battle Run Away, optionally switching partner first (BSW); after the field is back, at offset K2 do POST (same
menu actions).  Logged: the minimum count over the case, the count/flags/partner state at the end, Laki's flags.
usage: ff_laki.py WORKER NWORKERS   -> data/ff_seed/laki.jsonl (appends)"""
import os, sys, json, itertools, random
from fflib import *

LAKI_LOCK, LAKI_COLL, LAKI_MOUNT = 0x802BFE94, 0x802BFE98, 0x802BFE9C
W, NW = int(sys.argv[1]), int(sys.argv[2])
e = Emu('pm-jp.z64', '/dev/shm/pmbot/laki%d' % W)
BASE = '/dev/shm/pmbot/laki_ride.st'
MENU_DOWN = dict(goombario=0, kooper=1, bombette=2, sushie=3, lakilester=4)   # C-right list, cursor starts on current


def laki():
    if e.s8(CUR_PARTNER) != 8: return None
    return [e.u32(LAKI_LOCK), e.u32(LAKI_COLL), e.u32(LAKI_MOUNT)]


def mk_base():
    e.load('/dev/shm/seedstates/ff_mim04_ride_in.st')
    ride_to_fuzzy(e); battle_flee(e, 3); wait_field(e)
    for x, z in [(330, -130), (340, 0)]: go(e, x, z)
    e.w8(PLAYER_DATA + 0x14 + 8 * 8, 1)          # FORCED: Lakilester recruited
    for i in range(10): e.step(0, 0, 0, 2)
    menu('cr', 'lakilester', cur='goombario')
    for i in range(30): e.step(0, 0, 0, 2)
    e.step(D_CBUTTON, 0, 0, 2)
    for i in range(120): e.step(0, 0, 0, 2)
    e.save(BASE + '.tmp'); os.replace(BASE + '.tmp', BASE)


def menu(kind, target=None, cur='lakilester'):
    """open a world menu and act in it (each a few frames apart; inputs are ignored if the menu didn't open)"""
    if kind == 'cr':
        e.step(R_CBUTTON, 0, 0, 2)
        for i in range(30): e.step(0, 0, 0, 2)
        d = MENU_DOWN[target] - MENU_DOWN[cur]
        for i in range(abs(d)):
            e.step(0, 0, -70 if d > 0 else 70, 2); e.step(0, 0, -70 if d > 0 else 70, 2)
            for j in range(8): e.step(0, 0, 0, 2)
        e.step(A, 0, 0, 2)
    elif kind == 'cl':
        e.step(L_CBUTTON, 0, 0, 2)
        for i in range(30): e.step(0, 0, 0, 2)
        e.step(B, 0, 0, 2)
    elif kind == 'start':
        e.step(START, 0, 0, 2)
        for i in range(40): e.step(0, 0, 0, 2)
        e.step(START, 0, 0, 2)
    elif kind == 'b':
        e.step(B, 0, 0, 2)
    elif kind == 'cd':
        e.step(D_CBUTTON, 0, 0, 2)


def cur_name():
    return {1: 'goombario', 2: 'kooper', 3: 'bombette', 7: 'sushie', 8: 'lakilester'}.get(e.s8(CUR_PARTNER), 'goombario')


def touch_frame():
    e.load(BASE)
    for f in range(600):
        if e.s32(ENCOUNTER_STATE) != 2: return f
        fz = [q for q in npcs(e) if q['id'] == 1]
        e.step(0, *stick_world(e, world_yaw_to(player(e), fz[0]['x'], fz[0]['z'])), 2)
    return None


def case(K, pre, target, bsw, K2, post, target2):
    e.load(BASE)
    T = TF + K
    mn = 0; trace = []
    f = 0
    while f < 900:
        if e.s16(GAME_MODE) == 8: break
        if f == T and pre:
            menu(pre, target, cur_name())
        fz = [q for q in npcs(e) if q['id'] == 1]
        if e.s16(GAME_MODE) == 4 and e.s32(ENCOUNTER_STATE) == 2 and fz:
            e.step(0, *stick_world(e, world_yaw_to(player(e), fz[0]['x'], fz[0]['z'])), 2)
        else:
            e.step(0, 0, 0, 2)
        f += 1
        mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
    battle = e.s16(GAME_MODE) == 8
    if battle:
        ups = {'goombario': 3, 'kooper': 2, 'bombette': 1, None: None}   # partner list in battle: from Lakilester (5th)
        r = battle_flee(e, None if bsw is None else ups.get(bsw, None) + 1)
        wait_field(e)
    for k in range(K2):
        e.step(0, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
    if post:
        menu(post, target2, cur_name())
    for k in range(150):   # stop before a second encounter starts (the Fuzzy re-engages after the flee)
        if e.s16(GAME_MODE) != 4 or e.s32(ENCOUNTER_STATE) != 2: break
        e.step(0, 0, 0, 2); mn = min(mn, e.s8(PS_INPUT_DISABLED_COUNT))
    s = ff_status(e)
    return dict(K=K, pre=pre, target=target, bsw=bsw, K2=K2, post=post, target2=target2, battle=battle,
                min_count=mn, cnt=s['cnt'], psf=s['psf'], act=s['act'], partner=s['partner'], pact=s['pact'],
                acting=s['acting'], mode=s['mode'], laki=laki())


if not os.path.exists(BASE):
    if W == 0:
        mk_base()
    else:
        while not os.path.exists(BASE): e.step(0, 0, 0, 2)
TF = touch_frame()
cases = []
for K in range(-14, 5):
    for pre, tg in [('cr', 'goombario'), ('cr', 'kooper'), ('cr', 'sushie'), ('cr', 'lakilester'), ('cl', None),
                    ('start', None), ('b', None), ('cd', None)]:
        cases.append((K, pre, tg, None, 0, None, None))
for bsw in ['goombario', 'kooper', 'bombette', None]:
    for K2 in (0, 1, 2, 3, 5, 8, 12, 20, 40):
        for post, tg in [(None, None), ('cr', 'goombario'), ('cr', 'lakilester'), ('cr', 'sushie'), ('start', None),
                         ('cd', None), ('b', None), ('cl', None)]:
            cases.append((None, None, None, bsw, K2, post, tg))
rng = random.Random(7)
for i in range(150):
    cases.append((rng.randint(-14, 4), *rng.choice([('cr', 'goombario'), ('cr', 'kooper'), ('cl', None), ('start', None), ('b', None), (None, None)]),
                  rng.choice(['goombario', 'kooper', 'bombette', None]), rng.choice([0, 2, 5, 10, 30]),
                  *rng.choice([('cr', 'goombario'), ('cr', 'lakilester'), ('start', None), ('cd', None), (None, None)])))
os.makedirs('data/ff_seed', exist_ok=True)
for i, c in enumerate(cases):
    if i % NW != W: continue
    K, pre, tg, bsw, K2, post, tg2 = c
    if K is None: K = 99999
    r = case(K, pre, tg, bsw, K2, post, tg2)
    r['touch_frame'] = TF
    print(json.dumps(r), flush=True)
    with open('data/ff_seed/laki.jsonl', 'a') as fh: fh.write(json.dumps(r) + '\n')
