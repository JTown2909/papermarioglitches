"""v325: fixtures/glpb_lp3cc.json from the lp3cc runs (scratch files given as args): natural runs (vrf.py: the state at the A and each roll),
the forced-dodge runs' draw structure (lp3f.py: every non-step draw on K .. K + 326, one entry per distinct pattern with its count), T1's
bounce -> partner menu draws (xnext.py), the end to end results and up to NTR traces (e2e_lp3.py). usage: fixture.py OUT vrf.jsonl,... lp3f.json,...
xnext.txt e2e.txt,... trace.jsonl,..."""
import sys, json, collections, os
out, vrf, forced, xn, e2e, trs = sys.argv[1:7]
F = dict(note='README v325 (Lava Piranha triple Close Call): emulator JP, charge_live/tools/glpb/lp3cc', natural=[], forced=[], xnext=[], e2e=[], traces=[])
for p in vrf.split(','):
    route = 'bow' if 'vrfb' in p else 'watt'
    for l in open(p): r = json.loads(l); F['natural'].append(dict(route=route, sK=r['sK'], nc=r['nc'], rolls=r['rolls'], hp=r['hp']))
for p in forced.split(','):
    route = 'bow' if 'lp3fb' in p else 'watt'; pat = collections.Counter()
    for r in json.load(open(p)):
        rows = []
        for rel in sorted(r['st'], key=int):
            if int(rel) > 326: continue
            L = [x[1] for x in r['st'][rel] if x[0] != '80146d54']
            if L: rows.append([int(rel)] + L)
        pat[json.dumps(rows)] += 1
    for k, v in pat.items(): F['forced'].append(dict(route=route, runs=v, draws=json.loads(k)))
for l in open(xn):
    l = l.strip()
    if l.startswith('{'): r = json.loads(l); F['xnext'].append(dict(D=r['D'], x=r['x'], dmg=r['lp_dmg']))
for p in e2e.split(','):
    route = 'bow' if 'bow' in os.path.basename(p) else 'watt'
    for l in open(p):
        if l.startswith('{'): r = json.loads(l); r['route'] = route; F['e2e'].append(r)
NTR = int(os.environ.get('NTR', '2'))
for p in trs.split(','):
    for l in open(p):
        r = json.loads(l)
        if len([x for x in F['traces'] if x['route'] == ('bow' if 'bow' in p else 'watt')]) < NTR: r['route'] = 'bow' if 'bow' in p else 'watt'; F['traces'].append(r)
json.dump(F, open(out, 'w'), separators=(',', ':'))
print('natural', len(F['natural']), 'forced patterns', [(x['route'], x['runs']) for x in F['forced']], 'xnext', len(F['xnext']), 'e2e', len(F['e2e']), 'traces', len(F['traces']), 'bytes', os.path.getsize(out))
