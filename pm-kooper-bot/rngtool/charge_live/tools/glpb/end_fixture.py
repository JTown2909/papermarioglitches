"""ChargeTime v316: fixtures/glpb_end_turns.json from gl_end/erun.py logs of the endgame routes (Jr. Troopa plan A from st/jr0.st, Hallway
Bowser T1 x5 + Bow's Do Nothing from st/hw0.st; NOHP99=1: Mario's real HP, the Close Call drawn): per run, each turn's confirm -> next menu
(frames) and the draws other than the step and the coin in between; each Close Call: the state at the partner menu's first frame (seed,
the coin's next tick), the confirm K (frames on), the AI draws and the roll (frame, value).
usage: end_fixture.py OUT.json jr:LOG.json ... hw:LOG.json ..."""
import sys, json
OUT = sys.argv[1]; runs = []; ccs = []
CC, AI = '0x80277518', '0x802d46e0'
for arg in sys.argv[2:]:
    k, fn = arg.split(':', 1); d = json.load(open(fn)); L = d['log']; M = [m['f'] for m in d['menus']]
    tA = [r['f'] for r in L if r.get('tA')]; As = [r['f'] for r in L if r['b'] == 128]
    ex = lambda a, b: [(r['f'] - a, c[0], c[1], c[2]) for r in L[a:b] for c in r['c'] if c[0] != 's' and c[0] != '0x80146d54']
    tr = []
    for i in range(1, len(M)):
        if d['menus'][i - 1]['bs'] == 13:     # Mario's confirm: the target A
            a = max(x for x in tA if M[i - 1] <= x < M[i]); kind = 'mario'
        else:
            a = max(x for x in As if M[i - 1] <= x < M[i]); kind = 'partner'
        tr.append(dict(kind=kind, conf=a, menu=M[i], dt=M[i] - a, x=len(ex(a, M[i]))))
        if kind == 'partner':
            m = M[i - 1]; nc = next(r['f'] for r in L[m:] if any(c[0] == '0x80146d54' for c in r['c'])) - m
            dr = ex(a, M[i]); cc = [z for z in dr if z[1] == CC]; ai = [(z[0], z[2], z[3]) for z in dr if z[1] == AI]
            ccs.append(dict(fight=k, log=fn.split('/')[-1], s='%08x' % L[m]['s0'], nc=nc, K=a - m, ai=ai, cc=[cc[0][0], cc[0][3]] if cc else None))
    # a run that died: the last partner confirm's roll (no next menu)
    if d['menus'][-1]['bs'] == 14:
        m = M[-1]; a = max([x for x in As if x >= m] or [None]) if any(x >= m for x in As) else None
        if a is not None:
            dr = ex(a, min(len(L), a + 200)); cc = [z for z in dr if z[1] == CC]; ai = [(z[0], z[2], z[3]) for z in dr if z[1] == AI]
            nc = next(r['f'] for r in L[m:] if any(c[0] == '0x80146d54' for c in r['c'])) - m
            if cc: ccs.append(dict(fight=k, log=fn.split('/')[-1], s='%08x' % L[m]['s0'], nc=nc, K=a - m, ai=ai, cc=[cc[0][0], cc[0][3]]))
    runs.append(dict(fight=k, log=fn.split('/')[-1], turns=tr))
json.dump(dict(runs=runs, cc=ccs), open(OUT, 'w'), indent=0)
print('runs', len(runs), 'cc', len(ccs))
