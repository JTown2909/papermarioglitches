"""alloclib front end: scenario (start state info + player actions) -> predicted general-heap event list -> heapsim
layout over time; and comparison with an emulator capture of the same scenario (alloclib_cap.py).

The prediction uses only: the scenario's actions (alloclib_scen.py), the start state's static information (heap node
list, live effects with their data counters, Mario/partner/camera snapshot, the partner's move history, the
room's collider dump, the room's ambient-spawner table data/alloclib/rooms/<room>.ambient.json) -- no trace.

Models: Mario (alloclib_mario.WMario), walking partners (alloclib_partner), effects/heap order (alloclib_engine),
systems (alloclib_systems: templates for pause, popup menus, text boxes; applied when the scenario uses them).

usage:
  alloclib_predict.py predict SCEN.json START.json [OUT.json]   START = alloclib_cap.py --info output or a capture
  alloclib_predict.py compare CAPTURE.json [-v]                 predict the capture's scenario from its start, compare
  alloclib_predict.py batch CAPTURE.json...                     compare many, one line each"""
import json, os, sys
from heapsim import Heap, apply_event, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL
import alloclib_scen as S
import alloclib_effects as AE
from alloclib_engine import Engine
from alloclib_mario import WMario, RoomGeom
import alloclib_partner as AP
from alloclib_systems import Systems
import alloclib_abilities as AB

HERE = os.path.dirname(os.path.abspath(__file__))
ROOMS = os.path.join(HERE, 'data', 'alloclib', 'rooms')

HAMMER_SCRIPT = 0x168      # exec_ShakeCamX -> start_script: Evt (malloc 0x168), ends 5 steps after its start
HAMMER_SCRIPT_LIFE = 5
HAMMER_DELAY = 2           # swing start (action becomes HAMMER at s) -> script + smoke at s+2


def entity_boxes(ents):
    """axis-aligned boxes (x0, x1, y0, y1, z0, z1) of the colliding entities (rot y a multiple of 90; aabb halves are
    integer divisions of the s16 aabb, as test_ray_entities does)"""
    out, rot_out = [], []
    for i, typ, flags, ab, pos, rot, size in ents:
        if flags & (0x40000000 | 0x20): continue          # SKIP_UPDATE | DISABLE_COLLISION
        ax, az = int(ab[0] / 2), int(ab[2] / 2)
        if rot[1] % 90 != 0 or rot[0] or rot[2]:
            rot_out.append((pos[0], pos[2], ax, az, pos[1], pos[1] + ab[1], rot[1])); continue
        if round(rot[1]) % 180 == 90: ax, az = az, ax
        out.append((pos[0] - ax, pos[0] + ax, pos[1], pos[1] + ab[1], pos[2] - az, pos[2] + az))
    return out, rot_out


def room_geom(room, start=None, scen=None):
    p = os.path.join(ROOMS, room + '.coll.json')
    ents = (start or {}).get('entities')
    if ents is None and scen:
        ip = os.path.join(ROOMS, os.path.basename(scen.get('state', '')).rsplit('.', 1)[0] + '.info.json')
        if os.path.exists(ip): ents = json.load(open(ip)).get('entities')
    b, rb = entity_boxes(ents or [])
    return RoomGeom(p if os.path.exists(p) else None, boxes=b, rboxes=rb)


def load_ambient(room, scen):
    for key in (os.path.basename(scen.get('state', '')).rsplit('.', 1)[0], room):
        p = os.path.join(ROOMS, key + '.ambient.json')
        if key and os.path.exists(p): return json.load(open(p)).get('spawners', [])
    return []


