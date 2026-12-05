"""Predict the "keep hammering a block you can't break" leak hit by hit, offline, with the exact allocator model
(heapsim.py) and a per-hit general-heap event template captured in the emulator (hammer_predict_capture.py ->
hammer_predict_template.py).

usage: python3 hammer_predict.py TEMPLATE.json [options]
  --heap HEAP.json     start heap (a {"start_nodes": {hex header: [next, len, alloc, id]}, "start_next_id": n} file,
                       e.g. another capture or hammer_predict_heapdump.py output); default: the template's own start
  --hits N             hits to simulate (default 400; stops at the first halting failure)
  --table K            print every K-th hit in the table (default 10; failures and the last hits are always shown)
  --probe N[,N...]     after hit N, test which follow-up actions still get their memory (see ACTIONS)
  --json OUT.json      write the per-hit rows, failures and probes
The template is one steady-state hit (or one press for mashing); hits are replayed back to back, with frees that
refer to earlier hits ("free the block malloc #k of hit n-d made") resolved against the simulated addresses."""
import json, os, sys, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heapsim import Heap, HEAD_GENERAL

# ---- what each general-heap allocation does when it gets NULL (decomp, see notes_hammer_predict.md) ----
# (substring of the caller name, label, behaviour, halts)
FAILURE = [
    ('create_effect_instance', 'effect instance (0x20)', 'ASSERT(newEffectInst) in create_effect_instance: game halts', True),
    ('load_effect', 'effect graphics load', 'ASSERT(graphics) in load_effect: game halts', True),
    ('effect_overlay', 'effect data (per-effect particle array)', 'ASSERT(effect->data) in the effect\'s fx code: game halts', True),
    ('imgfx', 'imgfx buffer (shiver vertex/display list, keyframes)', 'no NULL check: dma_copy/vertex writes go to address 0 '
     '(0x80000000, the TLB-refill/exception vectors): memory corruption, crash on the next exception', True),
    ('start_script', 'script (Evt)', 'ASSERT(newScript) in start_script: game halts', True),
    ('start_child_script', 'child script (Evt)', 'ASSERT: game halts', True),
    ('func_802C39F8', 'thread script (Evt)', 'ASSERT: game halts', True),
    ('create_worker', 'worker', 'ASSERT(worker): game halts', True),
    ('hud_element_create', 'HUD element', 'ASSERT(hudElement): game halts', True),
    ('hud_element_create_transform', 'HUD transform', 'ASSERT(transform): game halts', True),
    ('load_asset_by_name', 'asset load (map shape/hit/bg, portrait, battle stage)', 'no NULL check: DMA to address 0, '
     'decode_yay0 from NULL: game freezes', True),
    ('spr_load_sprite', 'sprite sheet load', 'no NULL check: DMA to address 0: crash', True),
    ('load_map_hit_asset', 'decompressed collision file', 'no NULL check: crash', True),
    ('get_asset_offset', 'asset table buffer', 'no NULL check: crash', True),
    ('backup_map_collision_data', 'collider flag backup (pause open / battle start)', 'no NULL check: writes to address 0: crash', True),
    ('set_message_text_var', 'message variable buffer 0x400', 'no NULL check: message DMA to address 0: crash', True),
    ('get_msg_properties', 'message measure buffer 0x400', 'no NULL check: message DMA to address 0: crash', True),
    ('draw_msg', 'draw_msg buffer 0x400 (menu/HUD text)', 'no NULL check: message DMA to address 0: crash', True),
    ('make_item_entity', 'item entity', 'ASSERT(item): game halts', True),
    ('create_npc', 'NPC', 'ASSERT(npc): game halts', True),
    ('create_entity', 'entity', 'no NULL check (mem_clear(NULL)): crash', True),
    ('create_shadow', 'shadow', 'no NULL check (mem_clear(NULL)): crash', True),
    ('animator', 'animator vertex/gfx buffer', 'ASSERT: game halts', True),
]


