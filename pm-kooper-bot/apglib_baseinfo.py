"""What is still alive in a base state: idle 120 steps with heap capture and classify the pre-existing blocks that
get freed (effects: data+instance pair; graphics) plus the Super Block sparkle phase.  The predictor needs this
because those blocks were allocated before the capture started.
usage: apglib_baseinfo.py BASE.st OUT.json"""
import json, sys
from apglib import *
LEN2DATA = {0x80: 0x78, 0xD0: 0xCC, 0xE0: 0xDC, 0x170: 0x16C, 0x40: 0x38}
LIFE = {0x78: 14, 0xCC: 14, 0xD0: 12, 0xDC: 21, 0x16C: 12}
R = Rec(); R.load(sys.argv[1])
pre = {b: ln for b, ln, al, mid in R.start_nodes.blocks() if al}
for i in range(120): R.step()
fx, gfx, sparkle, last_data = [], [], None, None
for e in R.events:
    if e['pc'] == MALLOC and e['a1'] == 0xDC and sparkle is None: sparkle = e['step'] % 50
    if e['pc'] == MALLOC and e.get('sim_ret') in pre: del pre[e['sim_ret']]   # reused: no longer pre-existing
    if e['pc'] != FREE or e['a1'] not in pre: continue
    if e['caller'] == 0x8005A164: last_data = e['a1']; ld_len = pre.pop(e['a1'])
    elif e['caller'] == 0x8005A16C and last_data:
        d = LEN2DATA.get(ld_len, ld_len)
        fx.append([e['a1'], last_data, d, e['step'] - LIFE.get(d, 14)]); last_data = None
        del pre[e['a1']]
    elif e['caller'] == 0x80059B64:
        typ = min(fx, key=lambda f: abs(f[3] + LIFE.get(f[2], 14) + 4 - e['step']))[2] if fx else None
        if typ is None: typ = {0x1290: 0xDC, 0x1230: 0x38}.get(pre[e['a1']])
        gfx.append([e['a1'], typ, e['step']]); del pre[e['a1']]
info = {'base': sys.argv[1], 'sparkle': sparkle, 'fx': fx, 'gfx': gfx,
        'nodes': {hex(k): v for k, v in R.start_nodes.n.items()}}
print(json.dumps({k: v for k, v in info.items() if k != 'nodes'}))
json.dump(info, open(sys.argv[2], 'w'))