class World:
    def __init__(self, start, scen):
        self.start = start
        self.cam = scen.get('camyaw', start['camyaw'])
        self.E = Engine(start)
        room = start.get('room') or 'a%d_m%d' % tuple(start['where'][:2])
        self.room = room
        geom = room_geom(room, start, scen)
        hits = [a[2] == 'hit' for a in scen['actions'] if a[0] == 'hammer' and len(a) > 2] or []
        hits = [(len(a) > 2 and a[2] == 'hit') for a in scen['actions'] if a[0] == 'hammer']
        self.M = WMario(start['mario'], self.cam, geom, floor=scen.get('floor'), hits=hits,
                        dust_counter=start.get('dust_counter', 4))
        self.P = AP.make_partner(start, geom)
        self.camv = [self.cam] + list(start.get('cam_mtx', [0.0] * 16))
        self.pending = []             # (step, phase, fn)
        self.amb = load_ambient(room, scen)
        self.systems = Systems(self)
        self.clock = {'scripts': 0, 'entities': 0}   # steps in which that phase ran (ambient timers)
        self.n = 0
        self.events = []              # (step, phase, source, what)
        self.partner_off = set()      # steps where a template drives the partner instead of the follow model
        self.mario_off = set()        # same for Mario
        ip = os.path.join(ROOMS, os.path.basename(scen.get('state', '')).rsplit('.', 1)[0] + '.info.json')
        self.info = json.load(open(ip)) if os.path.exists(ip) else None

    def at(self, step, phase, fn):
        self.pending.append((step, phase, fn))

    def run_due(self, phase):
        due = [p for p in self.pending if p[0] == self.n and p[1] == phase]
        self.pending = [p for p in self.pending if not (p[0] == self.n and p[1] == phase)]
        for p in due: p[2]()

    def hammer(self, hit):
        E = self.E
        s0 = self.n
        def go():
            a = E.malloc(HAMMER_SCRIPT, 'evt:shake_cam')
            self.at(self.n + HAMMER_SCRIPT_LIFE, 'scripts0', lambda: E.free(a, 'evt:shake_cam'))
            E.spawn_named('smoke_impact', [0, 0, 0, 0, 0, 3 if hit else 6, 0, 12], nparts=4 if hit else 7,
                          tag='hammer_smoke_%s' % ('hit' if hit else 'miss'))
            self.events.append((self.n, 'player', 'mario', 'hammer smoke %s' % ('hit' if hit else 'miss')))
        self.at(s0 + HAMMER_DELAY, 'player', go)

    def ambient(self, phase):
        for a in self.amb:
            if a.get('phase', 'entities') != phase: continue
            k = self.clock[phase] - a['first']
            if k >= 0 and k % a['period'] == 0:
                self.E.spawn(a['id'], a['nparts'], a['updates'], tag='ambient:%s' % a['fx'], data_size=a['data'])
                self.events.append((self.n, phase, 'ambient', a['fx']))

    def step(self, inp):
        b, x, y, w, m = inp
        E = self.E
        E.begin_step(self.n)
        SY = self.systems
        fz_s, fz_e, fz_p = SY.frozen(self.n, 'scripts'), SY.frozen(self.n, 'effects'), SY.frozen(self.n, 'player')
        E.phase = 'menu'
        SY.run(self.n)
        E.phase = 'scripts'
        if not fz_s:
            self.run_due('scripts0')
            self.ambient('scripts')
        mprev = self.M.state()
        if self.P is not None and not fz_s and self.n not in self.partner_off:
            for ev in self.P.frame(mprev, self.camv):
                if ev == 'dust':
                    E.spawn_named('walking_dust', [0], nparts=1, tag='partner_dust')
                else:
                    E.spawn_named('landing_dust', [0], nparts=3, tag='partner_land')
                self.events.append((self.n, 'scripts', 'partner', ev))
        self.run_due('scripts')
        E.phase = 'player'
        st, ev = self.M.step(b, x, y, w) if not (fz_p or self.n in self.mario_off) else (None, [])
        for e in ev:
            if e[0] == 'dust':
                E.spawn_named('walking_dust', [0], nparts=1, tag='mario_dust')
            elif e[0] == 'land':
                E.spawn_named('landing_dust', [0], nparts=3, tag='mario_land')
            elif e[0] == 'hammer':
                self.hammer(e[1])
            self.events.append((self.n, 'player', 'mario', e[0]))
        self.run_due('player')
        if not fz_e: E.update_effects()
        E.phase = 'entities'
        if not fz_s:
            self.ambient('entities')
            self.run_due('entities')
            self.clock['scripts'] += 1; self.clock['entities'] += 1
        self.n += 1


def schedule(W, actions):
    """menu actions -> Systems schedule (press steps from the action expansion)"""
    t = 0
    total = len(S.expand(actions, W.cam))
    for a in actions:
        n = len(S.expand([a], W.cam))
        if a[0] == 'pause':
            W.systems.pause(t, t + 1 + (a[1] if len(a) > 1 else 40))
        elif a[0] == 'ability':
            if not AB.apply(W, t, total): W.systems.warn.append('ability: no template for partner %s' % W.start.get('partner'))
        elif a[0] == 'cmenu' and a[1] == 'right':
            W.systems.cright(t, t + 1 + (a[2] if len(a) > 2 else 20))
        t += n


def predict(start, scen):
    W = World(start, scen)
    schedule(W, scen['actions'])
    inputs = S.expand(scen['actions'], W.cam)
    for inp in inputs: W.step(inp)
    return W


# ---------------------------------------------------------------- comparison
def capture_ops(cap):
    """general-heap calls of a capture: [(step, 'malloc'|'free'|'tail'|'realloc', size or addr, caller)]"""
    out = []
    for ev in cap['events']:
        if ev['pc'] not in (MALLOC, MALLOC_TAIL, FREE, REALLOC) or ev.get('heap') == 'other': continue
        k = {MALLOC: 'malloc', MALLOC_TAIL: 'tail', FREE: 'free', REALLOC: 'realloc'}[ev['pc']]
        out.append((ev['step'], k, ev['a1'], ev.get('caller', 0), ev.get('ret')))
    return out


