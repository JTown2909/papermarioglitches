"""Rank Chapter 8 statue-room strategies in the long run (kpa_111 Dry Bones, kpa_115 Hammer Bros).
Every sample draws a random gRandSeed (DIAGNOSTIC: stands in for the run's unknown RNG) and random human timing:
  - REACT: a press with nothing to time it against after the room appears: uniform 0..10 frames late;
  - E: a press timed against something visible (Mario's position, a spin ending): 0 (40%), +-1 (20% each), +-2 (10% each).
A strategy maps (rng) -> a program of (buttons, stick_x, stick_y, frames) steps from the room's first frame.
No strategy stands still: either the first press is the reaction (the baseline) or the stick is held through the door
so Mario runs from his first free frame.
  c8_rank.py room strategy[,strategy...] n [nproc]   ->  /dev/shm/c8/rank_<room>_<strategy>.json"""
import os, sys, json, random, math
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
A, Z = 0x80, 0x20
ST = {'111': '/tmp/claude-0/pm/bot1/states/kpa111_e0_in.st', '115': '/tmp/claude-0/pm/bot1/states/kpa115_e0_in.st'}
CTRL = {'111': 11, '115': 0}            # first frame Mario can move (the held stick moves him on CTRL + 1)
def react(r): return r.randint(0, 10)
def E(r): return r.choices([-2, -1, 0, 1, 2], [1, 2, 4, 2, 1])[0]
def mash(dx=0, dy=80, n=10): return [[Z, dx, dy, 1], [0, dx, dy, 1]] * n + [[0, dx, dy, 40]]
def st(deg, m=80): return [int(round(m * math.cos(math.radians(deg)))), int(round(m * math.sin(math.radians(deg))))]

# ---- kpa_115 (control from frame 0): spin (74,27) -> A after 18 -> (79,14) 5 -> right into the statue -> mash Z/up
def k115_tail(r, spin=18):
    return [[A, 79, 14, 1], [0, 79, 14, 5], [0, 80, 0, 121]], spin + E(r)
def k115_base(r, p):              # press Z on reaction (the old route, no buffered stick)
    tail, s = k115_tail(r)
    return [[0, 0, 0, react(r)], [Z, 74, 27, s]] + tail + mash()
def k115_run(r, p):               # stick held through the door: run (74,27), Z after p['r'] frames of running (timed by sight),
    tail, s = k115_tail(r, p.get('L', 18))     # A after p['L'] frames of spin (timed by sight)
    rr = max(1, p['r'] + E(r))
    return [[0, 74, 27, CTRL['115'] + rr], [Z, 74, 27, s]] + tail + mash()
def k115_runnj(r, p):             # run, then spin with no jump: hold (79,14) from the Z (one timed press fewer)
    rr = max(1, p['r'] + E(r))
    return [[0, 74, 27, CTRL['115'] + rr], [Z, 79, 14, 150]] + mash()
def k115_ground(r, p):            # grounded: held stick (20 deg) through the door, run p['r'] frames, Z; the spin itself
    rr = max(1, p['r'] + E(r))      # carries Mario into the statue face; switch to straight right (timed by sight) and push
    sw = max(4, p.get('sw', 12) + E(r))
    return [[0, *st(p.get('deg', 20)), CTRL['115'] + rr], [Z, *st(p.get('deg', 20)), sw], [0, 80, 0, 140 - sw]] + mash()
def k115_groundr(r, p):           # grounded, Z on reaction (no held stick)
    sw = max(4, p.get('sw', 12) + E(r))
    return [[0, 0, 0, react(r)], [Z, *st(p.get('deg', 20)), sw], [0, 80, 0, 140 - sw]] + mash()
def k115_runang(r, p):            # same, but the run is aimed elsewhere (deg) before turning into the spin line
    tail, s = k115_tail(r)
    rr = max(1, p['r'] + E(r))
    return [[0, *st(p['deg']), CTRL['115'] + rr], [Z, 74, 27, s]] + tail + mash()
def k115_pure(r, p):              # run all the way (no spin): deterministic start; turn into the statue line by sight
    t = max(1, p['t'] + E(r))
    return [[0, *st(p['deg']), CTRL['115'] + t], [0, 80, 0, 400]] + mash()

# ---- kpa_111 (control from frame 11): spin (78,17) 22 -> A -> (75,27) 25 -> (80,20) into the statue -> mash Z/up
def k111_tail(r):
    return [[A, 75, 27, 1], [0, 75, 27, 25 + E(r)], [0, 80, 20, 136]], 22 + E(r)
def k111_base(r, p):
    tail, s = k111_tail(r)
    return [[0, 0, 0, CTRL['111'] + react(r)], [Z, 78, 17, s]] + tail + mash()
def k111_run(r, p):
    tail, s = k111_tail(r)
    rr = max(1, p['r'] + E(r))
    return [[0, 78, 17, CTRL['111'] + rr], [Z, 78, 17, s]] + tail + mash()
def k111_runend(r, p):           # run start + a different first move at control return
    tail, s = k111_tail(r)
    rr = max(1, p['r'] + E(r))
    return [[0, 78, 17, CTRL['111'] + rr], [Z, 78, 17, s]] + tail + mash(*st(p['deg']))

STRATS = {'k115_base': k115_base, 'k115_run': k115_run, 'k115_runang': k115_runang, 'k115_runnj': k115_runnj, 'k115_ground': k115_ground, 'k115_groundr': k115_groundr, 'k115_pure': k115_pure,
          'k111_base': k111_base, 'k111_run': k111_run, 'k111_runend': k111_runend}

def parse(name):                  # e.g. k115_run:r=6  or  k115_runang:r=6:deg=40
    f, *kv = name.split(':'); return f, {k: int(v) for k, v in (x.split('=') for x in kv)}
def work(args):
    room, name, idx = args
    global _R
    from c8_sim import Room
    if '_R' not in globals(): _R = Room(ST[room])
    _R.state = ST[room]; f, p = parse(name); out = []
    for i in idx:
        r = random.Random(hash((room, name, i)) & 0xffffffff)
        seed = r.getrandbits(32); prog = STRATS[f](r, p)
        o, fr, tr = _R.run(prog, seed, maxf=1200)
        out.append([i, o, fr])
    return out
if __name__ == '__main__':
    room, names, n = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3]); npr = int(sys.argv[4]) if len(sys.argv) > 4 else 4
    jobs = [(room, nm, list(range(k, n, npr))) for nm in names for k in range(npr)]
    with Pool(npr) as pool: res = pool.map(work, jobs)
    for nm in names:
        rows = sum([res[j] for j, jb in enumerate(jobs) if jb[1] == nm], [])
        ok = [fr for _, o, fr in rows if o == 'exit']
        s = {'room': room, 'strategy': nm, 'n': len(rows), 'ok': len(ok), 'p': len(ok) / len(rows),
             'meanExit': sum(ok) / len(ok) if ok else None, 'outcomes': {o: sum(1 for x in rows if x[1] == o) for o in set(x[1] for x in rows)}}
        json.dump(s, open('/dev/shm/c8/rank_%s_%s.json' % (room, nm.replace(':', '_').replace('=', '')), 'w'))
        print(json.dumps(s))
