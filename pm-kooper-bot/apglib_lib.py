"""Measure the action library: run each primitive action from a base state with heap capture and summarise the
general-heap events it causes (effect type / part count, sizes, relative step, lifetime in steps, gfx loads).
usage: apglib_lib.py BASE.st OUT.json [SETTLE]
  BASE.st: e.g. /dev/shm/pmbot/apglib/ub.st (Mario standing under the Super Block on block 22)
Each action runs after SETTLE idle steps (default 40) and is followed by 60 idle steps.
env PREGOTO=x,z: walk there first (before the settle wait), e.g. -165,-112 (off the block's shadow, so jumps land)
or -165,-138 (back wall, for wall swings).  env ONLY=substring: run only actions whose repr contains it."""
import json, os, sys
from apglib import *

ACTIONS = [
    ('wait', 60),
    ('walk', 270, 4), ('walk', 270, 10), ('walk', 270, 20), ('walk', 90, 20), ('walk', 270, 20, 30), ('walk', 270, 20, 50),
    ('jog', 270, 10), ('jog', 270, 20), ('jog', 0, 20), ('jog', 270, 20, 40),
    ('hop', 1), ('hop', 2), ('hop', 3), ('njump', 30), ('mjump', 270, 30), ('mjump', 90, 30),
    ('hammer', 'none'), ('hammer', 'back'), ('hammer', 'front'), ('hammer', 'left'), ('hammer', 'right'),
    ('spin', 20),
]

def summarise(events, t0):
    """effects created by the action: [(rel step created, tag, data size, lifetime steps, inst?, gfx load)]"""
    ev = [e for e in events if e['a0'] == HEAD_GENERAL and not (e['a1'] == 0x400 and e['caller'] in (0x8012B7B4, 0x8012B24C))]
    ev = [e for e in ev if not (e['pc'] == FREE and e['caller'] in (0x8012B984, 0x8012B568))]
    live, out, gfx = {}, [], {}
    for i, e in enumerate(ev):
        if e['pc'] == MALLOC and e['caller'] == 0x8005A320:
            gfx[e['sim_ret']] = dict(t=e['step'] - t0, size=e['a1'])
        elif e['pc'] == MALLOC and e['a1'] == 0x14 and e['caller'] == 0x80059FC8:
            nx = next((x for x in ev[i + 1:i + 4] if x['pc'] == MALLOC), None)
            rec = dict(t=e['step'] - t0, tag=e.get('tag', '?'), data=nx['a1'] if nx else None, life=None,
                       inst=e['sim_ret'], gfx=None)
            live[e['sim_ret']] = rec; out.append(rec)
        elif e['pc'] == MALLOC:
            if e['caller'] >> 24 == 0xE0: continue   # effect data (paired above)
            rec = dict(t=e['step'] - t0, tag='m%x' % e['caller'], data=e['a1'], life=None, inst=e['sim_ret'], gfx=None)
            live[e['sim_ret']] = rec; out.append(rec)
        elif e['pc'] == FREE:
            a = e['a1']
            if a in live and live[a]['life'] is None: live[a]['life'] = e['step'] - t0 - live[a]['t']
            if a in gfx: gfx[a]['life'] = e['step'] - t0 - gfx[a]['t']
    for r in out: r['inst'] = '%08X' % r['inst'] if r['inst'] else None
    return out, [dict(v, addr='%08X' % k) for k, v in gfx.items()]

base, outp = sys.argv[1], sys.argv[2]
settle = int(sys.argv[3]) if len(sys.argv) > 3 else 40
R = Rec()
lib = {}
for a in ACTIONS:
    if os.environ.get('ONLY') and not any(o in repr(a) for o in os.environ['ONLY'].split('|')): continue
    R.load(base)
    if os.environ.get('PREGOTO'):
        do(R, ('goto',) + tuple(float(v) for v in os.environ['PREGOTO'].split(',')))
    for i in range(settle): R.step()
    t0 = R.nstep
    p0 = R.player()
    do(R, a)
    t1 = R.nstep
    for i in range(60): R.step()
    label_events(R.events)
    fx, gfx = summarise(R.events, t0)
    p1 = R.player()
    lib[repr(a)] = dict(action=list(a), steps=t1 - t0, fx=fx, gfx=gfx, inputs=R.inputs[t0:t1],
                        start=(round(p0['x'], 1), round(p0['z'], 1)), end=(round(p1['x'], 1), round(p1['y'], 1), round(p1['z'], 1)))
    print(repr(a), 'steps', t1 - t0, 'end', lib[repr(a)]['end'], flush=True)
    for r in fx: print('    t=%3d %-6s data %5s life %s inst %s' % (r['t'], r['tag'], hex(r['data']) if r['data'] else '-', r['life'], r['inst']))
    for g in gfx: print('    gfx t=%3d size %x life %s at %s' % (g['t'], g['size'], g.get('life'), g['addr']))
json.dump(lib, open(outp, 'w'), indent=1)
