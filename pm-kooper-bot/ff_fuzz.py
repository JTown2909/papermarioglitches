"""Random-input search for any way to unbalance PlayerStatus.inputDisabledCount (mim_04, JP), beyond the Sushie one.
Base states (made here with inputs from the end of ff_dupe.run: inside the ring, count 0, Goombario, then C-right to
Kooper / Bombette / Sushie).  Each episode: 1500 game frames of random field input chosen in 4-30 frame segments:
run at the Fuzzy, random stick, A (jump/talk), B (hammer), Z (spin), C-down (partner ability), C-left / C-right
(item / partner menu, closed with B), Start (pause, closed with Start, sometimes A in the close gap), stick + A.
Battles are run as Run Away (sometimes with a partner switch on the partner's turn).
Flags: any frame with count < 0; and 'stuck' = count > 0 for 90 quiet field frames (positive imbalance).
usage: ff_fuzz.py PARTNER(goombario|kooper|bombette|sushie) SEED N   -> appends data/ff_seed/fuzz.jsonl"""
import sys, os, json, random
from fflib import *
import ff_dupe

who, seed, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
DOWN = dict(goombario=0, kooper=1, bombette=2, sushie=3)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/fuzz_%s_%d' % (who, seed))
BASE0 = '/dev/shm/pmbot/fuzzbase_dupe_end.st'
BASE = '/dev/shm/pmbot/fuzzbase_%s.st' % who
if not os.path.exists(BASE0):
    e.load(ff_dupe.START_STATE)
    ff_dupe.run(e, lambda b, x, y: e.step(b, x, y, 2))
    e.save(BASE0 + '.tmp'); os.replace(BASE0 + '.tmp', BASE0)
if not os.path.exists(BASE):
    e.load(BASE0)
    for i in range(10): e.step(0, 0, 0, 2)
    if DOWN[who]:   # Goombario is already the partner
        e.step(R_CBUTTON, 0, 0, 2)
        for i in range(30): e.step(0, 0, 0, 2)
        for i in range(DOWN[who]):
            e.step(0, 0, -70, 2); e.step(0, 0, -70, 2)
            for j in range(8): e.step(0, 0, 0, 2)
        e.step(A, 0, 0, 2)
        for i in range(120): e.step(0, 0, 0, 2)
    for x, z in TO_FUZZY[:-1]: go(e, x, z)
    e.save(BASE + '.tmp'); os.replace(BASE + '.tmp', BASE)

os.makedirs('data/ff_seed', exist_ok=True)
for t in range(N):
    rng = random.Random(seed * 100000 + t)
    e.load(BASE)
    log, f, quiet, flagged = [], 0, 0, None
    mn = 0
    while f < 1500 and flagged is None:
        if e.s16(GAME_MODE) == 8 or e.s32(ENCOUNTER_STATE) in (3, 5):
            if e.s16(GAME_MODE) == 8:
                sw = rng.choice([None, None, 1, 2, 3]) if who != 'goombario' else rng.choice([None, None, 1, 2])
                log.append(('battle', f, sw))
                if battle_flee(e, sw) is None:
                    log.append(('flee_failed', f)); break
                f += 200
            else:
                e.step(0, 0, 0, 2); f += 1
            continue
        k = rng.choice(['fuzzy', 'stick', 'A', 'B', 'Z', 'Cd', 'Cl', 'Cr', 'start', 'stickA'])
        n = rng.randint(4, 30)
        log.append((k, f, n))
        for i in range(n):
            p = player(e)
            if k == 'fuzzy':
                fz = [q for q in npcs(e) if q['id'] == 1]
                b, (x, y) = 0, stick_world(e, world_yaw_to(p, fz[0]['x'], fz[0]['z'])) if fz else (0, 0)
            elif k == 'stick': b, x, y = 0, rng.randint(-80, 80), rng.randint(-80, 80)
            elif k == 'stickA': b, x, y = (A if i % 3 == 0 else 0), rng.randint(-80, 80), rng.randint(-80, 80)
            elif k == 'A': b, x, y = (A if i == 0 or rng.random() < 0.2 else 0), 0, 0
            elif k == 'B': b, x, y = (B if i == 0 else 0), 0, 0
            elif k == 'Z': b, x, y = (Z if i < 3 else 0), rng.randint(-80, 80), rng.randint(-80, 80)
            elif k == 'Cd': b, x, y = (D_CBUTTON if i == 0 else 0), 0, 0
            elif k == 'Cl': b, x, y = (L_CBUTTON if i == 0 else (B if i == n - 1 else 0)), 0, 0
            elif k == 'Cr': b, x, y = (R_CBUTTON if i == 0 else (B if i == n - 1 else 0)), 0, 0
            else:   # pause, close, maybe A in the gap
                b, x, y = (START if i == 0 else 0), 0, 0
            e.step(b, x, y, 2); f += 1
            c = e.s8(PS_INPUT_DISABLED_COUNT); mn = min(mn, c)
            if c < 0:
                flagged = 'negative'; break
            fl = e.u32(PLAYER)
            if e.s16(GAME_MODE) == 4 and e.s32(ENCOUNTER_STATE) == 2 and not printers(e) and c > 0 and not (fl & PS_FLAG_PAUSED) and player(e)['action'] in (0, 1, 2):
                quiet += 1
                if quiet > 90: flagged = 'stuck_positive'; break
            else:
                quiet = 0
        if k == 'start' and flagged is None and e.s16(GAME_MODE) in (10, 11, 9):
            for i in range(40): e.step(0, 0, 0, 2); f += 1
            e.step(START, 0, 0, 2); f += 1
            gap = rng.randint(0, 8)
            for i in range(gap): e.step(0, 0, 0, 2); f += 1
            if rng.random() < 0.5: e.step(A, 0, 0, 2); e.step(A, 0, 0, 2); f += 2
            log.append(('unpause', f, gap))
            for i in range(30): e.step(0, 0, 0, 2); f += 1
    s = ff_status(e)
    r = dict(who=who, seed=seed, t=t, flagged=flagged, frames=f, min_count=mn, end={k: s[k] for k in ff_dupe.KEY},
             log=log[-25:])
    print(json.dumps(dict(r, log=None)), flush=True)
    with open('data/ff_seed/fuzz.jsonl', 'a') as fh: fh.write(json.dumps(r) + '\n')
    if flagged:
        e.save('/dev/shm/pmbot/fuzz_hit_%s_%d_%d.st' % (who, seed, t))
