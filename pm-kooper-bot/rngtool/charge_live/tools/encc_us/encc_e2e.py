"""ChargeTime v305 (Any% English CC) end to end in the US emulator (debug core): per (fight, seed) run 1 to the target screen logs the
banner (its frames' seeds and gaps), the model plans the final A (charge_live/tools/encc_plan_cli.js, env 'emu'), run 2 presses the final A
on that tick's frame (L + A - 2: the emulator's load runs two double ticks) and logs the rolls and the enemies left.
usage (cwd = this dir): M64P_DBG=1 python3 encc_e2e.py STATE OUT.json SEED [SEED ...]   (FIGHTS=f1,f2)"""
import sys, os, json, subprocess
from us import *
ST, OUT = sys.argv[1], sys.argv[2]; SEEDS = sys.argv[3:]
CLI = os.environ.get('CLI', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'encc_plan_cli.js'))
FIGHT = {'f1': (4, 'jump', '-120', '670', '-35'), 'f2': (3, 'hammer', '60', '670', '-20')}
INV = pow(0x5D588B65, -1, 1 << 32)
def backn(s, n):
    for _ in range(n): s = ((s - 1) * INV) & 0xFFFFFFFF
    return s
res = []
for fid in os.environ.get('FIGHTS', 'f1,f2').split(','):
    tgt, mode, x, y, z = FIGHT[fid]
    for sd in SEEDS:
        o1 = '/dev/shm/pmbot/e2e_%s_%s_1.json' % (fid, sd); o2 = '/dev/shm/pmbot/e2e_%s_%s_2.json' % (fid, sd)
        env = dict(os.environ, M64P_DBG='1', STOP_S17='1')
        subprocess.run([sys.executable, 'fj_run_us.py', ST, o1, str(tgt), mode, x, y, z, sd, '60', '0'], env=env, capture_output=True)
        D = json.load(open(o1)); R = D['rows']
        ban = [r['f'] for r in R if any(c[0] == 'shk' for c in r['c'])]
        if len(ban) != 40: res.append(dict(fight=fid, seed=sd, err='banner frames %d' % len(ban))); continue
        fr = ban[4:]; chain = [{'f': i + 4, 's': '%08x' % backn(R[k]['s1'], 46)} for i, k in enumerate(fr)]
        gaps = [R[k]['n'] - 46 for k in fr[1:]]
        kL = ban[-1]; kS17 = D['ev']['s17']; menuT = D['ev']['menu'] - kL + 2
        earliest = max(menuT + 30, kS17 - kL + 2 + 2)
        P = json.loads(subprocess.run(['node', CLI], input=json.dumps(dict(fight=fid, env='emu', chain=chain, gaps=gaps, earliest=earliest, aim=0.9)), capture_output=True, text=True).stdout)
        A = P['plan']['A']; ca = kL + A - 2
        env2 = dict(os.environ, M64P_DBG='1', CONFIRM_AT=str(ca))
        subprocess.run([sys.executable, 'fj_run_us.py', ST, o2, str(tgt), mode, x, y, z, sd, '60', '0'], env=env2, capture_output=True)
        D2 = json.load(open(o2)); R2 = D2['rows']
        rr = next((r for r in R2 if sum(1 for c in r['c'] if c[1] == 99) == 2), None)
        rolls = None
        if rr:
            s = rr['s0']; s, a = rand_int(s, 99); s, b = rand_int(s, 99); rolls = [a, b]
        ne = R2[-1]['ne'] if D2['ev'].get('world') is None else 0
        W = {}
        for st, r in zip(P['states'], P['rolls']): W[tuple(r[:2])] = W.get(tuple(r[:2]), 0) + st['w']
        rec = dict(fight=fid, seed=sd, chain=chain, gaps=gaps, kL=kL, menuT=menuT, earliest=earliest, A=A, p=round(P['plan']['p'], 3), raw=round(P['plan']['raw'], 3), win=P['plan']['win'],
                   wait=P['plan']['wait'], states=len(P['states']), top=max(st['w'] for st in P['states']), confirm=D2['ev'].get('confirm'), rollT=(rr['f'] - kL + 2) if rr else None,
                   rolls=rolls, model={'%d,%d' % k: round(v, 3) for k, v in W.items()}, left=ne, allFled=ne == 0, world=D2['ev'].get('world'))
        print(json.dumps(rec), flush=True); res.append(rec)
json.dump(res, open(OUT, 'w'), indent=1)
ok = [r for r in res if r.get('allFled')]
print('all fled', len(ok), 'of', len(res))
