"""Exact offline planner (no emulator) for the omo_11 APG: action sequence -> raw inputs -> Mario model
(apglib_mario.py) + Goompa model (apglib_goompa.py) -> every general-heap effect event before the jump -> heapsim
(apglib_model.predict_from) -> menu address and the owner of menu+0x100 / menu+0x108 for every jump time.

Event rules (all exact against the captures, see notes_apglib.md "Goompa model"):
  * Goompa (partner, partners.c walking follow): walking dust 0x78 every 5th RUN-mode frame, landing dust 0xCC on
    landing from a hop; created first in their step (update_scripts runs before update_player).
  * Mario: walking dust 0x78 on RUN frames (counter reset to 4 off RUN, dust when c++ >= 4); landing dust 0xCC on the
    frame the action becomes LAND if timeInAir >= 10.
  * hammer (swing starts at step s): at s+2 malloc 0x168 (5 steps) and the smoke_impact effect, 0xD0 data (3 parts)
    if hammer.c's swing collision test hits (curYaw side angle, +-30 when back facing, 15 points, length 4), else
    0x16C (6 parts); LIFE 12.
  * Super Block sparkle every 50 steps (phase from apglib_baseinfo.py), the finish (apglib_model.FINISH).
A step is one game frame (2 VIs), like apglib.Rec.step().  Inputs are built like apglib.do() / finish() build them
from the emulator (stick_world with camera yaw 0, goto tolerance 3, finish goto tolerance 1.5), so a planned
sequence replays in the emulator with apglib_verify.py --seq.

usage:
  apglib_plan.py check [capdir...]          pure model vs emulator-backed prediction on captures (inputs and menus)
  apglib_plan.py search SEED N OUT.jsonl    random sequences (env BASE=ub|ah22, MIX=default|wall|run|ah|dense,
                                            WMAX=60, MAXA=5)
  apglib_plan.py one 'JSON seq' [W]         print the events and predictions of one sequence"""
import copy, json, math, os, random, sys
from apglib_goompa import Geom, Goompa
from apglib_mario import Mario, A_BTN, B_BTN, Z_BTN
from apglib_model import prepare, predict_from, predict_series, describe, is_bombette, Replayer, LIFE, O_GOOMPA, O_MARIO

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data', 'omo11')
TX, TZ = -115.0, -112.0
FACE = {'back': (0, -1), 'front': (0, 1), 'left': (-1, 0), 'right': (1, 0)}
GEOM = Geom()
FIN_M = json.load(open(os.path.join(DATA, 'apglib_finish_mario.json')))['rows']   # Mario's [y, flags, action] from J
FIN_GOOMPA_STEPS = 10      # Goompa follows during steps J..J+9; the hit script freezes him (state 50) from J+10


def stick_world(wyaw, mag=80):
    a = math.radians(wyaw - 0.0)          # camera yaw is 0.0 in this room
    return int(round(mag * math.sin(a))), int(round(mag * math.cos(a)))


def world_yaw_to(p, x, z):
    return math.degrees(math.atan2(x - p[0], -(z - p[2]))) % 360


class Unsupported(Exception):
    pass


