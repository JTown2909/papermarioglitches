"""alloclib evaluation: calibrate ambient spawners from the calib_* captures, then compare every scenario capture
with the offline prediction.  usage: alloclib_eval.py CAPDIR [PATTERN] [OUT.json]"""
import fnmatch, json, os, sys
import alloclib_ambient as AA
import alloclib_predict as P

capdir = sys.argv[1]
pat = sys.argv[2] if len(sys.argv) > 2 else '*'
outp = sys.argv[3] if len(sys.argv) > 3 else None
files = sorted(f for f in os.listdir(capdir) if f.endswith('.json'))
for f in files:
    if f.startswith('calib_'):
        cap = json.load(open(os.path.join(capdir, f)))
        sp = AA.calibrate(cap)
        base = os.path.basename(cap['scenario']['state']).rsplit('.', 1)[0]
        json.dump({'state': cap['scenario']['state'], 'room': cap['start'].get('room'), 'spawners': sp,
                   'calib_steps': len(cap['inputs'])}, open(os.path.join(AA.ROOMS, base + '.ambient.json'), 'w'), indent=1)
res = {}
tot = [0, 0, 0, 0]
for f in files:
    if f.startswith('calib_') or not fnmatch.fnmatch(f, pat): continue
    cap = json.load(open(os.path.join(capdir, f)))
    if cap.get('halted'): print(f, 'HALTED'); continue
    r, W = P.compare(cap)
    res[f[:-5]] = r
    tot[0] += 1; tot[1] += r['first_op_diff'] is None; tot[2] += r['steps']; tot[3] += r['ops_exact_steps']
    print('%-28s %s' % (f[:-5], P.summary(r)), flush=True)
print('scenarios %d, fully exact (every heap call in its step) %d; steps %d, op-exact steps %d' % tuple(tot))
if outp: json.dump(res, open(outp, 'w'), indent=1)
