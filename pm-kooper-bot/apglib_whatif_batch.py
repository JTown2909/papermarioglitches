"""Batch "one effect away" planner over saved search captures (apglib_search.py SAVECAP=DIR): for every capture,
every jump time J in its waiting window and every insertion step s (0..J+91), add one modelled effect (landing dust
0xCC by default; also 0xD0 wall swing) and check for a 3-part instance at menu+0x100.  Prints the hits:
capture, J (relative to T), s, effect.  usage: apglib_whatif_batch.py INIT.json CAP.json... [env DSZ=0xCC,0xD0 JSTEP=2]"""
import json, os, sys
from apglib_model import Replayer, predict_from, describe, is_bombette
from apglib_whatif import with_extra
init = json.load(open(sys.argv[1])); sp = init.get('sparkle')
DSZ = [int(x, 0) for x in os.environ.get('DSZ', '0xCC,0xD0').split(',')]
JSTEP = int(os.environ.get('JSTEP', '2'))
nhit = 0
for path in sys.argv[2:]:
    d = json.load(open(path)); nodes = {int(k, 16): v for k, v in d['start_nodes'].items()}
    T, WM = d['T'], d['WMAX']
    RP0 = Replayer(nodes, d['events'], init)
    snaps = {J: RP0.advance(J).snapshot() for J in range(T, T + WM, JSTEP)}
    for dsz in DSZ:
        for s in range(0, T + WM + 91, 1):
            # past insertion (before J) needs a full replay per s; reuse it for all J > s
            RP = Replayer(nodes, with_extra(d['events'], s, dsz), init) if s < T + WM else None
            for J in range(T, T + WM, JSTEP):
                if s < J:
                    if s >= T + WM: continue
                    r = predict_from(RP.advance(J).snapshot(), J, J, sparkle_phase=sp)
                else:
                    if s > J + 91: continue
                    r = predict_from(snaps[J], J, J, sparkle_phase=sp, extra=[(s, 'fx', dsz)])
                if is_bombette(r):
                    nhit += 1
                    print('HIT', os.path.basename(path), 'seq', d['seq'], 'W', J - T, 'extra %x at step %d (T=%d)' % (dsz, s, T),
                          describe(r), flush=True)
print('done', len(sys.argv) - 2, 'captures,', nhit, 'hits', flush=True)