# heap_malloc (world -> general heap) hides the real caller (the logged caller is heap_malloc itself), so those are
# named by size, from the capture's call order and the decomp structure sizes
BY_SIZE = {0x2C0: 'imgfx', 0xB8: 'imgfx', 0x210: 'imgfx', 0x168: 'start_script'}
ALIASES = {'remove_effect+0x220': 'load_effect', '0x80059fc8': 'create_effect_instance'}


def classify(who, size=None):
    if who.startswith('heap_malloc') and size in BY_SIZE: who = BY_SIZE[size]
    who = ALIASES.get(who, who)
    for key, label, beh, halts in FAILURE:
        if key in who: return label, beh, halts
    return 'unclassified (%s)' % who, 'unknown (not in the decomp table)', True


# ---- follow-up actions: their general-heap requests in order, as ('m', key, size, who) / ('f', key).
# Sizes are bytes passed to malloc. Strings are room-specific (ROOMS below, from the ROM asset table):
# TABLE = asset table buffer (heap_malloc(firstHeader.offset) in load_asset_by_name / get_asset_offset; it is the
# general heap whenever the context is CONTEXT_WORLD, e.g. while leaving the pause menu or a battle).
def _load(key, name, size, keep=False):
    ops = [('m', key + '_tbl', 'TABLE', 'load_asset_by_name'), ('m', key, size, 'load_asset_by_name'), ('f', key + '_tbl')]
    return ops if keep else ops + [('f', key)]
WORLD_RELOAD = (_load('shape', 'shape', 'SHAPE') +
                _load('hit', 'hit', 'HIT', keep=True) + [('m', 'hitu', 'HIT_DEC', 'load_map_hit_asset'), ('f', 'hit'),
                                                          ('f', 'hitu'), ('f', 'bk1'), ('f', 'bk2')] +
                (_load('bg', 'bg', 'BG')) + [('m', 'tex_tbl', 'TABLE', 'get_asset_offset'), ('f', 'tex_tbl')])
def _tmp(key, size, who):
    return [('m', key, size, who), ('f', key)]
# measured in the emulator (debugger trace from a kmr_03 hit-60 state, Mario + Goombario): the player sprite sheets
# (spr_load_sprite: compressed sheet in the general heap, freed after decoding) and partner portraits at pause open
SPR_OPEN = [2536, 1272, 2464, 1072, 2128, 2504, 8784, 6080, 5544, 6224, 3560, 5464, 5424]
SPR_OPEN2 = [4432, 3648, 3080, 3024, 9528, 3112, 2744]
SPR_CLOSE = [2536, 1272, 2464, 1072, 2128]
PAUSE_OPEN = ([('m', 'bk1', 'COLL', 'backup_map_collision_data'), ('m', 'bk2', 'ZONE', 'backup_map_collision_data')] +
              sum([_tmp('spr%d' % i, z, 'spr_load_sprite') for i, z in enumerate(SPR_OPEN)], []) +
              _tmp('por1', 'PORTRAIT', 'load_asset_by_name') + _tmp('por2', 'PORTRAIT', 'load_asset_by_name') +
              sum([_tmp('spq%d' % i, z, 'spr_load_sprite') for i, z in enumerate(SPR_OPEN2)], []) +
              _tmp('msg', 0x400, 'draw_msg'))
