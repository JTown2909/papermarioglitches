"""Offline heap prediction over a heapall_trace.py trace (all heaps: general, battle, collision, sprite).

usage: python3 heapall_predict.py TRACE.json [mode options]

  (default) report      per-heap summary (used / free / largest free over the trace, lowest point, NULL mallocs
                        with their NULL behaviour), and a step table (--every K)
  --fails               "what fails first": for every distinct request seen in the trace (heap, caller, size) and
                        every built-in / captured action, the first step at which it would get NULL, and what the
                        game does then (decomp NULL-check table in data/heapall/tables.json)
  --probe S[,S..]       at the end of step S (or 'end'): which actions still get their memory
  --action NAME=TRACE:S0:S1   add a captured action: the allocator calls of steps S0..S1-1 of another trace,
                        replayed as one request sequence (frees matched to their mallocs inside the window)
  --room MAP            room for the built-in actions (default: the trace's room at the probe step)
  --edit EDITS.json     what-if: replay the trace with edits, identity-tracked (a free goes to wherever its own
                        malloc landed in the edited replay; frees of dropped mallocs are dropped). EDITS: a list of
                          {"op":"drop","sel":SEL}   {"op":"resize","sel":SEL,"size":N}   {"op":"shift","sel":SEL,"by":D}
                          {"op":"insert","step":S,"heap":"general","size":N,"free_step":T,"label":"x"}
                        SEL: {"uid":N} | {"uids":[..]} | any of {"k":"m","heap":"general","who":"substr","size":N,
                        "steps":[a,b]}  (who matches the caller name). Reports where every changed / tracked
                        allocation lands, the per-heap difference at the end, and the first NULL.
  --track SEL.json      (with --edit) also report where these allocations land, original vs edited
  --repeat S0:P[:K]     repetition: steps S0.. of the trace hold K (default: as many as fit) periods of P steps of a
                        repeating action. Calls whose (heap, caller, size) count is the same in every period are the
                        action's template (frees kept relative to their malloc's period); the rest are grouped into
                        independent ambient timers (own period and phase). The trace is replayed exactly up to the
                        end of the observed periods, then the template and the ambient timers are extrapolated.
     --periods N        periods to extrapolate (default 400; stops at the first halting NULL)
     --phase scan|N     ambient phase(s) in steps (default: as captured)
     --compare TRACE2   check the extrapolation against a longer trace of the same action (per period stats)
  --json OUT.json       write the result
"""
import json, sys, os, argparse, heapq, copy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heapsim import MALLOC, MALLOC_TAIL, FREE, REALLOC, align16
from heapall_core import AllHeaps, SimHeap, HEAPS, HEAD, CREATE, heap_stats, tables, alias

KPC = {'m': MALLOC, 't': MALLOC_TAIL, 'f': FREE, 'r': REALLOC, 'c': CREATE}
HEAPNAMES = [HEAPS[h][0] for h in HEAPS]


# ----------------------------------------------------------------------------------------------- NULL behaviour
SPECIAL = [  # (prefix of the caller name, label, behaviour, halts)
    ('fx:', 'effect data block', "ASSERT(effect->data) in the effect's main: crash screen, game halts", True),
    ('create_effect_instance', 'effect instance (0x14)', 'ASSERT(newEffectInst): crash screen, game halts', True),
    ('load_effect', 'effect graphics', 'ASSERT(graphics): crash screen, game halts', True),
    ('imgfx', 'imgfx buffer', 'no NULL check: vertex/keyframe writes through NULL (verified kmr_03: the game freezes)', True),
    ('load_asset_by_name', 'asset (map shape/hit/bg/tex, portrait, stage) or its table buffer',
     'no NULL check: DMA to address 0, decode from NULL (verified: freeze)', True),
    ('get_asset_offset', 'asset table buffer', 'no NULL check: DMA to address 0, then strcmp from NULL: freeze', True),
    ('update_effects(gfx free)', '-', '-', False),
    ('draw_msg', 'draw_msg 0x400 text buffer', 'no NULL check: message DMA to address 0', True),
    ('get_msg_properties', 'message measure buffer 0x400', 'no NULL check: message DMA to address 0', True),
]
NULLKIND = {'assert': ('ASSERT right after the call: crash screen, game halts', True),
            'none': ('no NULL check: the caller writes / DMAs through NULL (address 0 = exception vectors): '
                     'corruption, freeze or crash', True),
            'checked': ('NULL checked: the caller skips the work, game continues', False)}