def layouts_capture(cap, nsteps):
    st = cap['start']
    h = Heap({int(k, 16): v for k, v in st['heap'].items()}, HEAD_GENERAL, st['next_id'])
    per = {}
    for ev in cap['events']:
        if ev['pc'] in (MALLOC, MALLOC_TAIL, FREE, REALLOC) and ev.get('heap') != 'other':
            per.setdefault(ev['step'], []).append(ev)
    out = []
    for s in range(nsteps):
        for ev in per.get(s, []): apply_event(h, ev)
        out.append(sorted((a, v[0], v[1], v[2]) for a, v in h.n.items()))
    return out


def layouts_pred(W, nsteps):
    st = W.start
    h = Heap({int(k, 16): v for k, v in st['heap'].items()}, HEAD_GENERAL, st['next_id'])
    per = {}
    for r in W.E.log: per.setdefault(r[0], []).append(r)
    out = []
    for s in range(nsteps):
        for r in per.get(s, []):
            if r[2] == 'malloc': h.malloc(r[3])
            else: h.free(r[3])
        out.append(sorted((a, v[0], v[1], v[2]) for a, v in h.n.items()))
    return out


def compare(cap, verbose=False):
    scen = dict(cap['scenario']); scen.setdefault('camyaw', cap['camyaw'])
    W = predict(cap['start'], scen)
    n = len(cap['inputs'])
    real = capture_ops(cap)
    rs = {}
    for r in real: rs.setdefault(r[0], []).append(('m', r[2]) if r[1] == 'malloc' else (r[1][0], r[2]))
    ps = {}
    for r in W.E.log: ps.setdefault(r[0], []).append(('m', r[3]) if r[2] == 'malloc' else ('f', r[3]))
    ops_ok = 0; first_op = None
    for s in range(n):
        a, b = rs.get(s, []), ps.get(s, [])
        if a == b: ops_ok += 1
        elif first_op is None: first_op = s
    la, lb = layouts_capture(cap, n), layouts_pred(W, n)
    lay_ok = sum(1 for s in range(n) if la[s] == lb[s])
    first_lay = next((s for s in range(n) if la[s] != lb[s]), None)
    res = {'steps': n, 'ops_exact_steps': ops_ok, 'first_op_diff': first_op, 'layout_exact_steps': lay_ok,
           'first_layout_diff': first_lay, 'real_ops': len(real), 'pred_ops': len(W.E.log), 'warn': W.E.warn[:5],
           'final_layout_exact': la[-1] == lb[-1] if n else True}
    res['warn'] = (W.E.warn + W.systems.warn)[:5]
    if verbose and first_op is not None:
        lo = max(0, first_op - 2)
        for s in range(lo, min(n, first_op + 12)):
            a, b = rs.get(s, []), ps.get(s, [])
            if a or b:
                print('%4d %s real %s' % (s, '  ' if a == b else '!!', [(k, hex(v)) for k, v in a]))
                if a != b:
                    print('          pred %s' % [(r[2][0], hex(r[3]), r[4]) for r in W.E.log if r[0] == s])
    return res, W


def summary(res):
    return ('steps %(steps)d  ops exact in %(ops_exact_steps)d steps (first diff %(first_op_diff)s)  layout exact in '
            '%(layout_exact_steps)d (first diff %(first_layout_diff)s)  final %(final_layout_exact)s  ops real/pred '
            '%(real_ops)d/%(pred_ops)d' % res) + ('  warn %s' % res['warn'] if res['warn'] else '')


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'compare':
        cap = json.load(open(sys.argv[2]))
        res, W = compare(cap, '-v' in sys.argv)
        print(summary(res))
    elif cmd == 'batch':
        for f in sys.argv[2:]:
            cap = json.load(open(f))
            res, W = compare(cap)
            print(os.path.basename(f), summary(res))
    elif cmd == 'predict':
        scen = json.load(open(sys.argv[2])); start = json.load(open(sys.argv[3]))
        start = start.get('start', start)
        W = predict(start, scen)
        out = {'events': W.events, 'heap_ops': W.E.log, 'warn': W.E.warn,
               'final_heap': sorted((a, v) for a, v in W.E.h.n.items())}
        if len(sys.argv) > 4: json.dump(out, open(sys.argv[4], 'w'))
        for r in W.E.log: print('%4d %-8s %-6s %6X %s' % (r[0], r[1], r[2], r[3], r[4]))
        print('warnings:', W.E.warn)