class World:
    """Mario + Goompa, stepped with raw inputs; logs the effect events [(step, kind, data size)]"""
    def __init__(self, base):
        snap, ring = base['snap'], base['ring0']
        self.M = Mario(snap, GEOM)
        self.G = Goompa(snap, ring, GEOM)
        self.cam = snap['cam']
        self.prev = self.M.state()
        self.n = 0
        self.ev = []
        self.inputs = []
        self.cnt, self.air = 4, 0         # Mario's walking-dust counter, timeInAir
        self.nh = 0
        self.pending = []                 # hammer events due later
        self.mst = {}                     # step -> Mario state at the start of that step (after arrival)
        self.gst = {}                     # step -> Goompa snapshot at the start of that step (after arrival)
        self.rec = False
        self._fin = {}

    def p(self):
        return (self.M.x, self.M.y, self.M.z)

    def step(self, b=0, x=0, y=0):
        s = self.n
        if self.rec:
            self.mst[s] = self.prev
            g = copy.copy(self.G); g.ring = [list(r) for r in self.G.ring]; self.gst[s] = g
        self.ev += [e for e in self.pending if e[0] == s]
        self.pending = [e for e in self.pending if e[0] != s]
        for e in self.G.frame(self.prev, self.cam):
            self.ev.append((s, 'fx', 0x78 if e == 'dust' else 0xCC, O_GOOMPA))
        try:
            new = self.M.frame(b, x, y)
        except NotImplementedError as ex:
            raise Unsupported(str(ex))
        a, pa = new[5], self.prev[5]
        if a == 10 and pa != 10 and self.air >= 10: self.ev.append((s, 'fx', 0xCC))
        if a != 2: self.cnt = 4
        elif self.cnt >= 4: self.cnt = 0; self.ev.append((s, 'fx', 0x78))
        else: self.cnt += 1
        if a in (3, 5) and pa != a: self.air = 1
        elif a in (3, 5, 8, 9): self.air += 1
        else: self.air = 0
        while self.nh < len(self.M.hits):
            fr, hit = self.M.hits[self.nh]; self.nh += 1
            self.pending += [(s + 2, 'm168', None), (s + 2, 'fx', 0xD0 if hit else 0x16C)]
        # the model has no Super Block (ceiling) collision: refuse sequences whose jumps could reach it
        # (collision_main_above: 4 up-rays at 0.3 * diameter = 7.8 from Mario, from y + 18.5, entity depth 10 ->
        # the block's bottom (y 270, x -127..-103, z -132..-108) is hit for y in [241.5, 251.5); margins added)
        dx = max(0.0, abs(new[0] + 115.0) - 12.0); dz = max(0.0, abs(new[2] + 120.0) - 12.0)
        if 241.0 <= new[1] <= 252.5 and dx * dx + dz * dz <= 8.3 * 8.3:
            raise Unsupported('jump into the block')
        # the model's floor is block 22's top (x -220..-10, z -150..-80, y 210) without edges: refuse sequences
        # that take Mario's centre more than 4 beyond it (traced valid runs go up to 3.7 beyond; the floor rays
        # reach 0.28 * diameter = 7.3)
        if not (-224.0 <= new[0] <= -6.0 and -154.0 <= new[2] <= -76.0): raise Unsupported('off the platform')
        self.prev = new
        self.inputs.append([b, x, y, 2])
        self.n += 1

    def events_before(self, J):
        return [e for e in self.ev + self.pending if e[0] < J]

    def finish_events(self, J):
        """Goompa's effects during the jump at J (W >= 1): he keeps following Mario (whose finish states are the
        traced template FIN_M at his x, z) for steps J..J+9; frozen from J+10.  Cached on the state signature."""
        G0 = self.gst[J]; m0 = self.mst[J]
        faces = tuple(self.mst[J + k][6] for k in range(FIN_GOOMPA_STEPS))
        sig = (tuple((k, (tuple(map(tuple, v)) if k == 'ring' else v)) for k, v in sorted(vars(G0).items()) if k != 'nc'),
               m0[0], m0[2], faces)
        if sig in self._fin: return [(J + k, 'fx', d, o) for (k, d, o) in self._fin[sig]]
        G = copy.copy(G0); G.ring = [list(r) for r in G0.ring]
        rel = []
        for k in range(FIN_GOOMPA_STEPS):
            y, fl, act = FIN_M[k]
            mk = self.mst[J + k]
            for e in G.frame((m0[0], y, m0[2], fl, mk[4], act, mk[6]), self.cam):
                rel.append((k, 0x78 if e == 'dust' else 0xCC, O_GOOMPA))
        self._fin[sig] = rel
        return [(J + k, 'fx', d, o) for (k, d, o) in rel]


# ---------------- apglib.do() / _goto() on the model ----------------
def goto(Wd, x, z, maxf=150, tol=3.0):
    last, stuck = None, 0
    for f in range(maxf):
        p = Wd.p()
        if ((p[0] - x) ** 2 + (p[2] - z) ** 2) ** 0.5 < tol: return True
        Wd.step(0, *stick_world(world_yaw_to(p, x, z)))
        q = Wd.p()
        if last and abs(q[0] - last[0]) + abs(q[2] - last[1]) < 0.05: stuck += 1
        else: stuck = 0
        if stuck > 15: return False
        last = (q[0], q[2])
    return False


