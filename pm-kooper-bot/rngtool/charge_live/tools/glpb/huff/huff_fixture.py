"""v328: fixtures/glpb_huff.json from huff_run.py logs (the route's turns from st/huff0.st, seeds written at the state's load): per run the
bounce chain (the seed at the target A and every frame's start seed to the last hit + 10, the coin's next tick, the hits), each Charge's
seed on its frame 0 (the rays' first creation), its first coin frame q and the seed / next coin on its frame 60, and the turns' own
draws besides the coin and the step (menu to menu). usage: python3 huff_fixture.py OUT.json LOG.json ... (bn_*: Normal, br_* / r2: Risky)"""
import sys, json
out = {'chains': [], 'charges': [], 'turns': []}
for fn in sys.argv[2:]:
    d = json.load(open(fn)); L = d['log']; route = 'normal' if '/bn_' in fn or '/n_' in fn else 'risky'
    coin = lambda x: any(c[0] == '0x80146d54' for c in x['c'])
    for i, x in enumerate(L):
        if any(c[0] == '0xe00d6160' for c in x['c']) and not any(c[0] == '0xe00d6160' for c in L[i - 1]['c'] if i > 0) and (i < 3 or not any(any(c[0] == '0xe00d6160' for c in L[i - k]['c']) for k in range(1, 4))):
            q = next(f - i for f in range(i, len(L)) if coin(L[f])); nc = next(f - (i + 60) for f in range(i + 60, len(L)) if coin(L[f]))
            out['charges'].append([fn.split('/')[-1], '%08x' % L[i]['s0'], q, '%08x' % L[i + 60]['s0'], nc])
    a = next(i for i, x in enumerate(L) if x.get('tA') and i > 0 and any(any(c[0] == '0xe00861ec' for c in y['c']) for y in L[i + 40:i + 60]))
    sp = [i for i in range(400) if a + i < len(L) and any(c[0] == '0xe00861ec' for c in L[a + i]['c'])]
    # the game's hits: sparks 39 frames apart from the first (later sparks are the victory's)
    hits = [f for k, f in enumerate(sp) if f == 49 + 39 * k]
    B = 15 if route == 'normal' else 12; dealt = 0
    for k in range(len(hits)):     # (the kill ends the chain: sparks after it are the victory's)
        dealt += max(1, B - k)
        if dealt >= 60: hits = hits[:k + 1]; break
    nc = next(f - a for f in range(a, len(L)) if coin(L[f])); upto = hits[-1] + 10
    out['chains'].append({'log': fn.split('/')[-1], 'route': route, 'B': B, 'nc': nc, 'hits': len(hits), 'seeds': ['%08x' % L[a + f]['s0'] for f in range(upto)]})
    M = [m['f'] for m in d['menus']]
    for k in range(len(M) - 1):
        ex = sum(1 for x in L[M[k]:M[k + 1]] for c in x['c'] if c[0] not in ('s', '0x80146d54'))
        out['turns'].append([fn.split('/')[-1], route, k, ex])
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
print('chains', len(out['chains']), 'charges', len(out['charges']), 'turns', len(out['turns']))
