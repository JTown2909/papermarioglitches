"""Summarise apglib_search.py output files: runs, model verification accuracy, predicted menu addresses, stale
3-part instance offsets from the menu (how close a run came to +0x100), hits.
usage: apglib_stats.py OUT.jsonl..."""
import json, sys
from collections import Counter
runs = bad = ver = mok = 0
menus, offs, hits = Counter(), Counter(), []
for path in sys.argv[1:]:
    for l in open(path):
        r = json.loads(l); runs += 1
        if r.get('bad') or r.get('early_hit'): bad += 1; continue
        for k, v in r.get('pred', {}).items(): menus[k.split(':')[0]] += v[2]
        for k, v in r.get('fx3_offs', {}).items(): offs[k] += v[2]
        if r.get('verify'):
            ver += 1; mok += r['verify']['menu_ok']
        if r.get('hits'): hits.append((path, r['n'], r['hits'], r['seq']))
print('runs', runs, 'unusable', bad, 'verified', ver, 'menu predicted right', mok)
print('predicted menus (run x W):', ', '.join('%s:%d' % kv for kv in menus.most_common(12)))
print('stale 3-part instance offsets (run x W):', ', '.join('%s:%d' % kv for kv in sorted(offs.items(), key=lambda kv: int(kv[0], 16))))
print('hits', len(hits))
for h in hits[:20]: print('  ', h)
