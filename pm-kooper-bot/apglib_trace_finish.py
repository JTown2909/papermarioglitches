"""Trace the Super Block finish (for the Goompa model through the jump): for each job (apglib_pverify.py job format:
base, arrival inputs, W) replay the inputs, stand W steps, jump (A 6 steps), mash A every 8 steps until the popup,
logging Mario/Goompa/follow globals after every step (apglib_trace.snap) and the general-heap events.
usage: apglib_trace_finish.py JOBS.jsonl OUTDIR [k,k,...]   (writes OUTDIR/job<k>.trace.json)"""
import json, os, sys, threading
from apglib import Rec, popup, A
from apglib_trace import snap, ring, partner

BASES = {'ub': '/dev/shm/pmbot/apglib/ub.st', 'ah22': '/dev/shm/pmbot/apglib/ah22.st'}
jobs = [json.loads(l) for l in open(sys.argv[1])]
outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
sel = [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(len(jobs))
R = Rec()


def run(job):
    R.load(BASES[job['base']])
    e = R.e; g = partner(e)
    out = {'ring0': ring(e), 'steps': [snap(e, g)], 'T': len(job['inputs']), 'W': job['W']}
    seq = list(job['inputs']) + [(0, 0, 0, 2)] * job['W'] + [(A, 0, 0, 2)] * 6
    for s in seq:
        R.step(*s); out['steps'].append(snap(e, g))
    for f in range(130):
        if popup(e): break
        R.step(A if f % 8 == 0 else 0, 0, 0, 2); out['steps'].append(snap(e, g))
    out['menu'] = popup(e)
    out['inputs'] = R.inputs
    out['events'] = [{k: ev[k] for k in ('pc', 'a0', 'a1', 'a2', 'caller', 'step', 'sim_ret') if k in ev} for ev in R.events]
    out['start_nodes'] = {hex(a): v for a, v in R.start_nodes.n.items()}
    out['base'] = job['base']
    return out


for k in sel:
    op = os.path.join(outdir, 'job%d.trace.json' % k)
    if os.path.exists(op): continue
    res = {}
    th = threading.Thread(target=lambda: res.setdefault('r', run(jobs[k])), daemon=True); th.start(); th.join(120)
    if th.is_alive(): print('FROZE', k, flush=True); os._exit(3)
    json.dump(res['r'], open(op, 'w'))
    print('ok', k, len(res['r']['steps']), 'menu', res['r']['menu'], flush=True)