def do(Wd, a):
    k, st = a[0], Wd.step
    if k == 'wait':
        for i in range(a[1]): st()
    elif k == 'goto':
        goto(Wd, a[1], a[2])
    elif k == 'walk':
        for i in range(a[2]): st(0, *stick_world(a[1], a[3] if len(a) > 3 else 80))
    elif k == 'jog':
        for i in range(a[2]): st(0, *stick_world(a[1] + (180 if i % 2 else 0), a[3] if len(a) > 3 else 80))
    elif k == 'hammer':
        if a[1] != 'none':
            p = Wd.p(); dx, dz = FACE[a[1]]
            for i in range(2): st(0, *stick_world(world_yaw_to(p, p[0] + dx * 50, p[2] + dz * 50), 30))
        for i in range(2): st(B_BTN)
        for i in range(a[2] if len(a) > 2 else 20): st()
    elif k == 'hop':
        for i in range(a[1]): st(A_BTN)
        for i in range(a[2] if len(a) > 2 else 25): st()
    elif k == 'njump':
        for i in range(5): st(A_BTN)
        for i in range(a[1] if len(a) > 1 else 30): st()
    elif k == 'mjump':
        for i in range(5): st(A_BTN, *stick_world(a[1], 60))
        for i in range(a[2] if len(a) > 2 else 30): st()
    elif k == 'rjump':
        for i in range(a[2]): st(0, *stick_world(a[1]))
        for i in range(3): st(A_BTN, *stick_world(a[1]))
        for i in range(2): st(A_BTN)
        for i in range(a[3] if len(a) > 3 else 30): st()
    else:
        raise Unsupported('action %s' % k)


def simulate(base, seq, wmax=60):
    """-> World after the actions, the walk under the block and wmax idle steps; W.T = arrival step.
    Raises Unsupported for sequences the model does not cover."""
    Wd = World(base)
    for a in seq:
        p = Wd.p()
        if a[0] in ('njump', 'mjump', 'hop', 'rjump') and abs(p[0] - TX) < 25 and abs(p[2] - TZ) < 25: continue
        do(Wd, a)
    if not goto(Wd, TX, TZ, maxf=150, tol=1.5): raise Unsupported('did not arrive')
    Wd.T = Wd.n
    Wd.arrival_inputs = list(Wd.inputs)
    Wd.rec = True
    for i in range(wmax + FIN_GOOMPA_STEPS): Wd.step()
    return Wd


def predict_all(info, nodes, Wd, wmax=60, prep=None, w0=1):
    """predictions for jumps at J = T+w0 .. T+wmax-1 (first A step J): [(W, result)].  W = 0 (A on the step after
    arriving, Mario still moving) is excluded: such jumps can miss the block (traced)."""
    prep = prep or prepare(nodes, [], 0, info)
    Js = [Wd.T + W for W in range(w0, wmax)]
    res = predict_series(prep, 0, Js, sparkle_phase=info.get('sparkle'), extra=Wd.ev + Wd.pending,
                         jextra={J: Wd.finish_events(J) for J in Js})
    return list(zip(range(w0, wmax), res))


def predict_one(info, prep, Wd, W):
    J = Wd.T + W
    return predict_series(prep, 0, [J], sparkle_phase=info.get('sparkle'), extra=Wd.ev + Wd.pending,
                          jextra={J: Wd.finish_events(J)} if W >= 1 else None)[0]


def realcheck(paths):
    """real finishes with logged menus: apglib_trace_finish.py traces (job*.trace.json) and apglib_pverify.py
    outputs (with their job files): pure-model menu vs real"""
    bases = {n: load_base(n) for n in ('ub', 'ah22')}
    n = ok = 0
    for p in paths:
        if p.endswith('.trace.json'):
            t = json.load(open(p))
            items = [(t['base'], t['inputs'][:t['T']], t['W'], t['menu'], None, os.path.basename(p))]
        else:
            jobs = [json.loads(l) for l in open(p.replace('pv_', 'jobs_'))]
            items = []
            for l in open(p):
                r = json.loads(l)
                if isinstance(r.get('real'), dict):
                    items.append((r['base'], jobs[r['k']]['inputs'], r['W'], r['real']['menu'], r['real']['id'], '%s:%d' % (os.path.basename(p), r['k'])))
        for name, inputs, W, menu, rid, tag in items:
            if not menu: continue
            base, info, nodes = bases[name]
            Wd = run_raw(base, inputs, max(W + 1, 2))
            pm = predict_one(info, prepare(nodes, [], 0, info), Wd, W)
            n += 1; good = pm['menu'] == menu and (rid is None or is_bombette(pm) == (rid == 3))
            ok += good
            if not good or os.environ.get('V'):
                print(tag, 'W', W, describe(pm), '| real %08X' % menu, '' if good else 'MISMATCH')
    print('%d real finishes: pure model menu = real in %d' % (n, ok))


