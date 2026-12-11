"""summarize seed_bubulb_brute.py output: count runs where Mario got control / a map change started while the
seed flag was still false, and where the run ended with the seed in key items but the flag false."""
import json, sys, collections
R = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
bad = [r for r in R if r['bad']]
print('runs', len(R), 'bad (input/move/map change with flag false)', len(bad))
c = collections.Counter((r['end']['flag'], r['end']['seeds']) for r in R)
print('end (flag, seeds):', dict(c))
fl = collections.Counter(min([e[1] for e in r['events'] if e[0] == 'flag_at'] or [-1]) for r in R)
print('distinct frames where the flag got set:', len(fl), 'earliest', min(k for k in fl if k >= 0))
for r in bad[:10]: print(r)
