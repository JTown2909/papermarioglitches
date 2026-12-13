"""Carry from a shaking line to the first menu with a template measured on the normal core (nc_log.py): when the text runs
on B held (the runner's play: every box prints quickly and pages advance by themselves), the draws other than the status-bar
coin are the same every run, frame by frame from the read frame R (checked over seeds). Per frame f: q(f) = LCG advances
other than the coin, k(f) = main-loop ticks; the coin draws on its 24 / 48-tick schedule, after the frame's other draws and
before its last step. Ambient periodic draws (kpa_53's torches: 12 every 50 ticks) can be listed as AMB = (period, count)
and are then removed from the template and placed by their phase.
usage: carry_nc.py fit OUT.json RUN.json [...]  |  carry_nc.py check SPEC.json RUN.json [...]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_fb1 import rint, adv

AMB = tuple(int(v) for v in os.environ['AMB'].split(':')) if os.environ.get('AMB') else None


def ticks_of(r):
    return 1 if r['ticks'] > 8 else r['ticks']            # the counter resets once during the battle load: that frame has 1


def coin_ticks(rows):
    """tick index (from R) of each coin draw, and every frame's first tick"""
    T = 0; ft = {}; cs = []
    for r in rows:
        ft[r['f']] = T
        if r['coin']: cs.append(T + max(ticks_of(r) - 1, 0))
        T += ticks_of(r)
    return ft, cs


def fit(runs):
    """world part: frames before the game-mode change G (fixed from R); battle part: frames anchored on the menu frame M
    (the battle loads on a grid, so M - G varies by a frame or two between runs)"""
    G = {next(r['f'] for r in run['rows'] if r['gm'] != 4) for run in runs}
    assert len(G) == 1, G
    G = G.pop(); q = []; kk = []
    for f in range(G):
        vals = {run['rows'][f]['n'] - run['rows'][f]['coin'] for run in runs}
        if len(vals) > 1: raise SystemExit('frame %d differs across runs: %s' % (f, vals))
        q.append(vals.pop()); kk.append(ticks_of(runs[0]['rows'][f]))
    L = min(run['menu'] for run in runs) - G
    tq, tk = [], []
    for o in range(-L, 0):
        vals = {run['rows'][run['menu'] + o]['n'] - run['rows'][run['menu'] + o]['coin'] for run in runs}
        ks = {ticks_of(run['rows'][run['menu'] + o]) for run in runs}
        if len(vals) > 1 or len(ks) > 1: raise SystemExit('menu offset %d differs across runs: %s %s' % (o, vals, ks))
        tq.append(vals.pop()); tk.append(ks.pop())
    return dict(G=G, q=q, k=kk, tail_q=tq, tail_k=tk)


def frames(spec, M):
    """(q, k) for every frame from R to the menu frame M"""
    out = list(zip(spec['q'], spec['k']))
    L = len(spec['tail_q'])
    for f in range(spec['G'], M):
        o = f - M
        out.append((spec['tail_q'][o + L], spec['tail_k'][o + L]) if o >= -L else (1, 1))
    return out


def carry(spec, s, nc, M, F0=0):
    """s: seed before frame F0's draws; nc: tick (from R) of the next coin draw; M: the menu frame (from R) ->
    seed before the menu frame, next coin tick relative to the menu frame's first tick"""
    fr = frames(spec, M); T = sum(k for q, k in fr[:F0])
    for q, k in fr[F0:M]:
        for i in range(q - k): s = adv(s)
        for j in range(k):
            if T + j == nc: s, v = rint(s, 100); nc = T + j + (48 if v >= 70 else 24)
            s = rint(s, 1)[0]
        if k == 0 and T == nc: s, v = rint(s, 100); nc = T + (48 if v >= 70 else 24)
        T += k
    return s, nc - T


if __name__ == '__main__':
    if sys.argv[1] == 'fit':
        runs = [json.load(open(p)) for p in sys.argv[3:]]
        json.dump(fit(runs), open(sys.argv[2], 'w')); print('fitted on', len(runs))
    else:
        spec = json.load(open(sys.argv[2])); ok = 0; n = 0
        for p in sys.argv[3:]:
            run = json.load(open(p)); R = run['rows']; ft, cs = coin_ticks(R); n += 1
            s, ncm = carry(spec, R[0]['s0'], cs[0], run['menu'])
            truth = R[run['menu']]['s0']; tnc = next((c - ft[run['menu']] for c in cs if c >= ft[run['menu']]), None)
            good = s == truth and (tnc is None or ncm == tnc); ok += good
            print(p, 'carried %08x nc+%d truth %08x nc+%s %s' % (s, ncm, truth, tnc, 'OK' if good else 'MISMATCH'))
        print('exact', ok, 'of', n)
