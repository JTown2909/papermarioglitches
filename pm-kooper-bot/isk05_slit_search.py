"""usage (cwd = the bot copy): isk05_slit_search.py OUT.json  (env DOOR=closed|open, SPOTS=landing|corner|all, ACTS, MAGS,
DSTEP, NF, NP, ST)
isk_05 (Pyramid Stone Room): brute force a clip through the doorway / the slit beside it (the corner pocket closed off by
the invisible wall collider 8, (429,-270)-(455,-262), y 25-174). With DOOR=closed the door collider 2 is made solid, as
after the Stone Chomp ambush. Each start spot: every world direction (DSTEP deg) x stick magnitudes x first-frame action
(walk / spin Z / jump A / hammer B / partner C-down, then hold). A hit = Mario behind the back-wall plane (the line
(440,-254)-(580,-335)) by > 1, on the exit floor (collider 0) while the door is closed, any map change (closed door),
y < -5, or above y 90."""
import sys, os, json, math, multiprocessing as mp
sys.path.insert(0, os.getcwd())
A, B, Z, CD = 0x80, 0x40, 0x20, 0x400
GCOLL = 0x800B42C0
ACTS = os.environ.get('ACTS', 'walk,spin,jump,hammer,partner').split(',')
MAGS = [int(m) for m in os.environ.get('MAGS', '80,30').split(',')]
DSTEP = int(os.environ.get('DSTEP', '5'))
NF = int(os.environ.get('NF', '40'))
DOOR = os.environ.get('DOOR', 'closed')
ST = os.environ.get('ST', 'states/isk05_e0_p2.st')
N = (0.5, 0.866)                   # back-wall plane normal, toward the passage / out of the room
def behind(x, z): return N[0] * (x - 455) + N[1] * (z + 262)
def on_exit_floor(x, z):            # collider 0: quad (480,-219) (523,-244) (498,-287) (455,-262)
    P = [(480, -219), (523, -244), (498, -287), (455, -262)]
    s = [(P[(i + 1) % 4][0] - P[i][0]) * (z - P[i][1]) - (P[(i + 1) % 4][1] - P[i][1]) * (x - P[i][0]) for i in range(4)]
    return all(v <= 0 for v in s) or all(v >= 0 for v in s)
def setup(e):
    from pm import PLAYER_DATA
    e.load(ST); e.w16(PLAYER_DATA + 0x208, 0x11F)
    if DOOR == 'closed':
        cp = e.u32(GCOLL + 4); e.w32(cp + 2 * 0x1C, 0)        # door collider 2 solid (UPPER_MASK bits cleared)
    e.step(0, 0, 0, 2)
CAL = {}
def calib(e):
    """world direction (deg) of stick (80,0) and (0,80) in this room's camera"""
    from pm import player, PLAYER, PS_POS
    out = []
    for s in ((80, 0), (0, 80)):
        setup(e); put(e, 430, -360, 0.0)
        p0 = player(e)
        for i in range(8): e.step(0, s[0], s[1], 2)
        p1 = player(e); out.append(math.degrees(math.atan2(p1['z'] - p0['z'], p1['x'] - p0['x'])))
    return out
def stick(deg, mag):
    ax, ay = CAL['ax'], CAL['ay']       # world angles of stick +x and +y
    # solve a*u(ax) + b*u(ay) = u(deg)
    ux, uz = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    m = [[math.cos(math.radians(ax)), math.cos(math.radians(ay))], [math.sin(math.radians(ax)), math.sin(math.radians(ay))]]
    det = m[0][0] * m[1][1] - m[0][1] * m[1][0]
    a = (ux * m[1][1] - m[0][1] * uz) / det; b = (m[0][0] * uz - m[1][0] * ux) / det
    k = mag / max(abs(a), abs(b), 1e-9) if max(abs(a), abs(b)) > 1 else mag
    return int(round(a * k)), int(round(b * k))