PAUSE_CLOSE = (sum([_tmp('spc%d' % i, z, 'spr_load_sprite') for i, z in enumerate(SPR_CLOSE)], []) + WORLD_RELOAD)
ACTIONS = {
    'text box (Goombario tattle / sign / NPC)': [('m', 's', 0x168, 'start_script')] + _tmp('msg', 0x400, 'get_msg_properties'),
    'partner/item popup menu (C-right/C-left)': [('m', 'h%d' % i, 0x54, 'hud_element_create') for i in range(6)] +
                                                [('m', 'h6', 0xC, 'hud_element_create')] + _tmp('msg', 0x400, 'draw_msg'),
    'pause open (Start)': PAUSE_OPEN,
    'pause open + close (back to the field)': PAUSE_OPEN + [('f', 'bk1'), ('f', 'bk2')] + PAUSE_CLOSE,
    'battle start (stage shape/hit/bg)': [('m', 'bk1', 'COLL', 'backup_map_collision_data'),
                               ('m', 'bk2', 'ZONE', 'backup_map_collision_data')] +
                               _tmp('bs', 'BTL_SHAPE', 'load_asset_by_name') + _tmp('bb', 'BTL_BG', 'load_asset_by_name'),
    'battle end (back to the field)': PAUSE_CLOSE,
    'room change (loading zone)': [],      # load_map_by_IDs recreates the general heap before loading anything
}
# compressed sizes from the JP ROM asset table (0x1E00020); COLL/ZONE = numColliders * 8 (approximate);
# BTL_* = the battle stage of the room's enemies (kmr: kmr_bt03 shape 11076 + kmr_bg; tik_23: stage not identified)
ROOMS = {
    'kmr_03': {'TABLE': 0x7118, 'SHAPE': 15468, 'HIT': 4136, 'HIT_DEC': 5568, 'BG': 42434, 'COLL': 0x200, 'ZONE': 0x80,
               'BTL_SHAPE': 11076, 'BTL_BG': 42434, 'PORTRAIT': 12658},
    'tik_23': {'TABLE': 0x7118, 'SHAPE': 8650, 'HIT': 1594, 'HIT_DEC': 2240, 'BG': None, 'COLL': 0x200, 'ZONE': 0x80,
               'BTL_SHAPE': None, 'BTL_BG': None, 'PORTRAIT': 10860},
}
ROOM = dict(ROOMS['kmr_03'])


def largest(h):
    return max((ln for a, nxt, ln, al, mid in h.walk() if not al), default=0)


def stats(h):
    w = list(h.walk())
    fr = [ln for a, nxt, ln, al, mid in w if not al]
    return {'used': sum(ln + 0x10 for a, nxt, ln, al, mid in w if al), 'free': sum(fr),
            'largest_free': max(fr, default=0), 'nodes': len(w)}


def probe(h, name, steps, tmpl=None):
    t = Heap(h.n, h.head, h.next_id)
    if steps == 'TEMPLATE':
        _, fails, _, halted, _, _, _ = run_timeline(t, tmpl, 1, seed=True)
        return 'works' if not fails else 'FAILS: %s (0x%x) gets NULL -> %s' % (fails[0]['what'], fails[0]['size'],
                                                                              fails[0]['effect'])
    live = {}
    for op in steps:
        if op[0] == 'f':
            if op[1] in live: t.free(live.pop(op[1]))
            continue
        _, key, sz, who = op
        if isinstance(sz, str):
            if ROOM.get(sz) is None:
                continue                                  # not used in this room (no bg, ...)
            sz = ROOM[sz]
        r = t.malloc(sz)
        if not r:
            label, beh, halts = classify(who, sz)
            what = {'_tbl': 'asset table buffer'}.get(key[-4:], key)
            return 'FAILS at %s (%d bytes, %s) -> %s' % (what, sz, label, beh)
        live[key] = r
    return 'works'


def _streams(tmpl, amb_phase):
    """(timeline, period, phase) of each repeating event source: the hit itself, and an ambient effect in the room
    on its own timer (its phase relative to the first simulated press; None = the capture's own)"""
    st = [(tmpl['timeline'], tmpl['period'], 0)]
    if tmpl.get('ambient') and tmpl.get('ambient_period'):
        ph = tmpl['ambient_phase'] if amb_phase is None else amb_phase
        st.append((tmpl['ambient'], tmpl['ambient_period'], ph))
    return st


