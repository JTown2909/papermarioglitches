"""usage (cwd = bot copy): isk05_pin.py OUT.json - wall-pinned attempts at the lower (near-camera) door jamb of isk_05
(498,-287) with the door shut. From the NS reachable spots nearest the jamb, Mario holds the stick into the jamb (or
square into the back wall, or into the landing's side face) for P frames, then turns to every DSTEP deg and walks,
spins (Z), jumps (A) or taps (stick on alternate frames) at full and light stick for 30 frames. Same hit rule as
isk05_slit_search.py. Also records the closest approach to the jamb corner. Env: SPOTS, NS, DSTEP, PINS, NP."""
import sys, os, json, math
sys.path.insert(0, os.getcwd()); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import multiprocessing as mp
J = (498.0, -287.0)

def jd(x, z): return math.hypot(x - J[0], z - J[1])

def work(spots):
    import isk05_slit_search as S
    from emu import Emu
    from pm import player, where
    e = Emu('pm-jp.z64', '/dev/shm/pmbot/i05p%d' % os.getpid())
    S.CAL['ax'], S.CAL['ay'] = S.calib(e)
    out, best = [], (1e9, None); n = 0
    sp0, sp1 = '/dev/shm/pmbot/i05p0_%d.st' % os.getpid(), '/dev/shm/pmbot/i05p1_%d.st' % os.getpid()
    PINS = [int(v) for v in os.environ.get('PINS', '4,8,16').split(',')]
    for (x0, z0, y0) in spots:
        S.setup(e); S.put(e, x0, z0, y0); e.save(sp0)
        p = player(e); x0, z0 = p['x'], p['z']
        pdirs = [math.degrees(math.atan2(J[1] - z0, J[0] - x0)) % 360, 60.0, 145.0]
        for pd in pdirs:
            psx, psy = S.stick(pd, 80)
            for P in PINS:
                e.load(sp0)
                for f in range(P): e.step(0, psx, psy, 2)
                e.save(sp1)
                for deg in range(0, 360, int(os.environ.get('DSTEP', '10'))):
                    for act in ('walk', 'spin', 'jump', 'tap'):
                        for mag in (80, 30):
                            sx, sy = S.stick(deg, mag); e.load(sp1); m0 = where(e); hit = None
                            for f in range(30):
                                b = (0x80 if act == 'jump' and f < 6 else 0) | (0x20 if act == 'spin' and f < 2 else 0)
                                if act == 'tap' and f % 2: e.step(b, 0, 0, 2)
                                else: e.step(b, sx, sy, 2)
                                q = player(e); n += 1
                                d = jd(q['x'], q['z'])
                                if d < best[0]: best = (d, {'spot': (x0, z0, y0), 'pin': pd, 'P': P, 'deg': deg, 'act': act, 'mag': mag, 'f': f, 'p': (q['x'], q['y'], q['z']), 'behind': S.behind(q['x'], q['z'])})
                                if where(e) != m0: hit = ('map', where(e), f); break
                                if S.behind(q['x'], q['z']) > 1: hit = ('behind', f); break
                                if S.on_exit_floor(q['x'], q['z']) and S.behind(q['x'], q['z']) > -0.5: hit = ('exitfloor', f); break
                                if q['y'] < -5 or q['y'] > 90: hit = ('y', f); break
                            if hit: out.append({'spot': (x0, z0, y0), 'pin': pd, 'P': P, 'deg': deg, 'act': act, 'mag': mag, 'hit': hit, 'p': (q['x'], q['y'], q['z'])})
    return out, best, n

if __name__ == '__main__':
    spots = [tuple(s) for s in json.load(open(os.environ['SPOTS']))]
    spots.sort(key=lambda s: jd(s[0], s[1])); spots = spots[:int(os.environ.get('NS', '30'))]
    NP = int(os.environ.get('NP', '1'))
    with mp.get_context('spawn').Pool(NP) as pool: rr = pool.map(work, [spots[i::NP] for i in range(NP)])
    hits = [h for r in rr for h in r[0]]; best = min((r[1] for r in rr), key=lambda b: b[0])
    json.dump({'hits': hits, 'closest': best, 'frames': sum(r[2] for r in rr), 'spots': len(spots)}, open(sys.argv[1], 'w'))
    print(len(spots), 'spots', sum(r[2] for r in rr), 'frames', len(hits), 'hits; closest', best)