def behaviour(who):
    """(label, behaviour, halts) for a caller name"""
    for pre, label, beh, h in SPECIAL:
        if who.startswith(pre): return label, beh, h
    fn = who.split('+')[0]
    nc = tables()['null_checks'].get(fn)
    if nc:
        k = 'none' if 'none' in nc['kinds'] else nc['kinds'][0]
        beh, h = NULLKIND[k]
        if len(nc['kinds']) > 1: beh += ' (this function has several sites: %s)' % ','.join(nc['kinds'])
        return fn, beh, h
    if fn.startswith('func_') or fn.startswith('map'):
        return fn, 'unknown: function not named in the JP symbols (look it up in the decomp)', True
    return fn, 'unknown: not in the decomp NULL-check scan', True


# ----------------------------------------------------------------------------------------------- replay
def start_heaps(d):
    nodes = {int(hd, 16): ({int(k, 16): v for k, v in nd.items()} if nd else None) for hd, nd in d['start_nodes'].items()}
    return AllHeaps(nodes, d.get('start_next_id', 0))


def wname(d, x):
    return alias(d['names'].get('%x' % x['who'], '%x' % x['who'])) if x.get('who') is not None else x.get('label', '?')


class Replay:
    """replays trace events (or edited / synthetic ones) on AllHeaps with identity tracking:
    addr[uid] = where malloc uid currently lives; a free / realloc names the uid it frees ('of')"""
    def __init__(self, d, H=None):
        self.d = d
        self.H = H if H is not None else start_heaps(d)
        self.addr = {}
        self.placed = {}          # uid -> address the malloc returned (kept after the free)
        self.nulls = []

    def apply(self, uid, x, step=None):
        k = x['k']
        if k not in KPC: return None
        hd = HEAD.get(x['h'])
        if hd is None: return None
        if k == 'c':
            self.H.apply({'pc': CREATE, 'a0': hd, 'a1': x['a1']})
            lo, hi = hd, hd + HEAPS[hd][1]
            self.addr = {u: a for u, a in self.addr.items() if not (a and lo <= a < hi)}
            return None
        if k in 'mt':
            r, info = self.H.apply({'pc': KPC[k], 'a0': hd, 'a1': x['a1']})
            self.addr[uid] = r
            self.placed[uid] = r
            if not r and info != 'unknown-heap':
                self.nulls.append({'uid': uid, 'step': x['s'] if step is None else step, 'heap': x['h'],
                                   'size': x['a1'], 'who': wname(self.d, x)})
            return r
        of = x.get('of')
        if isinstance(of, (int, str)) and of != 'pre':
            if of not in self.addr: return None            # its malloc was dropped / failed
            a = self.addr.pop(of) if k == 'f' else self.addr.get(of)
            if not a: return None
        else:
            a = x['a1']
        if k == 'f':
            self.H.apply({'pc': FREE, 'a0': hd, 'a1': a}); return None
        r, info = self.H.apply({'pc': REALLOC, 'a0': hd, 'a1': a, 'a2': x['a2']})
        return r

    def resync(self, row):
        for nm, nodes in (row.get('resync') or {}).items():
            hd = HEAD[nm]
            self.H.h[hd] = SimHeap({int(k, 16): v for k, v in nodes.items()}, hd, 0) if nodes else None


def by_step(d):
    ev = {}
    for i, x in enumerate(d['events']):
        ev.setdefault(x['s'], []).append((i, x))
    return ev


def stats_row(H):
    return {HEAPS[hd][0]: heap_stats(h) for hd, h in H.h.items() if h is not None}


def replay_trace(d, upto=None, on_step=None):
    """replay the whole trace (resync where the capture resynced); returns (Replay, per-step stats)"""
    R = Replay(d)
    evs = by_step(d)
    rows = []
    for row in d['steps']:
        s = row['s']
        if upto is not None and s >= upto: break
        for i, x in evs.get(s, []): R.apply(i, x)
        R.resync(row)
        st = stats_row(R.H)
        rows.append(st)
        if on_step: on_step(s, R)
    if upto is None and d['steps']:
        # calls of the step that never returned (halt): applied, but no per-step row
        for s in sorted(k for k in evs if k > d['steps'][-1]['s']):
            for i, x in evs[s]: R.apply(i, x)
    return R, rows


# ----------------------------------------------------------------------------------------------- actions
def room_of(d, s):
    w = d['steps'][min(s, len(d['steps']) - 1)]['where'] if d['steps'] else d['where0']
    for nm, m in tables()['maps'].items():
        if m['area'] == w[0] and m['map'] == w[1]: return nm
    return None


def _load(key, heap_tbl, size, keep=False, decomp=None):
    T = tables()['asset_table_size']
    ops = [('m', key + '_tbl', heap_tbl, T, 'load_asset_by_name'), ('m', key, 'general', size, 'load_asset_by_name'),
           ('f', key + '_tbl')]
    return ops if keep else ops + [('f', key)]


