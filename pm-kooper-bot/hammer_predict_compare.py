"""Compare hammer_predict.py --json output with an emulator run (hammer_predict_verify.py fill .../rows.jsonl).
usage: hammer_predict_compare.py PRED.json ROWS.jsonl [PRESSES_PER_HIT]"""
import json, sys
p = {r['hit']: r for r in json.load(open(sys.argv[1]))['rows']}
ph = json.load(open(sys.argv[1]))['halted']
G = int(sys.argv[3]) if len(sys.argv) > 3 else 1
real = [json.loads(l) for l in open(sys.argv[2])]
K = ('used', 'free', 'largest_free', 'nodes')
exact, n, first_bad = 0, 0, None
for r in real:
    if r.get('halt') or r['hit'] % G: continue
    q = p.get(r['hit'] // G)
    if not q: continue
    n += 1
    if all(r[k] == q[k] for k in K): exact += 1
    elif first_bad is None: first_bad = (r['hit'] // G, [r[k] for k in K], [q[k] for k in K])
halt = [r for r in real if r.get('halt')]
print('rows compared %d, exact (used, free, largest free, nodes all equal) %d' % (n, exact))
if first_bad: print('first difference at hit %d: real %s predicted %s' % first_bad)
print('real halt during hit %s (press %s); predicted halt at hit %s (%s)' % (
    (halt[0]['hit'] + G - 1) // G if halt else None, halt[0]['hit'] if halt else None,
    ph['hit'] if ph else None, ph['what'] if ph else ''))