def key(r):
    o = r.get('owner')       # (menu, owner block, its size, its creation step, offset, is a 3-part instance at +0x100)
    return (r['menu'], o[0] if o else None, o[2] if o else None, o[3] if o else None, r.get('off'), is_bombette(r))


def load_base(name):
    base = json.load(open(os.path.join(DATA, 'apglib_base_%s.json' % name)))
    info = json.load(open(os.path.join(DATA, 'apglib_%s_info.json' % name)))
    nodes = {int(k, 16): v for k, v in info['nodes'].items()}
    return base, info, nodes


# ---------------- check against captures ----------------
def check(dirs):
    """captures from apglib_search.py (SAVECAP): (1) the model's raw inputs for the capture's action sequence = the
    emulator's; (2) every general-heap effect creation (step, data size; 0x168 hammer script; sparkle at phase+50k)
    of the capture window (T + WMAX steps) = the model's; (3) agreement with the emulator-backed predictor
    (apglib_model.Replayer on the real events + predict_from; it has no Goompa during the finish), W >= 1."""
    from heapsim import MALLOC
    from apglib_goompa import capture_fx
    bases = {n: load_base(n) for n in ('ub', 'ah22')}
    tot = sup = inp_ok = ev_ok = njs = nj_ok = 0
    for d in dirs:
        for f in sorted(os.listdir(d), key=lambda s: [int(v) if v.isdigit() else v for v in s.replace('.', '_').split('_')]):
            c = json.load(open(os.path.join(d, f)))
            name = 'ub' if c['base'].endswith('ub.st') else 'ah22'
            base, info, nodes = bases[name]
            tot += 1
            try:
                Wd = simulate(base, c['seq'], c['WMAX'])
            except Unsupported as ex:
                print(f, 'unsupported:', ex); continue
            sup += 1
            same_inp = [list(v) for v in c['inputs']] == Wd.arrival_inputs
            inp_ok += same_inp
            if not same_inp:
                print(f, 'inputs differ (model T %d, real T %d)' % (Wd.T, c['T'])); continue
            end = c['T'] + c['WMAX']
            model, real = {}, {}
            for e in Wd.ev + Wd.pending:
                if e[0] < end: model.setdefault(e[0], []).append(e[2] if e[1] == 'fx' else 0x168)
            sp = info['sparkle']
            while sp < end:
                if sp >= 0: model.setdefault(sp, []).append(0xDC)
                sp += 50
            for e in c['events']:
                if e['pc'] == MALLOC and e['a1'] == 0x168 and e.get('caller') == 0x8002ACE0: real.setdefault(e['step'], []).append(0x168)
            for r in capture_fx(c['events']): real.setdefault(r[0], []).append(r[1])
            diff = [(k, model.get(k), real.get(k)) for k in sorted(set(model) | set(real)) if sorted(model.get(k, [])) != sorted(real.get(k, []))]
            ev_ok += not diff
            if diff: print(f, 'event differences', diff[:5])
            cnodes = {int(k, 16): v for k, v in c['start_nodes'].items()}
            RP = Replayer(cnodes, c['events'], info)
            pms = dict(predict_all(info, nodes, Wd, c['WMAX']))
            for W in range(1, c['WMAX']):
                J = c['T'] + W
                re = predict_from(RP.advance(J).snapshot(), J, J, sparkle_phase=info.get('sparkle'))
                njs += 1; nj_ok += key(re) == key(pms[W])
    print('%d captures (%d the model supports): model inputs = emulator inputs in %d; all effect events of the window '
          'identical in %d; jump times where the old emulator-backed predictor agrees: %d/%d'
          % (tot, sup, inp_ok, ev_ok, nj_ok, njs))


def run_raw(base, inputs, wmax):
    """the World after raw inputs (to the arrival under the block) and wmax (+ finish) idle steps"""
    Wd = World(base)
    for b, x, y, n in inputs: Wd.step(b, x, y)
    Wd.T = Wd.n; Wd.arrival_inputs = list(Wd.inputs)
    Wd.rec = True
    for i in range(wmax + FIN_GOOMPA_STEPS): Wd.step()
    return Wd


