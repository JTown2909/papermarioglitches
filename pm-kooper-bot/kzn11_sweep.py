"""kzn_11 closed-loop tolerance sweeps: how far each human cue can be off and still pass.
left crossing (from the entry state): platform-gap thresholds G1/G2 (when you start running).
island (from the landing state, default bubbles): mount spot, spin cadence, lane, start delay k."""
import sys, os, json
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
LAND = os.environ.get('KZN11_LAND', '/dev/shm/kzn11/land.st')
E = None

def job(a):
    global E
    from kzn11_lib import make_emu, left_crossing, island_right, STATE
    if E is None: E = make_emu('sw%d' % os.getpid())
    kind, kw = a
    if kind == 'left':
        E.load(STATE); ok, f, jf, _ = left_crossing(E, **kw)
        return kind, kw, ('ok' if ok else 'fail', f, jf)
    E.load(LAND); r = island_right(E, **kw)
    return kind, kw, (r['result'], r['f'], {k: round(v, 1) for k, v in (r.get('mind') or {}).items()})

if __name__ == '__main__':
    jobs = [] if os.environ.get('NOLEFT') else [('left', {'G1': g}) for g in range(50, 101, 5)] + [('left', {'G2': g}) for g in range(55, 106, 5)]
    jobs += [('island', {'k': 12, 'mount_x': x, 'mount_z': z}) for x in range(376, 405, 4) for z in (50, 55, 60, 65, 70)]
    jobs += [('island', {'k': 12, 'spin_every': s}) for s in range(18, 27)]
    jobs += [('island', {'k': 12, 'lane': l}) for l in (50, 55, 60, 65, 70, 73)]
    jobs += [('island', {'k': k}) for k in (0, 2, 4, 6, 18, 20, 22, 25, 30)]
    with Pool(4) as p:
        for kind, kw, r in p.imap(job, jobs):
            print(kind, json.dumps(kw), *r, flush=True)
