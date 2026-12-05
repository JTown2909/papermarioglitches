"""The action library as a heap-event model, and the "jump now" predictor.

Measured rules (general heap, omo_11 on top of block 22; steps = 2 frames; see notes_apglib.md):
  * 0x400 malloc/free pairs (callers 0x8012B7B4/0x8012B984, 0x8012B24C/0x8012B568) are balanced inside one step
    and never change the layout, but they overwrite the stale contents of their hole.  Before the menu opens there
    is only one, at the block hit (J+10).
  * effect = instance malloc 0x14 (block 0x20, caller 0x80059FC8) + data malloc (size by effect type).  Both are
    freed together (callers 0x8005A164 data, 0x8005A16C instance) LIFE[data size] steps after creation.
  * effect graphics ('image buffer', caller 0x8005A320): malloc'd right before the instance of an effect type whose
    graphics are not loaded; freed (caller 0x80059B64) GFX_LAG steps after the last instance of that type is freed.
  * the Super Block hit (relative to the first A step J of the jump under the block): J+9 malloc 0x168 (script,
    lives past the menu), J+10 star gfx 0x1230 + star effect (0x38 data, lives past the menu) then one balanced
    0x400 temp buffer (it overwrites whatever stale data is in its best-fit hole), J+11 landing dust
    (0xCC, 3 parts, LIFE 14), J+92 the menu malloc 0x330.
  * Super Block sparkle (0xDC data + 0x1290 gfx): every 50 steps (100 frames) while the block is idle, LIFE 21.
  * hammer swing: malloc 0x168 by 0x8002ACE0 (the camera-shake script, sizeof(Evt)) lives 5 steps and is freed
    first thing in its step; fx_smoke_impact LIFE 12: 0x16C data (6 parts) when hammer.c's swing test misses,
    0xD0 data (3 parts) when it hits (apglib_mario.Mario.hammer_test); both are one effect type (shared graphics).
  * landing after a full jump (A 5 steps, stick neutral after takeoff): landing dust 0xCC (3 parts) at +13, LIFE 14.
    Short hops (A 1-3 steps) make nothing.  Walking dust 0x78 at full stick only, at +0, +5, +10, ... of continuous
    walking (Goompa adds some of his own).  Walking at stick 30-50 makes none.
Within one step the order is (O_* below): hammer script end, the hit star, Goompa's effects, the 0x400 temp, Mario's
effects, effect expiries, graphics frees (update_effects freeDelay: last free + 4, kept if an instance of the type
was created on that step), the hit's 0x168 (J+9), the sparkle."""
from heapsim import Heap, apply_event, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL

LIFE = {0x168: 5, 0x78: 14, 0xCC: 14, 0xD0: 12, 0xDC: 21, 0x16C: 12, 0x38: 10 ** 6}
GFX_LAG = 4
FX_CALLER, GFX_CALLER = 0x80059FC8, 0x8005A320
FXPARTS = {0x78: 1, 0xCC: 3, 0xD0: 3, 0xDC: 5, 0x38: 1, 0x16C: 6}
P400 = (0x8012B7B4, 0x8012B24C)
# gfx size per effect data size (which graphics a type loads)
GFX_OF = {0x78: 0x3270, 0xCC: 0x3270, 0xD0: 0x3270, 0x16C: 0x3270, 0xDC: 0x1290, 0x38: 0x1230}
# effect type (shared graphics) per data size: the hammer's 0xD0 (3 parts) and 0x16C (6 parts) are both smoke_impact
FXTYPE = {0xD0: 'smoke', 0x16C: 'smoke'}

FINISH = [  # (offset from J, kind, size, data size or None)
    (9, 'm', 0x168, None),
    (10, 'fx', 0x14, 0x38),
    (10, 'tmp', 0x400, None),     # balanced per-frame buffer (caller 0x8012B24C): malloc+free, overwrites contents
    (11, 'fx', 0x14, 0xCC),
]
MENU_AT = 92


def clean(events):
    """drop balanced 0x400 pairs and other heaps"""
    out, p400 = [], set()
    for e in events:
        if e['a0'] != HEAD_GENERAL: continue
        if e['pc'] == MALLOC and e['a1'] == 0x400 and e['caller'] in P400:
            p400.add(e.get('sim_ret', id(e))); e['_400'] = True; out.append(e); continue
        out.append(e)
    return out