def verified(paths):
    """the real jumps logged by apglib_search.py ('verify' records: inputs to T, wait W, jump): pure-model menu vs
    the real menu"""
    bases = {n: load_base(n) for n in ('ub', 'ah22')}
    n = ok = 0
    for p in paths:
        name = 'ah22' if any(k in os.path.basename(p) for k in ('ah', 'grid', 's10')) else 'ub'
        base, info, nodes = bases[name]
        prep = prepare(nodes, [], 0, info)
        for line in open(p):
            r = json.loads(line)
            v = r.get('verify')
            if not v or not (v.get('real') or {}).get('menu'): continue
            n += 1
            try:
                Wd = run_raw(base, r['inputs'][:r['T']], v['W'] + 1)   # (early s2 records logged extra steps)
            except Unsupported as ex:
                print(os.path.basename(p), r['n'], 'unsupported', ex); continue
            pm = predict_one(info, prep, Wd, v['W'])
            good = pm['menu'] == v['real']['menu'] and is_bombette(pm) == (v['real']['id'] == 3)
            ok += good
            if not good or os.environ.get('V'):
                print(os.path.basename(p), r['n'], 'W', v['W'], 'model', describe(pm), '| real menu %08X id %d' % (
                    v['real']['menu'], v['real']['id']), '' if good else 'MISMATCH')
    print('%d real jumps with a menu: pure model gives the real menu address in %d' % (n, ok))


# ---------------- search ----------------
SPOTS_X = list(range(-205, -95, 10)); SPOTS_Z = [-140, -125, -112, -100, -88]


def rand_seq(Rn, mix, maxa):
    if mix == 'ah':
        return [('walk', 90, Rn.randint(0, 20))] + [Rn.choice([
            ('rjump', 90, Rn.choice([0, 2, 4, 6, 8]), Rn.choice([10, 15, 20, 30])), ('njump', Rn.choice([10, 15, 20, 30])),
            ('hammer', Rn.choice(['back', 'none', 'right']), Rn.choice([0, 5, 12, 20])), ('wait', Rn.choice([2, 5, 10, 20])),
            ('walk', 90, Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80])), ('goto', Rn.choice(SPOTS_X), -140)])
            for i in range(Rn.randint(1, maxa))]
    def act():
        k = Rn.random()
        if mix == 'wall' and k < 0.5:
            return Rn.choice([('goto', Rn.choice(SPOTS_X), -140), ('hammer', 'back', Rn.choice([0, 5, 12, 20])),
                              ('hammer', 'none', Rn.choice([0, 5, 12, 20]))])
        if mix == 'run' and k < 0.5:
            return Rn.choice([('rjump', Rn.choice([0, 90, 180, 270]), Rn.choice([3, 5, 8, 12]), Rn.choice([10, 20, 30])),
                              ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z)), ('jog', Rn.choice([0, 90]), Rn.choice([4, 10]), 80)])
        if mix == 'ev':           # near the idealised event schedule (apglib_eventplan.py hit): walk, stop, walk/run, land
            return None
        if mix == 'dense':        # fine-grained: many short actions -> many timing combinations
            return Rn.choice([('walk', Rn.randrange(0, 360, 45), Rn.randint(1, 12), Rn.choice([30, 60, 80])),
                              ('wait', Rn.randint(0, 25)), ('njump', Rn.randint(10, 30)),
                              ('rjump', Rn.randrange(0, 360, 90), Rn.randint(0, 8), Rn.randint(10, 30)),
                              ('hammer', Rn.choice(['back', 'front', 'left', 'right', 'none']), Rn.randint(0, 20)),
                              ('hop', Rn.randint(1, 3), Rn.randint(5, 25)),
                              ('goto', Rn.randint(-215, -95), Rn.randint(-140, -88))])
        if k < 0.25: return ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z))
        if k < 0.35: return ('walk', Rn.choice([0, 90, 180, 270]), Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80]))
        if k < 0.45: return ('jog', Rn.choice([0, 90]), Rn.choice([4, 10, 20]), Rn.choice([40, 80]))
        if k < 0.6: return ('hammer', Rn.choice(['back', 'front', 'left', 'right', 'none']), Rn.choice([5, 12, 20]))
        if k < 0.72: return ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25]))
        if k < 0.84: return ('njump', Rn.choice([10, 20, 30]))
        if k < 0.9: return ('mjump', Rn.choice([0, 90, 180, 270]), Rn.choice([10, 30]))
        return ('wait', Rn.choice([2, 5, 10, 20, 35]))
    if mix == 'nbr':          # neighbourhood of the first verified id-3 sequence (ah22)
        return [('wait', Rn.randint(20, 48)), ('walk', 90, Rn.randint(1, 8), 80), ('wait', Rn.randint(5, 28)),
                ('rjump', Rn.choice([0, 0, 0, 90, 180, 270]), Rn.randint(3, 11), Rn.randint(14, 34)),
                ('wait', Rn.randint(0, 20))]
    if mix == 'ev':
        yaw = Rn.choice([90, 90, 90, 0, 180])
        seq = [('wait', Rn.randint(0, 45)), ('walk', yaw, Rn.randint(3, 24), 80), ('wait', Rn.randint(0, 25))]
        seq.append(Rn.choice([('rjump', Rn.choice([90, 0, 180, 270]), Rn.randint(0, 10), Rn.randint(3, 30)),
                              ('njump', Rn.randint(3, 30)),
                              ('mjump', Rn.choice([90, 0, 180, 270]), Rn.randint(3, 30))]))
        if Rn.random() < 0.4: seq.append(('wait', Rn.randint(0, 20)))
        return seq
    return [act() for i in range(Rn.randint(1, maxa))]