def builtin_actions(room):
    """request sequences of common actions; sizes from the ROM (tables.json) for ROOM.  heap of the asset table
    buffer = heap_malloc's heap in the context at the time (world -> general, battle/pause -> battle)."""
    t = tables()
    m = t['maps'].get(room) or {}
    sh = (m.get('shape') or [0])[0]; hit = m.get('hit') or [0, 0]; bg = (m.get('bg_size') or [0])[0]
    reload = (_load('shape', 'general', sh) + _load('hit', 'general', hit[0], keep=True) +
              [('m', 'hitu', 'general', hit[1], 'load_map_hit_asset'), ('f', 'hit'), ('f', 'hitu')] +
              (_load('bg', 'general', bg) if bg else []) +
              [('m', 'tex_tbl', 'general', t['asset_table_size'], 'get_asset_offset'), ('f', 'tex_tbl')])
    acts = {
        'text box (sign / NPC / tattle)': [('m', 's', 'general', 0x168, 'start_script'),
                                           ('m', 'msg', 'general', 0x400, 'get_msg_properties'), ('f', 'msg')],
        'popup menu (C-left/right)': [('m', 'h%d' % i, 'general', 0x54, 'hud_element_create') for i in range(6)] +
                                     [('m', 'msg', 'general', 0x400, 'draw_msg'), ('f', 'msg')],
        'world reload (unpause / battle end) for %s' % room: reload,
    }
    for eff in ('walking_dust', 'sparkles', 'smoke_impact', 'stars_burst', 'damage_stars', 'emote'):
        e = next((x for x in t['effects'] if x and x['name'] == eff), None)
        if e and e['gfx_size']:
            acts['effect %s (graphics %d, if not loaded)' % (eff, e['gfx_size'])] = [
                ('m', 'g', 'general', e['gfx_size'], 'load_effect'), ('m', 'i', 'general', 0x14, 'create_effect_instance')]
    for p in ('kurio', 'kameki', 'pinki', 'pareta', 'resa', 'akari', 'opuku', 'pokopi'):
        a = t['assets'].get('party_' + p)
        if a: acts['partner portrait party_%s (pause menu)' % p] = [('m', 'p', 'general', a[0], 'load_asset_by_name'), ('f', 'p')]
    return acts


def captured_action(spec):
    """NAME=TRACE:S0:S1 -> (name, ops): allocator calls of steps S0..S1-1, frees matched inside the window"""
    nm, _, rest = spec.partition('=')
    path, s0, s1 = rest.rsplit(':', 2)
    d = json.load(open(path))
    s0, s1 = int(s0), int(s1)
    ops, inwin = [], set()
    for i, x in enumerate(d['events']):
        if not (s0 <= x['s'] < s1) or x['k'] not in 'mtfcr': continue
        if x['k'] == 'c':
            ops.append(('c', x['h'], x['a1']))
        elif x['k'] in 'mt':
            ops.append(('m' if x['k'] == 'm' else 't', i, x['h'], x['a1'], wname(d, x))); inwin.add(i)
        elif x['k'] == 'r' and x.get('of') in inwin:
            ops.append(('r', x['of'], x['a2']))
        elif x['k'] == 'f' and x.get('of') in inwin:
            ops.append(('f', x['of']))
    return nm, ops


def run_action(H, ops):
    """apply ops to a copy of H; returns None if every malloc got memory, else the failing op info"""
    t = H.copy()
    live = {}
    for op in ops:
        if op[0] == 'c':
            t.apply({'pc': CREATE, 'a0': HEAD[op[1]], 'a1': op[2]})
            live = {k: v for k, v in live.items() if v[1] != HEAD[op[1]]}
            continue
        if op[0] == 'r':
            if op[1] in live:
                a, hd = live[op[1]]
                t.apply({'pc': REALLOC, 'a0': hd, 'a1': a, 'a2': op[2]})
            continue
        if op[0] == 'f':
            if op[1] in live:
                a, hd = live.pop(op[1])
                t.apply({'pc': FREE, 'a0': hd, 'a1': a})
            continue
        kind, key, heap, size, who = op
        if not size: continue
        hd = HEAD[heap]
        if t.h[hd] is None: continue
        r, info = t.apply({'pc': MALLOC if kind == 'm' else MALLOC_TAIL, 'a0': hd, 'a1': size})
        if not r:
            label, beh, halts = behaviour(who)
            return {'heap': heap, 'size': size, 'who': who, 'what': label, 'effect': beh, 'halts': halts}
        live[key] = (r, hd)
    return None


def probe_text(res):
    return 'works' if res is None else 'FAILS: %s %d bytes on the %s heap (%s) -> %s' % (
        res['what'], res['size'], res['heap'], res['who'], res['effect'])


# ----------------------------------------------------------------------------------------------- what-if edits
def match(sel, uid, x, d):
    if 'uid' in sel: return uid == sel['uid']
    if 'uids' in sel: return uid in sel['uids']
    if 'k' in sel and x['k'] != sel['k']: return False
    if 'heap' in sel and x.get('h') != sel['heap']: return False
    if 'size' in sel and x.get('a1') != sel['size']: return False
    if 'who' in sel and sel['who'] not in wname(d, x): return False
    if 'steps' in sel and not (sel['steps'][0] <= x['s'] < sel['steps'][1]): return False
    return x['k'] in KPC