class Sim:
    """heapsim + effect bookkeeping, fed by real captured events or by model events"""
    def __init__(self, nodes):
        self.h = Heap({k: list(v) for k, v in nodes.items()}, HEAD_GENERAL, 0)
        self.remap = {}
        self.fx = {}          # instance block -> dict(data=, size=, t=)
        self.gfx = {}         # gfx size -> block (loaded graphics, one per 'type' keyed by gfx size+data family)
        self.gfx_type = {}    # data size -> gfx block in use
        self.long = []
        self.last_free = {}   # effect data size -> step its last instance was freed

    def apply(self, ev):
        if ev['pc'] in (FREE, REALLOC):
            ev = dict(ev, a1=self.remap.get(ev['a1'], ev['a1']))
        r = apply_event(self.h, ev)
        if r is not None and 'sim_ret' in ev: self.remap[ev['sim_ret']] = r
        return r

    def malloc(self, size, tag='', t=0):
        ev = {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': size, 'tag': tag, 'step': t, 'model': True}
        return apply_event(self.h, ev)

    def free(self, blk):
        self.h.free(blk)


class Replayer:
    """incremental replay of captured (real) events into a Sim, tracking live effects/graphics with their creation
    steps.  advance(T) applies the events with step < T; snapshot() gives a copy usable by predict_from()."""
    def __init__(self, nodes, events, init=None):
        self.S = S = Sim(nodes)
        self.evs = [e for e in events if e['a0'] == HEAD_GENERAL]
        self.i = 0
        self.live_fx = {}            # inst blk -> [data blk, data size, t]
        self.gfx_live = {}           # gfx blk -> [size, t, type data size or None]
        for inst, dblk, dsz, t in (init or {}).get('fx', []):      # effects alive in the base state (apglib_baseinfo.py)
            self.live_fx[inst] = [dblk, dsz, t]
        S.init_gfx_free = {}
        for gi in (init or {}).get('gfx', []):
            g, typ = gi[0], gi[1]
            self.gfx_live[g] = [GFX_OF.get(typ, 0), -1, typ]
            if len(gi) > 2: S.init_gfx_free[g] = gi[2]          # measured free step (base idle run)
        self.pending_inst = None
        self.last_gfx = None

    def advance(self, upto=None):
        S, live_fx, gfx_live = self.S, self.live_fx, self.gfx_live
        while self.i < len(self.evs) and (upto is None or self.evs[self.i]['step'] < upto):
            e = self.evs[self.i]; self.i += 1
            r = S.apply(e)
            if e['pc'] == MALLOC:
                if e['caller'] == 0x8002ACE0 and e['a1'] == 0x168:      # hammer swing script block, lives 5 steps
                    live_fx[r] = [None, 0x168, e['step']]
                elif e['caller'] == GFX_CALLER:
                    gfx_live[r] = [e['a1'], e['step'], None]; self.last_gfx = r
                elif e['a1'] == 0x14 and e['caller'] == FX_CALLER:
                    lg = self.last_gfx
                    self.pending_inst = (r, e['step'], lg if lg and gfx_live.get(lg, [0, -1])[1] == e['step'] else None)
                    e['tag'] = 'inst'
                elif self.pending_inst and e['step'] == self.pending_inst[1] and e['caller'] not in P400:
                    inst, t, g = self.pending_inst
                    live_fx[inst] = [r, e['a1'], t]
                    S.h.owner[inst]['tag'] = 'fx%s' % FXPARTS.get(e['a1'], '?%x' % e['a1'])
                    S.h.owner[inst]['fxdata'] = e['a1']
                    if g: gfx_live[g][2] = e['a1']
                    self.pending_inst = None
            elif e['pc'] == FREE:
                a = S.remap.get(e['a1'], e['a1'])
                f = live_fx.pop(a, None)
                if f: S.last_free[f[1]] = e['step']
                gfx_live.pop(a, None)
                if a in S.init_gfx_free:       # a base-state graphics block is gone: its measured free step must not
                    S.init_gfx_free = dict(S.init_gfx_free); del S.init_gfx_free[a]   # stick to a later block there
        return self

    def snapshot(self):
        return _copy((self.S, self.live_fx, self.gfx_live))


def replay_capture(nodes, events, upto=None, init=None):
    """one-shot replay: (sim, live fx, live gfx) after the events with step < upto"""
    R = Replayer(nodes, events, init).advance(upto)
    return R.S, R.live_fx, R.gfx_live


def prepare(nodes, events, T, init=None):
    """replay the real events before step T once; reuse the result for many jump times with predict_from().
    init: apglib_baseinfo.py output for the base state (effects/graphics allocated before the capture)"""
    return replay_capture(nodes, events, upto=T, init=init)


def _copy(prep):
    S, live_fx, gfx_live = prep
    S2 = Sim.__new__(Sim)
    S2.h = Heap(S.h.n, S.h.head, S.h.next_id)
    S2.h.owner = dict(S.h.owner); S2.h.history = list(S.h.history)
    S2.remap = dict(S.remap); S2.last_free = dict(S.last_free); S2.init_gfx_free = S.init_gfx_free
    return S2, {k: list(v) for k, v in live_fx.items()}, {k: list(v) for k, v in gfx_live.items()}


def predict(nodes, events, T, J=None, sparkle_phase=None, extra=None, init=None):
    """events: captured real events for steps < T.  Predict the APG menu if the jump's first A step is J (default T),
    Mario standing still from T to J.  sparkle_phase: step s0 such that sparkles spawn at s0 + 50k (None = no
    sparkle model).  extra: list of (step, 'fx', data size) model effects to insert (planner use).
    returns dict(menu=, owner=(blk, tag, size, step, is_model), off=)"""
    return predict_from(prepare(nodes, events, T, init), T, J, sparkle_phase, extra)


# order of heap events inside one step (game frame): step_game_loop runs update_scripts (hit script: the star;
# Goompa's follow code), update_hud_elements (0x400 temp buffer), state_step_world (update_player: Mario's dust,
# landing, hammer; update_effects: effect expiries, then graphics frees), update_entities (Super Block: the hit's
# 0x168 script at J+9, then the sparkle)
O_SCRIPTEND, O_STAR, O_GOOMPA, O_TMP, O_MARIO, O_EXPIRE, O_GFXFREE, O_ENT168, O_SPARKLE = -4, -3, -2, -1, 0, 1, 2, 3, 4
# the hammer's 0x168 block is a script (exec_ShakeCamX's camera shake, sizeof(Evt) = 0x168): it ends in update_scripts,
# before anything else in its step
o_exp = lambda dsz: O_SCRIPTEND if dsz == 0x168 else O_EXPIRE


def predict_from(prep, T, J=None, sparkle_phase=None, extra=None, trace=None):
    """extra: model events [(step, 'fx', data size[, order])] / [(step, 'm168', None[, order])] (order default
    O_MARIO; Goompa's are O_GOOMPA).  Effect graphics (update_effects' freeDelay logic) are freed GFX_LAG steps
    after the last instance of the type is freed, after that step's expiries, unless an instance of the type is
    created by then."""
    J = T if J is None else J
    S, live_fx, gfx_live = _copy(prep)
    h = S.h
    last_free = S.last_free
    sched = []
    for inst, (dblk, dsz, t) in live_fx.items():
        sched.append((t + LIFE.get(dsz, 14), o_exp(dsz), ('freefx', inst, dblk, dsz)))
    gfx_by_type = {}
    last_free = {FXTYPE.get(k, k): v for k, v in sorted(last_free.items(), key=lambda kv: kv[1])}
    live_of = lambda typ: any(FXTYPE.get(v[1], v[1]) == typ for v in live_fx.values())
    for g, (gsz, t, typ) in gfx_live.items():
        typ = FXTYPE.get(typ, typ)
        gfx_by_type[typ if typ is not None else ('g', gsz)] = g
        if typ is not None and not live_of(typ):   # graphics already waiting to go
            if typ in last_free: tf, measured = last_free[typ] + GFX_LAG, False
            else: tf, measured = S.init_gfx_free.get(g, T), True     # base graphics: measured free step
            sched.append((max(T, tf), O_GFXFREE, ('freegfx', typ, g, measured)))
    for off, kind, size, dsz in FINISH:
        o = O_STAR if off == 10 and kind == 'fx' else (O_ENT168 if kind == 'm' else (O_TMP if kind == 'tmp' else O_MARIO))
        sched.append((J + off, o, (kind, size, dsz)))
    for x in (extra or []):
        t, kind, dsz = x[0], x[1], x[2]
        o = x[3] if len(x) > 3 else O_MARIO
        if kind == 'fx': sched.append((t, o, ('fx', 0x14, dsz)))
        elif kind == 'm168': sched.append((t, o, ('m168',)))
    if sparkle_phase is not None:
        s = sparkle_phase
        while s <= J + 9:            # a sparkle due on the hit step still spawns (after the hit script)
            if s >= T: sched.append((s, O_SPARKLE, ('fx', 0x14, 0xDC)))
            s += 50
    sched.sort(key=lambda x: (x[0], x[1]))
    menu_t = J + MENU_AT
    i = 0
    fam = lambda d: 'dust' if d in (0x78,) else d
    while sched:
        sched.sort(key=lambda x: (x[0], x[1]))
        t, o, act = sched.pop(0)
        if t >= menu_t: sched.insert(0, (t, o, act)); break
        if trace is not None: trace.append((t, act))
        if act[0] == 'freefx':
            _, inst, dblk, dsz = act
            if dblk: h.free(dblk)
            h.free(inst)
            live_fx.pop(inst, None)
            typ = FXTYPE.get(dsz, dsz)
            last_free[typ] = t
            if not live_of(typ) and typ in gfx_by_type:
                sched.append((t + GFX_LAG, O_GFXFREE, ('freegfx', typ, gfx_by_type[typ], False)))
        elif act[0] == 'freegfx':
            _, typ, g, measured = act
            if gfx_by_type.get(typ) == g and not live_of(typ) \
                    and ((measured and typ not in last_free) or t >= last_free.get(typ, -99) + GFX_LAG):
                h.free(g); del gfx_by_type[typ]
        elif act[0] == 'm':
            S.malloc(act[1], 'finish', t)
        elif act[0] == 'm168':
            blk = S.malloc(0x168, 'hammer168', t)
            live_fx[blk] = [None, 0x168, t]
            sched.append((t + 5, O_SCRIPTEND, ('freefx', blk, None, 0x168)))
        elif act[0] == 'tmp':
            h.free(S.malloc(act[1], 'tmp400', t))
        elif act[0] == 'fx':
            dsz = act[2]; typ = FXTYPE.get(dsz, dsz)
            if typ not in gfx_by_type and dsz in GFX_OF:
                gfx_by_type[typ] = S.malloc(GFX_OF[dsz], 'gfx%x' % dsz, t)
            inst = apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': 0x14, 'step': t, 'model': True,
                                   'tag': 'fx%s' % FXPARTS.get(dsz, '?'), 'fxdata': dsz})
            dblk = S.malloc(dsz, 'fxdata%x' % dsz, t)
            live_fx[inst] = [dblk, dsz, t]
            sched.append((t + LIFE.get(dsz, 14), o_exp(dsz), ('freefx', inst, dblk, dsz)))
    probe = Heap(h.n, h.head, h.next_id)
    m = probe.malloc(0x330)
    own = h.owner_at(m + 0x108)
    res = {'menu': m}
    # stale 3-part instances inside the menu's footprint (near-miss diagnostics): offsets from the menu start
    res['fx3_offs'] = sorted({blk - m for blk, ln, ev in h.history
                              if ev.get('tag') == 'fx3' and m - 0x200 <= blk < m + 0x330 and h.owner_at(blk + 8)[0] == blk})
    # diagnostics: was a 3-part instance ever allocated at menu+0x100 (and what overwrote its +8 since)?
    res['fx3_100'] = [ev.get('step') for blk, ln, ev in h.history if ev.get('tag') == 'fx3' and blk == m + 0x100]
    o1 = h.owner_at(m + 0x100)
    if o1: res['owner100'] = (o1[0], o1[2].get('tag', ''), o1[2]['a1'], o1[2].get('step'), m + 0x100 - o1[0])
    o2 = h.owner_at(m + 0x18C)      # enabled[0]: must be nonzero for A to select the entry
    if o2: res['owner18c'] = (o2[0], o2[2].get('tag', ''), o2[2]['a1'], o2[2].get('step'), m + 0x18C - o2[0])
    if own:
        blk, ln, ev = own
        res['owner'] = (blk, ev.get('tag', ''), ev['a1'], ev.get('step'), ev.get('model', False))
        res['off'] = m + 0x108 - blk
    return res