def search(seed, N, outp):
    name = os.environ.get('BASE', 'ub'); mix = os.environ.get('MIX', 'default')
    WMAX = int(os.environ.get('WMAX', '60')); MAXA = int(os.environ.get('MAXA', '5'))
    base, info, nodes = load_base(name)
    prep = prepare(nodes, [], 0, info)
    Rn = random.Random(seed)
    fo = open(outp, 'a'); nh = nok = 0; menus = {}; offs = {}; owners = {}; near = {}; nearlog = []
    for n in range(N):
        if n and n % 2000 == 0: print('progress', n, 'sequences,', nh, 'hits', flush=True)
        seq = rand_seq(Rn, mix, MAXA)
        try:
            Wd = simulate(base, seq, WMAX)
        except Unsupported:
            continue
        nok += 1
        out = predict_all(info, nodes, Wd, WMAX, prep)
        hits = [W for W, r in out if is_bombette(r)]
        for W, r in out:
            menus[r['menu']] = menus.get(r['menu'], 0) + 1
            for o in r.get('fx3_offs', []): offs[o] = offs.get(o, 0) + 1
            o = r.get('owner'); owners[o[1] if o else '?'] = owners.get(o[1] if o else '?', 0) + 1
            if r.get('fx3_100'):
                k = 'fx3 was at +0x100, id word now on %s' % (o[1] if o else '?')
                near[k] = near.get(k, 0) + 1
                if len(nearlog) < 200: nearlog.append({'seq': seq, 'W': W, 'T': Wd.T, 'pred': describe(r), 'fx3_steps': r['fx3_100']})
        if hits:
            nh += 1
            fo.write(json.dumps({'base': name, 'seq': seq, 'T': Wd.T, 'hits': hits, 'pred': describe(dict(out)[hits[0]]),
                                 'en_owner': [dict(out)[w].get('owner18c') for w in hits],
                                 'inputs': Wd.arrival_inputs}) + '\n'); fo.flush()
            print('HIT', seq, 'T', Wd.T, 'W', hits, describe(dict(out)[hits[0]]), flush=True)
    print('done %d sequences (%d modelled, %d jump times), %d with predicted id 3' % (N, nok, nok * WMAX, nh), flush=True)
    print('menus:', ', '.join('%X:%d' % kv for kv in sorted(menus.items(), key=lambda kv: -kv[1])[:10]))
    print('id-word owners:', ', '.join('%s:%d' % kv for kv in sorted(owners.items(), key=lambda kv: -kv[1])[:10]))
    print('stale fx3 offsets:', ', '.join('%+X:%d' % kv for kv in sorted(offs.items())))
    print('near misses:', near)
    json.dump({'menus': menus, 'offs': offs, 'owners': owners, 'n': nok, 'near': near, 'nearlog': nearlog},
              open(outp + '.stats.json', 'w'))