def edited_events(d, edits):
    """[(order_key, uid, event)] after applying edits"""
    out = []
    drop, resize, shift = set(), {}, {}
    for ed in edits:
        for i, x in enumerate(d['events']):
            if ed['op'] in ('drop', 'resize', 'shift') and match(ed['sel'], i, x, d):
                if ed['op'] == 'drop' and x['k'] in 'mt': drop.add(i)
                elif ed['op'] == 'drop': drop.add(i)
                elif ed['op'] == 'resize': resize[i] = ed['size']
                elif ed['op'] == 'shift': shift[i] = ed['by']
    for i, x in enumerate(d['events']):
        if i in drop: continue
        if x['k'] == 'f' and x.get('of') in drop: continue
        y = dict(x)
        if i in resize: y['a1'] = resize[i]
        s = x['s'] + shift.get(i, 0)
        y['s'] = s
        out.append(((s, 0 if i not in shift else 1, i), i, y))
    for n, ed in enumerate(edits):
        if ed['op'] == 'insert':
            uid = 'ins%d' % n
            out.append(((ed['step'], -1, -1), uid, {'s': ed['step'], 'k': 'm', 'h': ed.get('heap', 'general'),
                                                     'a1': ed['size'], 'label': ed.get('label', uid)}))
            if ed.get('free_step') is not None:
                out.append(((ed['free_step'], -1, -1), uid + 'f', {'s': ed['free_step'], 'k': 'f',
                                                                     'h': ed.get('heap', 'general'), 'of': uid, 'a1': 0}))
    out.sort(key=lambda z: z[0])
    return out


def whatif(d, edits, track_sel=None):
    R0, rows0 = replay_trace(d)
    R1 = Replay(d)
    resy = {row['s']: row for row in d['steps'] if row.get('resync')}
    cur = None
    for key, uid, x in edited_events(d, edits):
        if cur is not None and x['s'] != cur and cur in resy: R1.resync(resy[cur])
        cur = x['s']
        R1.apply(uid, x)
    ins = {'ins%d' % n: {'label': ed.get('label', 'ins%d' % n), 'a1': ed['size'], 'h': ed.get('heap', 'general'),
                         's': ed['step']} for n, ed in enumerate(edits) if ed['op'] == 'insert'}
    changed, moved = [], 0
    for uid in sorted(set(R0.placed) | set(R1.placed), key=str):
        a0, a1 = R0.placed.get(uid), R1.placed.get(uid)
        tracked = track_sel and isinstance(uid, int) and match(track_sel, uid, d['events'][uid], d)
        if a0 != a1: moved += 1
        if (a0 != a1 and (uid in R0.addr or uid in R1.addr or not isinstance(uid, int))) or tracked:
            x = d['events'][uid] if isinstance(uid, int) else ins.get(uid, {'label': uid, 'a1': 0, 'h': '?', 's': '?'})
            changed.append({'uid': uid, 'who': wname(d, x), 'heap': x.get('h'), 'size': x.get('a1'), 'step': x.get('s'),
                            'orig': '%x' % a0 if a0 else a0, 'edited': '%x' % a1 if a1 else a1,
                            'alive_at_end': uid in R1.addr})
    end0, end1 = stats_row(R0.H), stats_row(R1.H)
    return {'mallocs_placed_elsewhere': moved, 'changed_live_blocks_at_end': changed, 'end_orig': end0, 'end_edited': end1,
            'nulls_orig': R0.nulls, 'nulls_edited': R1.nulls}


# ----------------------------------------------------------------------------------------------- repetition
def key_of(d, x, i=None):
    """grouping key of a malloc: (heap, caller function, size). An effect instance (create_effect_instance) or
    effect graphics load (load_effect) is keyed by the effect whose data malloc follows it (fx:<name>), so different
    effects on different timers are told apart."""
    w = wname(d, x).split('+')[0]
    k = (x['h'], w, align16(x['a1']) if x['k'] in 'mt' else 0)
    if i is not None and w in ('create_effect_instance', 'load_effect'):
        ev = d['events']
        for j in range(i + 1, min(i + 8, len(ev))):
            if ev[j]['k'] in 'mt':
                wj = wname(d, ev[j])
                if wj.startswith('fx:'): return k + (wj.split('+')[0],)
                if wname(d, ev[j]).split('+')[0] not in ('create_effect_instance', 'load_effect'): break
    return k


