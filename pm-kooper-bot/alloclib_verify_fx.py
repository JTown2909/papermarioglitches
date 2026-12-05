"""alloclib effects table check against captures: for every effect creation in the captures (load_effect breakpoint
-> id and the fx call's first argument), the graphics malloc (if any), instance and data sizes, the removal step and
the graphics free step; compared with data/alloclib/effects.json (graphics size from the ROM table, data size =
parts * struct size) and the lifetime rules (alloclib_engine.updates_for), and the graphics-free rule
(last removal + 4).  usage: alloclib_verify_fx.py CAPDIR [OUT.json]"""
import json, os, sys
from collections import defaultdict
from heapsim import MALLOC, FREE
import alloclib_effects as AE

LOAD_EFFECT = 0x8005A214


def creations(cap):
    ev = cap['events']
    out, live, gfx = [], {}, {}
    for i, e in enumerate(ev):
        if e['pc'] == LOAD_EFFECT:
            r = {'step': e['step'], 'id': e['a0'], 'arg0': e['caller'], 'gfx': None}
            j = i + 1
            while j < len(ev) and ev[j]['pc'] != LOAD_EFFECT:
                f = ev[j]
                if f['pc'] == MALLOC and f.get('caller') == 0x8005A320 and r['gfx'] is None:
                    r['gfx'] = f['a1']; gfx[f.get('ret')] = r
                elif f['pc'] == MALLOC and f['a1'] == 0x14 and f.get('caller') == 0x80059FC8:
                    r['inst'] = f.get('ret')
                    if j + 1 < len(ev) and ev[j + 1]['pc'] == MALLOC: r['data'] = ev[j + 1]['a1']
                    break
                j += 1
            out.append(r)
            if r.get('inst'): live[r['inst']] = r
        elif e['pc'] == FREE and e.get('caller') == 0x8005A16C and e['a1'] in live:
            live.pop(e['a1'])['removed'] = e['step']
        elif e['pc'] == FREE and e.get('caller') == 0x80059B64 and e['a1'] in gfx:
            gfx.pop(e['a1'])['gfx_freed'] = e['step']
    return out


if __name__ == '__main__':
    d = sys.argv[1]
    stats = defaultdict(lambda: {'n': 0, 'data': defaultdict(int), 'life': defaultdict(int), 'gfx': set(), 'arg0': set(),
                                 'gfx_free_delay': defaultdict(int)})
    for f in sorted(os.listdir(d)):
        if not f.endswith('.json'): continue
        cap = json.load(open(os.path.join(d, f)))
        cr = creations(cap)
        byid = defaultdict(list)
        for r in cr: byid[r['id']].append(r)
        for r in cr:
            s = stats[r['id']]
            s['n'] += 1; s['arg0'].add(r['arg0'])
            if 'data' in r: s['data'][r['data']] += 1
            if 'removed' in r: s['life'][r['removed'] - r['step']] += 1
            if r['gfx']: s['gfx'].add(r['gfx'])
            if 'gfx_freed' in r:
                last = max((x.get('removed', -1) for x in byid[r['id']] if x.get('removed', 10 ** 9) <= r['gfx_freed']), default=None)
                if last is not None: s['gfx_free_delay'][r['gfx_freed'] - last] += 1
    E = AE.load()
    out = {}
    for i in sorted(stats):
        s = stats[i]; e = E[i]
        ss = AE.struct_size(i)
        parts = {hex(k): (k / ss if ss else None) for k in s['data']}
        ok_gfx = all(g == e['gfx_size'] for g in s['gfx'])
        print('%3d %-16s n %4d arg0 %s gfx %s (table 0x%X %s) data %s parts %s life %s gfxfree-after-last-removal %s' % (
            i, e['name'], s['n'], sorted(hex(a) for a in s['arg0'])[:4], [hex(g) for g in s['gfx']], e['gfx_size'],
            'OK' if ok_gfx else 'MISMATCH', dict((hex(k), v) for k, v in s['data'].items()), parts, dict(s['life']),
            dict(s['gfx_free_delay'])))
        out[e['name']] = {'n': s['n'], 'gfx_ok': ok_gfx, 'data': {hex(k): v for k, v in s['data'].items()},
                          'parts': parts, 'life_steps': dict(s['life']), 'gfx_free_delay': dict(s['gfx_free_delay'])}
    if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'), indent=1)