def mutate(Rn, seq, mix):
    seq = [list(a) for a in seq]
    r = Rn.random()
    if r < 0.15 and len(seq) < 8:
        seq.insert(Rn.randrange(len(seq) + 1), list(rand_seq(Rn, 'dense', 1)[0]))
    elif r < 0.25 and len(seq) > 1:
        del seq[Rn.randrange(len(seq))]
    else:      # nudge one numeric parameter
        a = seq[Rn.randrange(len(seq))]
        idx = [i for i in range(1, len(a)) if isinstance(a[i], int)]
        if idx:
            i = Rn.choice(idx)
            if a[0] == 'goto': a[i] += Rn.choice([-6, -3, -2, -1, 1, 2, 3, 6])
            elif a[0] in ('walk', 'jog', 'mjump', 'rjump') and i == 1: a[i] = (a[i] + Rn.choice([-45, 45, 90, 180])) % 360
            elif i == 3 and a[0] in ('walk', 'jog'): a[i] = Rn.choice([30, 60, 80])
            else: a[i] = max(0, a[i] + Rn.choice([-3, -2, -1, 1, 1, 2, 3]))
            if a[0] == 'hop': a[1] = min(max(a[1], 1), 3)
    return [tuple(a) for a in seq]


def score(out):
    """closeness to id 3: 0 = a 3-part instance at menu+0x100 still owning +0x108; else the smallest
    |offset - 0x100| of the stale 3-part instances in the menu's footprint (0x400 if none)"""
    best = 0x400
    for W, r in out:
        if is_bombette(r): return 0, W
        for o in r.get('fx3_offs', []):
            if abs(o - 0x100) < best: best, bw = abs(o - 0x100), W
    return best, None


def climb(seed, N, outp):
    """local search: random restarts + mutations accepted when the score does not get worse"""
    name = os.environ.get('BASE', 'ub'); mix = os.environ.get('MIX', 'dense')
    WMAX = int(os.environ.get('WMAX', '60')); MAXA = int(os.environ.get('MAXA', '5')); STEPS = int(os.environ.get('STEPS', '150'))
    base, info, nodes = load_base(name)
    prep = prepare(nodes, [], 0, info)
    Rn = random.Random(seed)
    fo = open(outp, 'a'); evals = 0; hist = {}
    for rs in range(N):
        while True:
            cur = rand_seq(Rn, mix, MAXA)
            try:
                Wd = simulate(base, cur, WMAX); break
            except Unsupported:
                pass
        cs, _ = score(predict_all(info, nodes, Wd, WMAX, prep)); evals += 1
        for it in range(STEPS):
            cand = mutate(Rn, cur, mix)
            try:
                Wd = simulate(base, cand, WMAX)
            except (Unsupported, ValueError, IndexError):
                continue
            out = predict_all(info, nodes, Wd, WMAX, prep); evals += 1
            sc, w = score(out)
            if sc == 0:
                r = dict(out)[w]
                fo.write(json.dumps({'base': name, 'seq': cand, 'T': Wd.T, 'W': w, 'pred': describe(r), 'inputs': Wd.arrival_inputs}) + '\n'); fo.flush()
                print('HIT', cand, 'T', Wd.T, 'W', w, describe(r), flush=True)
            if 0 < sc <= 0x10 and sc < cs:
                fo.write(json.dumps({'near': hex(sc), 'base': name, 'seq': cand, 'T': Wd.T}) + '\n'); fo.flush()
            if sc <= cs: cur, cs = cand, sc
        hist[cs] = hist.get(cs, 0) + 1
        print('restart', rs, 'final score', hex(cs), 'evals', evals, flush=True)
    print('done; final scores:', {hex(k): v for k, v in sorted(hist.items())})


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'check':
        check(sys.argv[2:] or ['/dev/shm/pmbot/apglib/capub', '/dev/shm/pmbot/apglib/capwall', '/dev/shm/pmbot/apglib/capev1'])
    elif cmd == 'verified':
        import glob
        verified(sys.argv[2:] or sorted(glob.glob('/dev/shm/pmbot/apglib/s*.jsonl')))
    elif cmd == 'real':
        realcheck(sys.argv[2:])
    elif cmd == 'climb':
        climb(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif cmd == 'search':
        search(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif cmd == 'one':
        base, info, nodes = load_base(os.environ.get('BASE', 'ub'))
        seq = json.loads(sys.argv[2]); W = int(sys.argv[3]) if len(sys.argv) > 3 else None
        Wd = simulate(base, seq, 60)
        print('T', Wd.T, 'events', Wd.ev)
        for w, r in predict_all(info, nodes, Wd, 60):
            if W is None or w == W: print(w, describe(r))