def run_timeline(h, tmpl, nhits, probes=(), stop_on_halt=True, seed=False, amb_phase=None):
    """replay the template on heap h (in place) for nhits hits.  Events of occurrence j of a stream happen at step
    phase + j * period (+ their offset), measured from the first simulated press.  seed=True: the heap was taken
    mid-run, so blocks of the previous occurrences that would still be alive at step 0 are matched to the newest
    allocated blocks of the same size, and freed on schedule."""
    import heapq
    T = tmpl['period']
    streams = _streams(tmpl, amb_phase)
    table, rows, fails, prob, first = {}, [], [], {}, {}
    pending, nxt = [], [0] * len(streams)
    halted = None
    if seed:
        blocks = sorted(((mid, a + 0x10, ln) for a, nxt_, ln, al, mid in h.walk() if al), reverse=True)
        used = set()
        for si, (tl, per, ph) in enumerate(streams):
            free_at = {x[3]: x[0] for x in tl if x[2] == 'f'}
            for j in (-1, -2, -3):
                t0 = ph + j * per
                for x in tl:
                    if x[2] in ('m', 'mt') and t0 + x[0] < 0 and x[3] in free_at and t0 + free_at[x[3]] >= 0:
                        sz = (x[4] + 15) & ~15
                        for mid, ad, ln in blocks:
                            if ln == sz and ad not in used:
                                used.add(ad); table[(si, j, x[3])] = ad
                                heapq.heappush(pending, (t0 + free_at[x[3]], 0, si, j, [free_at[x[3]], 0, 'f', x[3]]))
                                break
    first_hit = 1
    if not seed and tmpl.get('prologue') is not None:
        # exact replay of the captured hits before the template hit, then the template from there on
        first_hit = tmpl['prologue_hits'] + 1
        si_p = len(streams)
        for x in tmpl['prologue']: heapq.heappush(pending, (x[0], x[1], si_p, 0, x))
        for si, (tl, per, ph) in enumerate(streams):
            while ph + nxt[si] * per < (first_hit - 1) * T: nxt[si] += 1
    if 0 in probes:
        prob[0] = {kk: probe(h, kk, v, tmpl) for kk, v in ACTIONS.items()}
    low = largest(h)
    for n in range(1, nhits + 1):
        tend = n * T
        for si, (tl, per, ph) in enumerate(streams):
            while ph + nxt[si] * per < tend:
                j = nxt[si]
                for x in tl: heapq.heappush(pending, (ph + j * per + x[0], x[1], si, j, x))
                nxt[si] += 1
        while pending and pending[0][0] < tend:
            t, sq, si, j, x = heapq.heappop(pending)
            if x[2] in ('m', 'mt'):
                r = h.malloc(x[4]) if x[2] == 'm' else h.malloc_tail(x[4])
                if not r:
                    label, beh, halts = classify(x[5], x[4])
                    f = {'hit': n, 'step_in_hit': t - (n - 1) * T, 'size': x[4], 'caller': x[5], 'what': label,
                         'effect': beh, 'halts': halts, 'source': 'hit' if si == 0 else 'ambient effect'}
                    fails.append(f); first.setdefault(label, f)
                    if halts and halted is None: halted = f
                    if halts and stop_on_halt: break
                else:
                    table[(si, j, x[3])] = r
                low = min(low, largest(h))
            else:
                ad = table.pop((si, j, x[3]), None)
                if ad: h.free(ad)
        s = stats(h); s['hit'] = n; s['low_largest_free'] = low
        low = s['largest_free']
        rows.append(s)
        if n in probes:
            prob[n] = {kk: probe(h, kk, v, tmpl) for kk, v in ACTIONS.items()}
        if halted and stop_on_halt: break
    span = max(x[0] for x in tmpl['timeline']) // T + 1
    leaks = [(j + 1, ad) for (si, j, o), ad in sorted(table.items())
             if si == 0 and rows and j + 1 <= rows[-1]['hit'] - span]
    return rows, fails, first, halted, prob, leaks, h


