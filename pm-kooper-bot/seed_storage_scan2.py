"""text storage search at the mac_02 direction sign: from Mario standing at the sign (sidewalk, facing it),
press button X on frame 0 and button Y on frame d (d = -6..6), then watch for two message boxes open at once."""
import itertools, json
from seedlib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/seed')
BASE = '/dev/shm/seedstates/sidewalk_sign.st'
BTNS = {'A': A, 'Cd': D_CBUTTON, 'St': START, 'Z': Z, 'B': B, 'Cu': U_CBUTTON, 'R': R_TRIG, 'Cl': L_CBUTTON}
hits = []
for (n1, b1), (n2, b2) in itertools.product(BTNS.items(), BTNS.items()):
    if n1 == n2: continue
    for d in range(0, 7):
        e.load(BASE)
        seq = {0: b1}; seq[d] = seq.get(d, 0) | b2
        mxp = 0; mxc = 0
        for f in range(60):
            e.step(seq.get(f, 0), 0, 0, 2)
            mxp = max(mxp, len(printers(e))); mxc = max(mxc, e.s8(PS_INPUT_DISABLED_COUNT))
        s = status(e)
        tag = (n1, n2, d, mxp, mxc, s['cnt'], s['dis'], s['pr'])
        if mxp >= 2 or mxc >= 2:
            hits.append(tag); print(tag, flush=True)
json.dump(hits, open('/dev/shm/seedstates/storage_hits2.json', 'w'))
print('done', len(hits))
