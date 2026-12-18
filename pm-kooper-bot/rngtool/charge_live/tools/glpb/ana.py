"""print the draws of a run.py log around each target-screen A: frame offsets from the A, sources, HP drops"""
import sys, json, collections
L = json.load(open(sys.argv[1]))['log']; W = int(sys.argv[2]) if len(sys.argv) > 2 else 300
ign = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else set()
for i, r in enumerate(L):
    if not r.get('tA'): continue
    print('== A at f', r['f'], 'bs', r['bs'])
    for j in range(i - 3, min(len(L), i + W)):
        x = L[j]; c = [(ra[-4:] if ra != 's' else 's') + '/%d=%d' % (m, v) for ra, m, v in x['c'] if ra != 's' and ra[-4:] not in ign]
        d = [a - b for a, b in zip(L[j - 1]['hp'], x['hp'])] if j > 0 else []
        if c or any(d): print(' %4d bs%2d %s %s' % (x['f'] - r['f'], x['bs'], ' '.join(c), d if any(d) else ''))
