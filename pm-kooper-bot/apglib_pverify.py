"""Batch emulator check of pure-model (apglib_plan.py) predictions, inputs only.
Each job line (JSON): {"base": "ub"|"ah22", "inputs": [[b, x, y, n], ...] (to the arrival under the block), "W": w,
"pred": {"menu": int, "bombette": bool, ...}, ...}.  Replays the inputs from the base state, stands W steps, jumps
(A 6 steps), mashes A every 8 steps until the popup and logs the real menu (address, id word, +0x100..).
usage: apglib_pverify.py JOBS.jsonl OUT.jsonl [START]     env DUMP=dir (save each job's heap events), ONLY=k,k,...
If the game freezes on a menu (junk icon pointer) the job is logged and the process exits with code 3; rerun with
START = next index."""
import json, os, sys, threading
from apglib import *

BASES = {'ub': '/dev/shm/pmbot/apglib/ub.st', 'ah22': '/dev/shm/pmbot/apglib/ah22.st'}
jobs = [json.loads(l) for l in open(sys.argv[1])]
fo = open(sys.argv[2], 'a')
start = int(sys.argv[3]) if len(sys.argv) > 3 else 0
DUMP = os.environ.get('DUMP')       # directory: also capture the heap events of each job (slower)
ONLY = [int(v) for v in os.environ['ONLY'].split(',')] if os.environ.get('ONLY') else None
R = Rec(dbg=bool(DUMP))


def run(job):
    R.load(BASES[job['base']])
    for s in job['inputs']: R.step(*s)
    for i in range(job['W']): R.step()
    for i in range(6): R.step(A, 0, 0, 2)
    for f in range(400):
        p = popup(R.e)
        if p: return p
        R.step(A if f % 8 == 0 else 0, 0, 0, 2)
    return None


for k in range(start, len(jobs)):
    job = jobs[k]
    if ONLY is not None and k not in ONLY: continue
    box = {}
    th = threading.Thread(target=lambda: box.setdefault('p', run(job)), daemon=True); th.start(); th.join(90)
    out = {kk: v for kk, v in job.items() if kk != 'inputs'}
    out['k'] = k
    if th.is_alive():
        out['real'] = 'FROZE'; fo.write(json.dumps(out) + '\n'); fo.flush()
        print(k, 'FROZE; restart with START=%d' % (k + 1), flush=True); os._exit(3)
    p = box.get('p'); e = R.e
    if p:
        out['real'] = {'menu': p, 'id': e.u32(p + 0x108), 'inst100': [e.u32(p + 0x100 + 4 * i) for i in range(3)],
                       'words_e0': [e.u32(p + 0xE0 + 4 * i) for i in range(16)]}     # menu+0xE0 .. +0x11C
        ok = p == job['pred']['menu'] and (e.u32(p + 0x108) == 3) == job['pred'].get('bombette', False)
    else:
        out['real'] = None; ok = False
    out['ok'] = ok
    if DUMP:
        os.makedirs(DUMP, exist_ok=True)
        json.dump({'start_nodes': {hex(a): v for a, v in R.start_nodes.n.items()}, 'base': BASES[job['base']],
                   'T': len(job['inputs']), 'W': job['W'], 'inputs': job['inputs'], 'real': out['real'],
                   'events': [{kk: ev[kk] for kk in ('pc', 'a0', 'a1', 'a2', 'caller', 'step', 'sim_ret') if kk in ev}
                              for ev in R.events]}, open(os.path.join(DUMP, 'job%d.json' % k), 'w'))
    fo.write(json.dumps(out) + '\n'); fo.flush()
    print(k, job.get('tag', ''), 'W', job['W'], 'pred %08X' % job['pred']['menu'],
          ('real %08X id %d' % (p, out['real']['id'])) if p else 'no menu', 'OK' if ok else 'MISMATCH', flush=True)
print('done', flush=True)