def put(e, x, z, y):
    from pm import PLAYER, PS_POS, PS_CURSPEED
    e.wf32(PLAYER + PS_POS, x); e.wf32(PLAYER + PS_POS + 4, y); e.wf32(PLAYER + PS_POS + 8, z); e.wf32(PLAYER + PS_CURSPEED, 0.0)
    for i in range(20): e.step(0, 0, 0, 2)
def work(spots):
    from emu import Emu
    from pm import player, where
    global EMU
    if 'EMU' not in globals(): EMU = Emu('pm-jp.z64', '/dev/shm/pmbot/i05w%d' % os.getpid())
    e = EMU
    a = calib(e); CAL['ax'], CAL['ay'] = a
    out = []
    sp = '/dev/shm/pmbot/i05slit_%d.st' % os.getpid()
    for (x0, z0, y0) in spots:
        setup(e); put(e, x0, z0, y0)
        p = player(e)
        if abs(p['x'] - x0) > 0.5 or abs(p['z'] - z0) > 0.5 or abs(p['y'] - y0) > 0.5: continue
        x0, z0 = round(p['x'], 2), round(p['z'], 2)
        m0 = where(e); e.save(sp)
        for act in ACTS:
            for mag in MAGS:
                for deg in range(0, 360, DSTEP):
                    sx, sy = stick(deg, mag)
                    e.load(sp); hit = None
                    for f in range(NF):
                        b = 0
                        if f == 0: b = {'walk': 0, 'spin': Z, 'jump': A, 'hammer': B, 'partner': CD}[act]
                        if act == 'jump' and f < 10: b = A
                        e.step(b, sx, sy, 2)
                        p = player(e); w = where(e)
                        if w != m0:
                            if DOOR == 'closed': hit = ('map', w, f)
                            break
                        if behind(p['x'], p['z']) > 1: hit = ('behind', round(behind(p['x'], p['z']), 2), f); break
                        if DOOR == 'closed' and on_exit_floor(p['x'], p['z']) and behind(p['x'], p['z']) > -0.5: hit = ('exitfloor', f); break
                        if p['y'] < -5 or p['y'] > 90: hit = ('y', f); break
                    if hit: out.append({'x0': x0, 'z0': z0, 'y0': y0, 'act': act, 'mag': mag, 'deg': deg, 'stick': (sx, sy), 'hit': hit,
                                        'p': (p['x'], p['y'], p['z']), 'action': p['action']})
    return out, CAL
def spots_for(kind):
    out = []
    if kind.endswith('.json'):         # reachable spots (x, z, y) from isk05_reach.py
        return [(round(a, 2), round(b, 2), round(c, 2)) for a, b, c in json.load(open(kind))]
    if kind in ('landing', 'all'):      # the y25 landing in front of the door: quad (416,-274) (433,-250) (498,-287) (477,-317)
        for i in range(0, 13):
            for j in range(0, 9):
                u, v = i / 12, j / 8
                px = (1 - v) * ((1 - u) * 433 + u * 498) + v * ((1 - u) * 416 + u * 477)
                pz = (1 - v) * ((1 - u) * -250 + u * -287) + v * ((1 - u) * -274 + u * -317)
                out.append((round(px, 1), round(pz, 1), 25.0))
    if kind in ('corner', 'all'):       # floor below the landing near the left wall / corner
        for x in range(392, 432, 4):
            for z in range(-330, -270, 4): out.append((float(x), float(z), 0.0))
    return out
if __name__ == '__main__':
    spots = spots_for(os.environ.get('SPOTS', 'landing'))
    NP = int(os.environ.get('NP', '2'))
    chunks = [spots[i::NP * 4] for i in range(NP * 4)]
    with mp.get_context('spawn').Pool(NP) as pool:
        rr = pool.map(work, chunks)
    res = [r for x in rr for r in x[0]]
    json.dump({'cal': rr[0][1], 'spots': len(spots), 'hits': res}, open(sys.argv[1], 'w'))
    print(len(spots), 'spots', len(res), 'hits', 'cal', rr[0][1])
    for r in res[:40]: print(r)