def run(tmpl, start_nodes, next_id, nhits, probes=(), seed=False, amb_phase=None):
    h = Heap({int(k, 16): v for k, v in start_nodes.items()}, HEAD_GENERAL, next_id)
    return run_timeline(h, tmpl, nhits, probes, seed=seed, amb_phase=amb_phase)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('template'); ap.add_argument('--heap'); ap.add_argument('--hits', type=int, default=400)
    ap.add_argument('--table', type=int, default=10); ap.add_argument('--probe', default='')
    ap.add_argument('--room', default='kmr_03', help='kmr_03 | tik_23, optionally followed by ,KEY=size overrides')
    ap.add_argument('--json')
    ap.add_argument('--phase', default='', help='ambient effect phase in steps (default: the capture\'s; "scan" = all)')
    ap.add_argument('--hit0', type=int, default=0, help='number of hits already done in the --heap state (for labels)')
    a = ap.parse_args()
    tmpl = json.load(open(a.template))
    parts = a.room.split(',')
    ROOM.clear(); ROOM.update(ROOMS[parts[0]])
    for kv in parts[1:]:
        k, v = kv.split('='); ROOM[k] = int(v, 0)
    src = json.load(open(a.heap)) if a.heap else tmpl
    probes = [int(x) for x in a.probe.split(',') if x]
    if a.phase == 'scan' and tmpl.get('ambient_period'):
        res = {}
        for ph in range(tmpl['ambient_period']):
            r = run(tmpl, src['start_nodes'], src['start_next_id'], a.hits, (), seed=bool(a.heap), amb_phase=ph)
            res[ph] = (r[3]['hit'] + a.hit0, r[3]['what']) if r[3] else None
        hs = sorted({v[0] for v in res.values() if v})
        print('halt hit over all %d ambient phases: %s' % (len(res), {h_: sum(1 for v in res.values() if v and v[0] == h_)
                                                                      for h_ in hs}))
        for h_ in hs:
            print('  hit %d: %s' % (h_, sorted({v[1] for v in res.values() if v and v[0] == h_})))
        return
    ph = int(a.phase) if a.phase else None
    rows, fails, first, halted, prob, leaks, h = run(tmpl, src['start_nodes'], src['start_next_id'], a.hits, probes,
                                                     seed=bool(a.heap), amb_phase=ph)
    if a.hit0: rows = [dict(r, hit=r['hit'] + a.hit0) for r in rows]
    s0 = stats(Heap({int(k, 16): v for k, v in src['start_nodes'].items()}, HEAD_GENERAL, 0))
    print('template: %s (pattern %s, template hit %d, period %d steps, %d bytes never freed per hit)' % (
        a.template, tmpl['pattern'], tmpl['template_hit'], tmpl['period'], tmpl['leak_per_hit']))
    print('start heap used %d free %d largest free %d' % (s0['used'], s0['free'], s0['largest_free']))
    if rows:
        leak_per = (rows[min(20, len(rows)) - 1]['used'] - s0['used']) / min(20, len(rows))
        print('leak per hit (first 20 hits): %.0f bytes' % leak_per)
    print('%5s %8s %8s %8s %10s %6s' % ('hit', 'used', 'free', 'largest', 'low-in-hit', 'nodes'))
    failhits = {f['hit'] for f in fails}
    for r in rows:
        if r['hit'] % a.table == 0 or r['hit'] in failhits or r['hit'] > rows[-1]['hit'] - 3 or r['hit'] <= 2:
            print('%5d %8d %8d %8d %10d %6d' % (r['hit'], r['used'], r['free'], r['largest_free'],
                                               r['low_largest_free'], r['nodes']))
    if leaks:
        by = {}
        for hn, ad in leaks: by.setdefault(hn, []).append(ad)
        ks = sorted(by)
        print('leaked blocks: %d from %d hits; address range 0x%X-0x%X' % (len(leaks), len(ks), min(a_ for _, a_ in leaks),
                                                                             max(a_ for _, a_ in leaks)))
        for k in ks[:3] + ks[-3:]:
            print('  hit %3d: %s' % (k, ' '.join('%X' % x for x in sorted(by[k]))))
    print('first failure of each kind:')
    for lab, f in first.items():
        print('  hit %d: %s, malloc 0x%x from %s -> %s' % (f['hit'] + a.hit0, lab, f['size'], f['caller'], f['effect']))
    if not rows: pass
    elif halted: print('PREDICTED HALT at hit %d (%s)' % (halted['hit'] + a.hit0, halted['what']))
    else: print('no halt within %d hits' % a.hits)
    for n, p in prob.items():
        print('after hit %d:' % (n + a.hit0))
        for k, v in p.items(): print('   %-45s %s' % (k, v))
    if a.json:
        json.dump({'rows': rows, 'fails': fails, 'halted': halted, 'probes': prob,
                   'leaks': [[hn, ad] for hn, ad in leaks]}, open(a.json, 'w'))


if __name__ == '__main__':
    main()
