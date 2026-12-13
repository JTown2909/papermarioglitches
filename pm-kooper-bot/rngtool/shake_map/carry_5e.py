"""Jr. Troopa's mid-fight line MSG_CH8_005E with B held: carry from the read frame R (005E starts printing) to Mario's next
menu M (jr5e_log.py logs). Everything but the status-bar coin is the same every run frame by frame (no load: one tick a
frame; the coin is the first draw of its frame here), except that Jr.'s attack is chosen by the evt RandInt(100) in EVS_TakeTurn, the first draw of frame R + RF (90):
< 50 Swoop (M = R + 193), else Spike Dive (M = R + 203). The carry simulates that draw, so the branch comes out of the seed.
usage: carry_5e.py fit OUT.json RUN.json [...]  |  carry_5e.py check SPEC.json RUN.json [...]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_fb1 import rint, adv
from carry_nc import coin_ticks


def fit(runs):
    out = {}
    for run in runs:
        R = run['rows']; M = run['menu']
        assert all(r['ticks'] == 1 for r in R[:M]), 'odd ticks'
        q = [r['n'] - r['coin'] for r in R[:M]]
        RF = next(f for f in range(M) if q[f] == 2)                     # the RandInt frame: the only 2-draw frame
        v = rint(R[RF]['s0'], 100)[1]; br = 'swoop' if v < 50 else 'dive'
        if br in out and out[br]['q'] != q: raise SystemExit('branch %s differs: %s' % (br, run.get('_p')))
        out[br] = dict(RF=RF, M=M, q=q)
    assert len({b['RF'] for b in out.values()}) == 1
    return out


def carry(spec, s, nc, F0=0):
    """s: seed before frame F0's draws; nc: next coin tick (frame from R) -> (seed before the menu frame, next coin tick
    relative to the menu frame, menu frame M from R, branch)"""
    RF = next(iter(spec.values()))['RF']; br = None; f = F0
    if F0 > RF: raise ValueError('F0 after the RandInt frame')
    while True:
        sp = spec[br] if br else next(iter(spec.values()))
        if br and f == sp['M']: return s, nc - f, f, br
        if f == nc: s, v = rint(s, 100); nc = f + (48 if v >= 70 else 24)     # in battle the coin is the frame's first draw
        if f == RF: br = 'swoop' if rint(s, 100)[1] < 50 else 'dive'; sp = spec[br]
        for i in range(sp['q'][f] - 1): s = adv(s)
        s = rint(s, 1)[0]; f += 1


if __name__ == '__main__':
    if sys.argv[1] == 'fit':
        runs = []
        for p in sys.argv[3:]:
            r = json.load(open(p)); r['_p'] = p; runs.append(r)
        json.dump(fit(runs), open(sys.argv[2], 'w')); print('fitted on', len(runs))
    else:
        spec = json.load(open(sys.argv[2])); ok = 0; n = 0
        for p in sys.argv[3:]:
            run = json.load(open(p)); R = run['rows']; ft, cs = coin_ticks(R); n += 1; M = run['menu']
            s, ncm, Mc, br = carry(spec, R[0]['s0'], cs[0])
            truth = R[M]['s0']; tnc = next((c - M for c in cs if c >= M), None)
            good = s == truth and Mc == M and (tnc is None or ncm == tnc); ok += good
            print(p, '%s M %d: carried %08x nc+%d truth %08x nc+%s (M %d) %s' % (br, Mc, s, ncm, truth, tnc, M, 'OK' if good else 'MISMATCH'))
        print('exact', ok, 'of', n)