def describe(res):
    o = res.get('owner')
    if not o: return 'menu %08X owner ?' % res['menu']
    s = 'menu %08X id-word on %08X+%X (%s size %X step %s%s)' % (res['menu'], o[0], res['off'], o[1], o[2], o[3],
                                                             ' model' if o[4] else '')
    o1 = res.get('owner100')
    if o1 and (o1[0], o1[4]) != (o[0], res['off'] - 8): s += '; +0x100 on %08X+%X (%s)' % (o1[0], o1[4], o1[1])
    return s


def is_bombette(res):
    o = res.get('owner')
    return bool(o) and o[1] == 'fx3' and res['off'] == 8


def predict_series(prep, T, Js, sparkle_phase=None, extra=None, jextra=None):
    """predict_from(prep, T, J, sparkle_phase, [e for e in extra if e[0] < J]) for every J in Js (sorted, >= T), in
    one forward pass: the heap at the start of step J does not depend on J, so it is simulated once and copied at
    each J, then only the finish (FINISH, sparkles to J+9, expiries) is run to the menu.
    jextra: {J: model events at steps >= J that belong to the jump at J (Goompa during the finish)}.  -> [result per J]"""
    import heapq
    S, live_fx, gfx_live = _copy(prep)
    h = S.h
    last_free = {FXTYPE.get(k, k): v for k, v in sorted(S.last_free.items(), key=lambda kv: kv[1])}
    cnt = [0]
    sched = []

    def push(t, o, act, origin=''):
        cnt[0] += 1; heapq.heappush(sched, (t, o, cnt[0], act, origin))

    for inst, (dblk, dsz, t) in live_fx.items():
        push(t + LIFE.get(dsz, 14), o_exp(dsz), ('freefx', inst, dblk, dsz))
    gfx_by_type = {}
    live_of = lambda lf, typ: any(FXTYPE.get(v[1], v[1]) == typ for v in lf.values())
    for g, (gsz, t, typ) in gfx_live.items():
        typ = FXTYPE.get(typ, typ)
        gfx_by_type[typ if typ is not None else ('g', gsz)] = g
        if typ is not None and not live_of(live_fx, typ):
            if typ in last_free: tf, measured = last_free[typ] + GFX_LAG, False
            else: tf, measured = S.init_gfx_free.get(g, T), True
            push(max(T, tf), O_GFXFREE, ('freegfx', typ, g, measured))
    for x in (extra or []):
        t, kind, dsz = x[0], x[1], x[2]
        o = x[3] if len(x) > 3 else O_MARIO
        if kind == 'fx': push(t, o, ('fx', 0x14, dsz), 'x')
        elif kind == 'm168': push(t, o, ('m168',), 'x')
    if sparkle_phase is not None:
        s = sparkle_phase
        while s <= Js[-1] + 9:
            if s >= T: push(s, O_SPARKLE, ('fx', 0x14, 0xDC), 'sp')
            s += 50

    def run(st, until):
        h, live_fx, gfx_by_type, last_free, sched = st
        while sched and sched[0][0] < until:
            t, o, _, act, origin = heapq.heappop(sched)
            k = act[0]
            if k == 'freefx':
                _, inst, dblk, dsz = act
                if dblk: h.free(dblk)
                h.free(inst)
                live_fx.pop(inst, None)
                typ = FXTYPE.get(dsz, dsz)
                last_free[typ] = t
                if not live_of(live_fx, typ) and typ in gfx_by_type:
                    cnt[0] += 1; heapq.heappush(sched, (t + GFX_LAG, O_GFXFREE, cnt[0], ('freegfx', typ, gfx_by_type[typ], False), ''))
            elif k == 'freegfx':
                _, typ, g, measured = act
                if gfx_by_type.get(typ) == g and not live_of(live_fx, typ) \
                        and ((measured and typ not in last_free) or t >= last_free.get(typ, -99) + GFX_LAG):
                    h.free(g); del gfx_by_type[typ]
            elif k == 'm':
                apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': act[1], 'tag': 'finish', 'step': t, 'model': True})
            elif k == 'm168':
                blk = apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': 0x168, 'tag': 'hammer168', 'step': t, 'model': True})
                live_fx[blk] = [None, 0x168, t]
                cnt[0] += 1; heapq.heappush(sched, (t + 5, O_SCRIPTEND, cnt[0], ('freefx', blk, None, 0x168), ''))
            elif k == 'tmp':
                h.free(apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': act[1], 'tag': 'tmp400', 'step': t, 'model': True}))
            elif k == 'fx':
                dsz = act[2]; typ = FXTYPE.get(dsz, dsz)
                if typ not in gfx_by_type and dsz in GFX_OF:
                    gfx_by_type[typ] = apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': GFX_OF[dsz], 'tag': 'gfx%x' % dsz,
                                                       'step': t, 'model': True})
                inst = apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': 0x14, 'step': t, 'model': True,
                                       'tag': 'fx%s' % FXPARTS.get(dsz, '?'), 'fxdata': dsz})
                dblk = apply_event(h, {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': dsz, 'tag': 'fxdata%x' % dsz, 'step': t, 'model': True})
                live_fx[inst] = [dblk, dsz, t]
                cnt[0] += 1; heapq.heappush(sched, (t + LIFE.get(dsz, 14), o_exp(dsz), cnt[0], ('freefx', inst, dblk, dsz), ''))

    st = (h, live_fx, gfx_by_type, last_free, sched)
    out = []
    for J in Js:
        run(st, J)
        h2 = Heap(h.n, h.head, h.next_id); h2.owner = dict(h.owner); h2.history = list(h.history)
        sched2 = [e for e in sched if e[4] == '' or (e[4] == 'sp' and e[0] <= J + 9)]
        heapq.heapify(sched2)
        st2 = (h2, {k: list(v) for k, v in live_fx.items()}, dict(gfx_by_type), dict(last_free), sched2)
        for off, kind, size, dsz in FINISH:
            o = O_STAR if off == 10 and kind == 'fx' else (O_ENT168 if kind == 'm' else (O_TMP if kind == 'tmp' else O_MARIO))
            cnt[0] += 1; heapq.heappush(sched2, (J + off, o, cnt[0], (kind, size, dsz), 'f'))
        for x in (jextra or {}).get(J, []):
            cnt[0] += 1
            heapq.heappush(sched2, (x[0], x[3] if len(x) > 3 else O_MARIO, cnt[0], ('fx', 0x14, x[2]) if x[1] == 'fx' else ('m168',), 'f'))
        run(st2, J + MENU_AT)
        out.append(_result(h2))
    return out


def _result(h):
    probe = Heap(h.n, h.head, h.next_id)
    m = probe.malloc(0x330)
    own = h.owner_at(m + 0x108)
    res = {'menu': m}
    res['fx3_offs'] = sorted({blk - m for blk, ln, ev in h.history
                              if ev.get('tag') == 'fx3' and m - 0x200 <= blk < m + 0x330 and h.owner_at(blk + 8)[0] == blk})
    # diagnostics: was a 3-part instance ever allocated at menu+0x100 (and what overwrote its +8 since)?
    res['fx3_100'] = [ev.get('step') for blk, ln, ev in h.history if ev.get('tag') == 'fx3' and blk == m + 0x100]
    o1 = h.owner_at(m + 0x100)
    if o1: res['owner100'] = (o1[0], o1[2].get('tag', ''), o1[2]['a1'], o1[2].get('step'), m + 0x100 - o1[0])
    o2 = h.owner_at(m + 0x18C)      # enabled[0]: must be nonzero for A to select the entry
    if o2: res['owner18c'] = (o2[0], o2[2].get('tag', ''), o2[2]['a1'], o2[2].get('step'), m + 0x18C - o2[0])
    if own:
        blk, ln, ev = own
        res['owner'] = (blk, ev.get('tag', ''), ev['a1'], ev.get('step'), ev.get('model', False))
        res['off'] = m + 0x108 - blk
    return res
