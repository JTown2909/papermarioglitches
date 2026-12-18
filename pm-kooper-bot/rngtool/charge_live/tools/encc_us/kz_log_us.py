"""US kzn_02 Kolorado cutscene, B held while any text box is up; logs seeds, draws (M64P_DBG=1), printer, map.
usage: [M64P_DBG=1] python3 kz_log_us.py STATE OUT.json NFRAMES [SEEDHEX] [PREIDLE]"""
import sys, os, json
from us import *
ST, OUT, NF = sys.argv[1], sys.argv[2], int(sys.argv[3])
SD = int(sys.argv[4], 16) if len(sys.argv) > 4 and sys.argv[4] != '-' else None
PRE = int(sys.argv[5]) if len(sys.argv) > 5 else 0
f = FF('kz'); e = f.e; f.load(ST)
for i in range(PRE): e.step(0, 0, 0, 2)
if SD is not None: e.w32(SEED, SD); e.w32(SEED2, SD)
if os.environ.get('M64P_DBG') == '1': e.dbg_events()
for k in range(NF):
    w = wsn(e); b = B if w != 0 else 0
    r = f.step(b, 0, 0); p = player(e)
    r.update(ws=wsn(e), mid=['%x' % m for m in mids(e)], where=list(where(e)), px=round(p['x']), pz=round(p['z']))
json.dump(dict(state=ST, seed=SD, rows=f.rows), open(OUT, 'w'))
