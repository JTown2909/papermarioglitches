"""Replay raw inputs from a state with heap capture and report the APG menu.
usage: apglib_replay.py STATE INPUTS.json[:K0] OUT.json [PRE]
  INPUTS.json: {'steps': [[b,x,y,n],...]} (goombario_inputs.json format) or {'inputs': [...]}; K0 = first step used
  PRE: comma list run first: 'hammer2' = the two route3 swings (B 2 steps + 22 idle, twice), 'waitN' = N idle steps"""
import json, sys
from apglib import *
st, spec, out = sys.argv[1], sys.argv[2], sys.argv[3]
path, k0 = (spec.split(':') + ['0'])[:2]
d = json.load(open(path)); steps = (d.get('steps') or d.get('inputs'))[int(k0):]
R = Rec(); R.load(st)
for a in (sys.argv[4].split(',') if len(sys.argv) > 4 else []):
    if a == 'hammer2':
        for k in range(2):
            for i in range(2): R.step(B, 0, 0, 2)
            for i in range(22): R.step()
    elif a.startswith('wait'):
        for i in range(int(a[4:])): R.step()
print('after PRE', R.nstep, 'steps', R.player(), flush=True)
res = None
for i, s in enumerate(steps):
    R.step(*s)
    p = popup(R.e)
    if p and res is None:
        e = R.e
        res = dict(menu=p, id=e.u32(p + 0x108), en=e.u32(p + 0x18C), icon0=e.u32(p), desc0=e.u32(p + 0x294),
                   inst=[e.u32(p + 0x100 + 4 * j) for j in range(3)], step=R.nstep)
        print('RESULT', fmt(res), flush=True)
        break
json.dump({'state': st, 'start_nodes': {hex(k): v for k, v in R.start_nodes.n.items()}, 'inputs': R.inputs,
           'events': label_events(R.events), 'result': res}, open(out, 'w'))
