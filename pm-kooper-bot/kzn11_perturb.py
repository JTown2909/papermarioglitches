"""kzn_11 route robustness: replay route_k12.json with single-event and combined timing errors.
usage: kzn11_perturb.py ROUTE.json [NRANDOM]"""
import sys, json, random, copy
from multiprocessing import Pool
sys.path.insert(0, '/home/user/papermarioglitches/pm-kooper-bot')
from kzn11_lib import *

R = json.load(open(sys.argv[1]))
R = R + [R[-1]] * 40          # slack so late variants can still reach the exit

def bshift(r, f, d):           # move the boundary at index f (input change) by d frames
    r = copy.deepcopy(r); A, B = r[f - 1], r[f]
    if d > 0: r[f:f + d] = [A] * d
    elif d < 0: r[f + d:f] = [B] * (-d)
    return r

def pshift(r, s, e, d):        # move a button press held on frames s..e by d, stick untouched
    r = copy.deepcopy(r); bits = r[s][0]
    for i in range(s, e + 1): r[i][0] &= ~bits
    for i in range(s + d, e + 1 + d): r[i][0] |= bits
    return r

def ishift(r, f, d):           # insert (d>0) idle-copies / delete (d<0) frames before index f: shifts everything after
    r = copy.deepcopy(r)
    if d > 0: r[f:f] = [list(r[f - 1])] * d
    elif d < 0: del r[f + d:f]
    return r

EVENTS = [('run onto ledge', 'b', 55, None), ('jump to platform 1', 'p', 66, 77),
          ('run on platform', 'b', 193, None), ('jump to island', 'p', 208, 219),
          ('island start (k)', 'i', 235, None)] + \
         [('spin Z#%d' % (j + 1), 'p', f, f) for j, f in enumerate((235, 255, 275, 295, 313))] + \
         [('stop & mount', 'i', 363, None), ('C-down', 'p', 369, 374)]

def apply(r, kind, f, g, d):
    return bshift(r, f, d) if kind == 'b' else pshift(r, f, g, d) if kind == 'p' else ishift(r, f, d)

E = None
def job(a):
    global E
    name, r = a
    if E is None: E = make_emu('pt%d' % os.getpid())
    return name, replay(E, r)

if __name__ == '__main__':
    jobs = [('base', R)]
    for name, k, f, g in EVENTS:
        for d in (-2, -1, 1, 2):
            jobs.append(('%s %+d' % (name, d), apply(R, k, f, g, d)))
    rnd = random.Random(7)
    for t in range(int(sys.argv[2]) if len(sys.argv) > 2 else 0):
        r = R; ds = []
        for name, k, f, g in reversed(EVENTS):     # apply later events first so indices stay valid
            d = rnd.choice((-1, 0, 0, 1)); ds.append(d)
            if d: r = apply(r, k, f, g, d)
        jobs.append(('random#%d %s' % (t, ''.join('%+d' % d for d in reversed(ds))), r))
    with Pool(4) as p:
        res = p.map(job, jobs, chunksize=1)
    ok = 0
    for name, (out, fr) in res:
        print('%-34s %-6s %d' % (name, out, fr)); ok += out == 'exit'
    print('exit %d/%d' % (ok, len(res)))
