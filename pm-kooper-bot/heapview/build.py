"""Build heap_viewer.html (the Heap Viewer page) from template.html + sim.js + the two omo_11 captures.
usage: python3 build.py [OUT]   (default: heap_viewer.html next to this file; the built page is not committed)"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '..', 'data', 'omo11')
caps = []
for f in ['goombario', 'neutraljump']:
    d = json.load(open(os.path.join(D, 'heaplog_%s.json' % f)))
    for e in d['events']:
        for k in ('sp', 'ra', 'sim_ret'): e.pop(k, None)
    caps.append(['heaplog_%s.json' % f, d])
data = json.dumps(caps, separators=(',', ':')).replace('</', '<\\/')
t = open(os.path.join(H, 'template.html')).read().replace('/*SIM*/', open(os.path.join(H, 'sim.js')).read()).replace('/*DATA*/', data)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, 'heap_viewer.html')
open(out, 'w').write(t); print(out, len(t))