def build_template(d, S0, P, K):
    """split the calls of the K observed periods into the action template and ambient timers"""
    ev = d['events']
    per = lambda s: (s - S0) // P
    mal = [(i, x) for i, x in enumerate(ev) if x['k'] in 'mt' and S0 <= x['s'] < S0 + K * P]
    cnt = {}
    for i, x in mal:
        cnt.setdefault(key_of(d, x, i), [0] * K)[per(x['s'])] += 1
    locked = {k for k, v in cnt.items() if len(set(v)) == 1 and v[0] > 0}
    # ... and at the same offset in every period (+-2 steps): a timer that drifts against the period (an ambient
    # effect that happens to fire once per period) is not part of the action
    offs = {}
    for i, x in mal:
        k = key_of(d, x, i)
        if k in locked:
            p = per(x['s'])
            lst = offs.setdefault(k, {}).setdefault(p, [])
            lst.append(x['s'] - S0 - p * P)
    for k, byp in offs.items():
        for n in range(len(byp[0])):
            o = [byp[p][n] for p in byp]
            if max(o) - min(o) > 2: locked.discard(k); break
    # short-lived blocks (freed within 2 steps, same period: e.g. the 0x210 shiver keyframes, 0x400 text buffers)
    # stay with the period they occur in even when their count varies from period to period
    fstep = {x['of']: x['s'] for x in ev if x['k'] == 'f' and isinstance(x.get('of'), int)}
    trans = {i for i, x in mal if i in fstep and fstep[i] - x['s'] <= 2 and per(fstep[i]) == per(x['s'])}
    ordinal = {}           # uid -> (period, (key, n-th malloc of that key in the period))
    seq = {}
    for i, x in mal:
        k = key_of(d, x, i)
        if k in locked or i in trans:
            p = per(x['s'])
            n = seq[(p, k)] = seq.get((p, k), -1) + 1
            ordinal[i] = (p, (k, n))
    tp = K - 1
    tl = []
    for i, x in enumerate(ev):
        if not (S0 + tp * P <= x['s'] < S0 + (tp + 1) * P): continue
        off = x['s'] - (S0 + tp * P)
        if x['k'] == 'c':
            tl.append((off, i, 'c', 0, x['h'], x['a1'], wname(d, x)))
        elif x['k'] in 'mt' and i in ordinal:
            tl.append((off, i, x['k'], ordinal[i][1], x['h'], x['a1'], wname(d, x)))
        elif x['k'] in 'fr' and x.get('of') in ordinal:
            p0, o = ordinal[x['of']]
            tl.append((off, i, x['k'], (tp - p0, o), x['h'], x.get('a2'), wname(d, x)))
    # ambient: everything else (non-locked mallocs), clustered by gaps
    amb = [(i, x) for i, x in mal if i not in ordinal]
    streams = []
    if amb:
        cl = [[amb[0]]]
        for i, x in amb[1:]:
            (cl[-1].append((i, x)) if x['s'] - cl[-1][-1][1]['s'] <= 3 else cl.append([(i, x)]))
        starts = [c[0][1]['s'] for c in cl]
        aper = sorted(b - a for a, b in zip(starts, starts[1:]))[len(starts) // 2 - 1] if len(starts) > 1 else None
        uids = {}
        for c in cl:
            for i, x in c: uids[i] = c
        # template of the timer: the last cluster whose blocks are all freed in the trace
        freed = {x.get('of') for x in ev if x['k'] == 'f'}
        use = [c for c in cl if all(i in freed for i, x in c)] or cl
        c = use[-1]
        c0 = c[0][1]['s']
        ids = {i: n for n, (i, x) in enumerate(c)}
        atl = []
        for i, x in enumerate(ev):
            if i in ids: atl.append((x['s'] - c0, i, x['k'], ids[i], x['h'], x['a1'], wname(d, x)))
            elif x['k'] == 'f' and x.get('of') in ids: atl.append((x['s'] - c0, i, 'f', (0, ids[x['of']]), x['h'], 0, ''))
        streams.append({'timeline': sorted(atl), 'period': aper, 'starts': starts,
                        'clusters': [[i for i, x in cc] for cc in cl],
                        'sizes': ['%s %x' % (x['h'], x['a1']) for i, x in c]})
    leak = {}
    freed_in = {t[3] for t in tl if t[2] == 'f'}
    recreated = {t[4] for t in tl if t[2] == 'c'}
    for t in tl:
        if t[2] in 'mt' and t[4] not in recreated and (0, t[3]) not in freed_in:
            # freed in a later period? look for a free with dp > 0 of this ordinal
            if not any(u[2] == 'f' and u[3][1] == t[3] for u in tl):
                leak[t[4]] = leak.get(t[4], 0) + align16(t[5]) + 0x10
    return {'S0': S0, 'P': P, 'K': K, 'timeline': sorted(tl), 'ordinal': ordinal, 'locked': sorted(map(list, locked)),
            'ambient': streams, 'leak_per_period': leak}


def extrapolate(d, tm, N, amb_phase=None, probes=(), acts=None, stop_on_halt=True):
    S0, P, K = tm['S0'], tm['P'], tm['K']
    end_obs = S0 + K * P
    R, rows = replay_trace(d, upto=end_obs)
    H = R.H
    table = {}              # (period, ordinal) -> address, observed periods from the replay
    for uid, (p, o) in tm['ordinal'].items():
        if uid in R.addr: table[(p, o)] = R.addr[uid]
    atable = {}
    pq = []
    seq = 0
    for p in range(K, K + N):
        for off, i, k, o, h, sz, who in tm['timeline']:
            heapq.heappush(pq, (S0 + p * P + off, i, ('T', p, k, o, h, sz, who)))
    for si, stm in enumerate(tm['ambient']):
        if not stm['period']: continue
        last = stm['starts'][-1]
        ph = (last - S0) % stm['period'] if amb_phase is None else amb_phase
        t0 = S0 + ((end_obs - S0) // stm['period']) * stm['period'] + ph
        while t0 < end_obs: t0 += stm['period']
        j = 0
        while t0 + j * stm['period'] < S0 + (K + N) * P:
            for off, i, k, o, h, sz, who in stm['timeline']:
                heapq.heappush(pq, (t0 + j * stm['period'] + off, i, ('A', (si, j), k, o, h, sz, who)))
            j += 1
    # ambient clusters still running at the end of the observed periods: their remaining frees, from the template
    for si, stm in enumerate(tm['ambient']):
        span = max([t[0] for t in stm['timeline']] or [0])
        for cs, cl in zip(stm['starts'], stm['clusters']):
            if cs + span < end_obs - 0 and cs < end_obs - span: continue
            if len(cl) != sum(1 for t in stm['timeline'] if t[2] in 'mt'): continue
            for n, uid in enumerate(cl):
                if R.addr.get(uid): atable[(('obs', si, cs), n)] = R.addr[uid]
            for off, i, k, o, h, sz, who in stm['timeline']:
                if k == 'f' and cs + off >= end_obs:
                    heapq.heappush(pq, (cs + off, i, ('A', ('obs', si, cs), k, o, h, sz, who)))
    out, fails, halted, prob = [], [], None, {}
    pend_p = K
    lows = {}
    while pq:
        t, i, (src, p, k, o, h, sz, who) = heapq.heappop(pq)
        while t >= S0 + (pend_p + 1) * P:
            st = stats_row(H)
            out.append({'period': pend_p + 1, 'step': S0 + (pend_p + 1) * P, 'stats': st,
                        'low_largest': dict(lows)})
            lows = {}
            if pend_p + 1 in probes and acts:
                prob[pend_p + 1] = {nm: probe_text(run_action(H, ops)) for nm, ops in acts.items()}
            pend_p += 1
        hd = HEAD[h]
        if k == 'c':
            H.apply({'pc': CREATE, 'a0': hd, 'a1': sz})
            lo, hi = hd, hd + HEAPS[hd][1]
            for tb in (table, atable):
                for kk in [kk for kk, v in tb.items() if lo <= v < hi]: del tb[kk]
            continue
        if H.h[hd] is None: continue
        if k in 'mt':
            r, info = H.apply({'pc': KPC[k], 'a0': hd, 'a1': sz})
            if not r:
                label, beh, halts = behaviour(who)
                f = {'period': (t - S0) // P + 1, 'step': t, 'heap': h, 'size': sz, 'who': who, 'what': label,
                     'effect': beh, 'halts': halts, 'source': 'action' if src == 'T' else 'ambient timer'}
                fails.append(f)
                if halts and halted is None: halted = f
                if halts and stop_on_halt: break
            else:
                if src == 'T': table[(p, o)] = r
                else: atable[(p, o)] = r
            hs = H.h[hd]
            lf = max((ln for a, nx, ln, al, mid in hs.walk() if not al), default=0)
            lows[h] = min(lows.get(h, lf), lf)
        else:
            if src == 'T':
                a = table.pop((p - o[0], o[1]), None)
            else:
                a = atable.pop((p, o[1]), None)
            if a:
                if k == 'f': H.apply({'pc': FREE, 'a0': hd, 'a1': a})
                elif k == 'r':
                    r = H.apply({'pc': REALLOC, 'a0': hd, 'a1': a, 'a2': sz})[0]
                    if src == 'T': table[(p - o[0], o[1])] = a     # in place (a move logs its own malloc/free)
    return {'rows': out, 'fails': fails, 'halted': halted, 'probes': prob}


# ----------------------------------------------------------------------------------------------- main
def fmt_st(st, heaps=None):
    return '  '.join('%s %d/%d (lf %d)' % (h[:3], v['used'], v['free'], v['largest_free'])
                     for h, v in st.items() if v and (heaps is None or h in heaps))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('trace')
    ap.add_argument('--every', type=int, default=0)
    ap.add_argument('--fails', action='store_true')
    ap.add_argument('--probe', default='')
    ap.add_argument('--action', action='append', default=[])
    ap.add_argument('--room')
    ap.add_argument('--edit'); ap.add_argument('--track')
    ap.add_argument('--repeat'); ap.add_argument('--periods', type=int, default=400)
    ap.add_argument('--phase'); ap.add_argument('--compare')
    ap.add_argument('--json')
    a = ap.parse_args()
    d = json.load(open(a.trace))
    res = {'trace': a.trace, 'end': d.get('end'), 'validation': d.get('validation')}
    print('trace', a.trace, '| steps', len(d['steps']), '| events', len(d['events']), '| end:', d.get('end'))
    print('capture validation (sim vs live each step):', json.dumps(d.get('validation')))
    R, rows = replay_trace(d)
    # summary
    summ = {}
    for nm in HEAPNAMES:
        vals = [(i, r[nm]) for i, r in enumerate(rows) if r.get(nm)]
        if not vals: continue
        lo = min(vals, key=lambda z: z[1]['largest_free'])
        hi = max(vals, key=lambda z: z[1]['used'])
        summ[nm] = {'start': vals[0][1], 'end': vals[-1][1], 'lowest_largest_free': [lo[0], lo[1]['largest_free']],
                    'max_used': [hi[0], hi[1]['used']]}
        print('%-9s start used %7d lf %7d | end used %7d lf %7d | lowest lf %7d at step %d | max used %7d at %d' % (
            nm, vals[0][1]['used'], vals[0][1]['largest_free'], vals[-1][1]['used'], vals[-1][1]['largest_free'],
            lo[1]['largest_free'], lo[0], hi[1]['used'], hi[0]))
    res['summary'] = summ
    # offline replay vs the capture's own per-step stats (consistency of the trace)
    diff = 0
    for row, st in zip(d['steps'], rows):
        for nm, v in row['st'].items():
            if st.get(nm) and [st[nm]['used'], st[nm]['free'], st[nm]['largest_free'], st[nm]['nodes']] != v: diff += 1
    print('offline replay vs captured per-step stats: %d differing (step, heap) pairs' % diff)
    res['offline_vs_capture_diffs'] = diff
    if R.nulls:
        print('NULL mallocs in the trace:')
        for n in R.nulls:
            print('  step %d %s 0x%x %s -> %s' % (n['step'], n['heap'], n['size'], n['who'], behaviour(n['who'])[1]))
    res['nulls'] = R.nulls
    if a.every:
        for i in range(0, len(rows), a.every):
            print('step %5d mode %2d %s  %s' % (i, d['steps'][i]['mode'], d['steps'][i]['where'], fmt_st(rows[i])))
    acts = None
    if a.fails or a.probe or a.repeat:
        room = a.room or room_of(d, len(d['steps']) - 1)
        acts = builtin_actions(room)
        for spec in a.action:
            nm, ops = captured_action(spec); acts[nm] = ops
    if a.fails:
        # 1. every distinct request of the trace: first step where a single malloc of it would fail
        req = {}
        for x in d['events']:
            if x['k'] in 'mt':
                k = (x['h'], wname(d, x).split('+')[0], align16(x['a1']))
                req[k] = req.get(k, 0) + 1
        first = {}
        for i, r in enumerate(rows):
            for (h, who, sz) in req:
                if (h, who, sz) in first or not r.get(h): continue
                if r[h]['largest_free'] < sz: first[(h, who, sz)] = i
        print('\nknown requests of this trace that would get NULL if made, by the first step (largest free < size):')
        never = [k for k in req if k not in first]
        for (h, who, sz), s in sorted(first.items(), key=lambda z: (z[1], -z[0][2])):
            print('  step %5d  %-9s %6d  %-40s -> %s' % (s, h, sz, who, behaviour(who)[1]))
        print('  (%d other distinct requests fit at every step; largest: %s)' % (
            len(never), ', '.join('%s %d %s' % (h, sz, w) for h, w, sz in sorted(never, key=lambda z: -z[2])[:6])))
        res['request_first_null'] = [[h, w, sz, s] for (h, w, sz), s in first.items()]
        # 2. actions: first failing step (sampled)
        every = max(1, len(rows) // 400)
        firsta = {}
        def on_step(s, Rr):
            if s % every: return
            for nm, ops in acts.items():
                if nm in firsta: continue
                r = run_action(Rr.H, ops)
                if r: firsta[nm] = (s, r)
        replay_trace(d, on_step=on_step)
        print('\nactions: first step (sampled every %d) at which they would fail:' % every)
        for nm in acts:
            print('  %-60s %s' % (nm[:60], 'never' if nm not in firsta else 'step %d: %s' % (firsta[nm][0], probe_text(firsta[nm][1]))))
        res['action_first_fail'] = {nm: firsta.get(nm) for nm in acts}
    if a.probe:
        ps = [len(d['steps']) - 1 if p == 'end' else int(p) for p in a.probe.split(',')]
        out = {}
        def on_step(s, Rr):
            if s in ps: out[s] = {nm: probe_text(run_action(Rr.H, ops)) for nm, ops in acts.items()}
        replay_trace(d, on_step=on_step)
        for s in ps:
            print('\nprobe after step %d (room %s):' % (s, a.room or room_of(d, s)))
            for nm, v in out.get(s, {}).items(): print('  %-60s %s' % (nm[:60], v))
        res['probes'] = out
    if a.edit:
        edits = json.load(open(a.edit))
        tr = json.load(open(a.track)) if a.track else None
        w = whatif(d, edits, tr)
        print('\nwhat-if (%d edits):' % len(edits))
        print('  end, original:', fmt_st(w['end_orig']))
        print('  end, edited  :', fmt_st(w['end_edited']))
        print('  mallocs that landed elsewhere: %d; listed: blocks alive at the end that moved, inserted, tracked: %d' % (
            w['mallocs_placed_elsewhere'], len(w['changed_live_blocks_at_end'])))
        for c in w['changed_live_blocks_at_end'][:30]:
            print('    uid %-6s step %-5s %-9s 0x%-5x %-36s %s -> %s' % (c['uid'], c['step'], c['heap'], c['size'] or 0,
                                                                     c['who'][:36], c['orig'], c['edited']))
        for tag in ('nulls_orig', 'nulls_edited'):
            if w[tag]: print('  %s: first %s' % (tag, w[tag][0]))
        res['whatif'] = w
    if a.repeat:
        parts = [int(x) for x in a.repeat.split(':')]
        S0, P = parts[0], parts[1]
        K = parts[2] if len(parts) > 2 else (len(d['steps']) - S0) // P
        tm = build_template(d, S0, P, K)
        print('\nrepetition: S0 %d period %d steps, %d observed periods; template %d calls; leak per period %s' % (
            S0, P, K, len(tm['timeline']), tm['leak_per_period']))
        for s in tm['ambient']:
            print('  ambient timer: period %s steps, starts %s, calls %s' % (s['period'], s['starts'][:8], s['sizes']))
        probes = [int(x) for x in a.probe.split(',') if x and x != 'end'] if a.probe else []
        if a.phase == 'scan' and tm['ambient'] and tm['ambient'][0]['period']:
            hs = {}
            for ph in range(tm['ambient'][0]['period']):
                r = extrapolate(d, tm, a.periods, amb_phase=ph)
                hs[ph] = (r['halted']['period'], r['halted']['what']) if r['halted'] else None
            print('  halt period over all ambient phases:', sorted(set(v[0] for v in hs.values() if v)),
                  {v: sum(1 for x in hs.values() if x == v) for v in set(hs.values())})
            res['phase_scan'] = {str(k): v for k, v in hs.items()}
        else:
            r = extrapolate(d, tm, a.periods, amb_phase=int(a.phase) if a.phase else None, probes=probes, acts=acts)
            for row in r['rows']:
                if row['period'] % 10 == 0 or row['period'] <= K + 2 or row is r['rows'][-1]:
                    print('  period %4d (step %6d): %s' % (row['period'], row['step'], fmt_st(row['stats'])))
            if r['halted']: print('  FIRST HALTING NULL: period %d step %d: %s %d bytes (%s, %s heap) -> %s' % (
                r['halted']['period'], r['halted']['step'], r['halted']['what'], r['halted']['size'], r['halted']['who'],
                r['halted']['heap'], r['halted']['effect']))
            for pr, v in r['probes'].items():
                print('  probe after period %d:' % pr)
                for nm, t in v.items(): print('    %-60s %s' % (nm[:60], t))
            res['repeat'] = {k: v for k, v in r.items()}
            res['template'] = {k: v for k, v in tm.items() if k != 'ordinal'}
            if a.compare:
                d2 = json.load(open(a.compare))
                R2, rows2 = replay_trace(d2)
                bad = 0; n = 0
                for row in r['rows']:
                    s = row['step'] - 1
                    if s < len(d2['steps']):
                        n += 1
                        live = d2['steps'][s]['st']
                        pred = {h: [v['used'], v['free'], v['largest_free'], v['nodes']] for h, v in row['stats'].items()}
                        dif = {h: (pred.get(h), live.get(h)) for h in pred if pred.get(h) != live.get(h)}
                        if dif:
                            bad += 1
                            if bad <= 5: print('  compare period %d step %d: %s' % (row['period'], s, dif))
                print('  compared %d periods with %s: %d differ' % (n, a.compare, bad))
                res['compare'] = {'periods': n, 'differ': bad}
    if a.json:
        json.dump(res, open(a.json, 'w'), default=str)


if __name__ == '__main__':
    main()
