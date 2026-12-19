"""DIAGNOSTIC: the draws other than the coin and the step over 600 idle frames of a menu state (lp3_k / lp3b_k / lpi0: none). usage: menu.py STATE..."""
import sys, os, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *
e = new_emu('mn')
for st in sys.argv[1:]:
    e.dbg_log(0); e.load(H + 'st/%s.st' % st); e.step(0, 0, 0, 2); e.dbg_log(1); e.dbg_events(); C = collections.Counter(); fr = collections.Counter()
    for f in range(600):
        e.step(0, 0, 0, 2)
        for c in e.dbg_events():
            if c['ra'] in (0x80146d54, STEP_RA): continue
            C['%x/%d' % (c['ra'], sval(c['a0']))] += 1; fr[f] += 1
    print(st, 'bs', bstate(e), dict(C), 'frames with extra', len(fr), sorted(fr)[:20])
