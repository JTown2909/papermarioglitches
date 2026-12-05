"""usage: kpa62_door_search.py OUT.json (env XS, ZS, ACTS, MAGS, DSTEP, NF, NP). States: states/kpa62_e1.st from
`PRA_MAP=kpa_62 PRA_AREA=22 PRA_ENTRY=1 make_state_pra.py`.
kpa_62 upper-right door (to kpa_11): brute force a clip at the door frame's bottom-right (+x) corner.
Each worker takes start spots; at each spot Mario (Laki settled beside him, Speedy Spin on) tries every world direction
(5 deg) x stick magnitudes x first-frame action (walk / spin Z / jump A / hammer B / Laki C-down then ride).
A hit = Mario's centre outside the room's floor (floor 5 + the doorway floor 38) by > 0.5, or y < -5, or any map change
other than the kpa_11 exit through the doorway floor."""
import sys, os, json, math, multiprocessing as mp
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(HERE)
D = json.load(open(os.path.join(HERE, 'data', 'kpa62_collision.json')))
FL = [t['v'] for i in (5, 38) for t in D['colliders'][i]['tris']]
def intri(px, pz, v, eps):
    (ax, _, az), (bx, _, bz), (cx, _, cz) = v
    def s(x1, z1, x2, z2, x3, z3): return (x1 - x3) * (z2 - z3) - (x2 - x3) * (z1 - z3)
    d1, d2, d3 = s(px, pz, ax, az, bx, bz), s(px, pz, bx, bz, cx, cz), s(px, pz, cx, cz, ax, az)
    neg = d1 < -eps or d2 < -eps or d3 < -eps; pos = d1 > eps or d2 > eps or d3 > eps
    return not (neg and pos)
def inside(x, z):
    for e_ in (0.0,):
        for v in FL:
            if intri(x, z, v, 60.0): return True       # eps in area units (edge length ~100-300 => ~0.3-0.6 units)
    return False
def stick(deg, mag):
    dx, dz = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return int(round(mag * (dx - dz) / math.sqrt(2))), int(round(mag * (-dx - dz) / math.sqrt(2)))
A, B, Z, CD = 0x80, 0x40, 0x20, 0x400
ACTS = os.environ.get('ACTS', 'walk,spin,jump,hammer,laki').split(',')
MAGS = [int(m) for m in os.environ.get('MAGS', '80,30').split(',')]
DSTEP = int(os.environ.get('DSTEP', '5'))
NF = int(os.environ.get('NF', '35'))
def work(spots):
    from emu import Emu
    from pm import player, where, PLAYER_DATA
    from kpa62_place import place
    global EMU
    if 'EMU' not in globals(): EMU = Emu('pm-jp.z64', '/dev/shm/pmbot/k62w%d' % os.getpid())
    e = EMU
    out = []
    sp = '/dev/shm/pmbot/k62door_%d.st' % os.getpid()
    for (x0, z0) in spots:
        e.load('states/kpa62_e1.st'); e.w16(PLAYER_DATA + 0x208, 0x11F); e.step(0, 0, 0, 2)
        place(e, x0, z0, y=0.0)
        p = player(e)
        if abs(p['x'] - x0) > 0.01 or abs(p['z'] - z0) > 0.01 or abs(p['y']) > 0.1: continue
        m0 = where(e)
        e.save(sp)
        for act in ACTS:
            for mag in MAGS:
                for deg in range(0, 360, DSTEP):
                    sx, sy = stick(deg, mag)
                    e.load(sp)
                    hit = None; minY = 0
                    for f in range(NF):
                        b = 0
                        if f == 0: b = {'walk': 0, 'spin': Z, 'jump': A, 'hammer': B, 'laki': CD}[act]
                        if act == 'jump' and f < 10: b = A
                        e.step(b, sx, sy, 2)
                        p = player(e); w = where(e)
                        if w != m0:
                            if not (250 <= p['x'] <= 302 and -372 <= p['z'] <= -320): hit = ('map', w, f)
                            break
                        if p['y'] < -5 or not inside(p['x'], p['z']):
                            hit = ('oob', f); break
                    if hit:
                        out.append({'x0': x0, 'z0': z0, 'act': act, 'mag': mag, 'deg': deg, 'stick': (sx, sy), 'hit': hit,
                                    'p': (p['x'], p['y'], p['z']), 'action': p['action']})
    return out
if __name__ == '__main__':
    xs = [float(v) for v in os.environ.get('XS', ' '.join(str(270 + 3 * i) for i in range(21))).split()]
    zs = [float(v) for v in os.environ.get('ZS', ' '.join(str(-319 - 0 + 3 * i) for i in range(12))).split()]
    spots = [(x, z) for x in xs for z in zs]
    NP = int(os.environ.get('NP', '3'))
    chunks = [spots[i::NP * 4] for i in range(NP * 4)]
    with mp.get_context('spawn').Pool(NP) as pool:
        res = [r for rr in pool.map(work, chunks) for r in rr]
    json.dump(res, open(sys.argv[1], 'w'))
    print(len(spots), 'spots', len(res), 'hits')
    for r in res[:40]: print(r)
