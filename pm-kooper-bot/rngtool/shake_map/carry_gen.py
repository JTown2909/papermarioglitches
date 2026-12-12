"""Generic carry model: from a shaking line (the read, tick 0) to the battle's first Mario menu, fitted from carry_log.py runs.
Time is counted in game ticks (main-loop steps). Every tick draws, in order: [shake] [scripts / effects / speech] [coin] [step].
The draws other than the coin are a template anchored on the inputs: segment i runs from anchor a_i (the read, then every
input that moves the scene: an A that closes a waiting page, a hammer B) to a_(i+1); within it, offset o = t - a_i draws the
template's list at o while o < L_i and the segment's steady list after (the held page: its shake block, nothing else). The
last K ticks before the menu tick TM are anchored on TM (the battle start). Optional periodic ambient draws (AMB: torches,
arena lightning) are anchored on their own phase. The coin is simulated: rand_int(100) on its 24 / 48-tick schedule.
usage: carry_gen.py fit OUT_SPEC.json K RUN.json [...]   |   carry_gen.py check SPEC.json RUN.json [...]
ENV AMB='site:max:period' (e.g. torches) marks ambient draws (phase found per run from its first occurrence)."""
import sys, json, os
MUL = 0x5D588B65
adv = lambda s: (s * MUL + 1) & 0xFFFFFFFF


def rint(s, mx):
    if mx == 1:
        s, v = rint_i(s, 1000); return s, 1 if v >= 501 else 0
    if mx == 100:
        s, v = rint_i(s, 1009); return s, v // 10
    return rint_i(s, mx)


def rint_i(s, mx):
    d = 0xFFFFFFFF // (mx + 1) or 1
    while True:
        s = adv(s); v = s // d
        if v <= mx: return s, v


AMB = [(a.split(':')[0], int(a.split(':')[1]), int(a.split(':')[2])) for a in os.environ.get('AMB', '').split(',') if a]


def is_amb(x): return any(x[0].startswith(s) and x[1] == m for s, m, p in AMB)


def ticks(run):
    R = [r for r in run['rows'] if r['f'] >= 0]
    T, start, cur, coin = [], {}, [], False
    for r in R:
        start[r['f']] = len(T)
        for x in r['d']:
            if x[0] == 'step': T.append((r['f'], cur, coin)); cur, coin = [], False
            elif x[0] == 'coin': coin = True
            else: cur.append((x[0], x[1]))
    return R, T, start


def anchors(run):
    R, T, start = ticks(run)
    ws = {r['f']: r.get('ws') for r in R}
    mid = {r['f']: r.get('mid') for r in R}
    hits = []                                             # a hammer B that started a new message (the last B before it)
    for r in R:
        if r['b'] == 0x40 and r['f'] < run['menu']:
            nxt = next((q['f'] for q in R if q['f'] > r['f'] and mid.get(q['f']) != mid.get(r['f'])), None)
            later_b = [q['f'] for q in R if r['f'] < q['f'] < (nxt or 0) and q['b'] == 0x40]
            if nxt is not None and not later_b and nxt - r['f'] < 60: hits.append(r['f'])
    an = sorted([0] + [start[r['f']] for r in R if r['f'] < run['menu'] and r['b'] == 0x80 and ws.get(r['f'] - 1) == 5] + [start[f] for f in hits])
    return an, start[run['menu']], R, T


def key(d): return [x[1] for x in d if not is_amb(x)]


def fit(K, runs):
    segs = {}; bat = {}; amb = []
    for run in runs:
        an, TM, R, T = anchors(run)
        for t in range(TM):
            d = key(T[t][1])
            if t >= TM - K:
                bat.setdefault(t - TM, set()).add(json.dumps(sorted(d))); continue
            i = max(j for j in range(len(an)) if an[j] <= t)
            segs.setdefault(i, {}).setdefault(t - an[i], set()).add(json.dumps(sorted(d)))
    spec = dict(K=K, segs={}, battle={})
    for i, m in segs.items():
        offs = sorted(m)
        bad = [o for o in offs if len(m[o]) > 1]
        L = (max(bad) + 1) if bad else 0
        # steady = the common list after the last offset where runs disagree; template = lists before it
        steady = None
        for o in offs:
            if o >= L: steady = sorted(m[o])[0]; break
        tail_bad = [o for o in offs if o >= L and sorted(m[o])[0] != steady]
        Lt = (max(tail_bad) + 1) if tail_bad else L
        if any(len(m[o]) > 1 for o in offs if o >= Lt): print('segment %d not steady' % i, file=sys.stderr)
        steady = sorted(m[Lt])[0] if Lt in m else '[]'
        spec['segs'][str(i)] = dict(L=Lt, tmpl={str(o): json.loads(sorted(m[o])[0]) for o in offs if o < Lt},
                                    steady=json.loads(steady), ambiguous=[o for o in offs if o < Lt and len(m[o]) > 1])
    for o, v in bat.items():
        if len(v) > 1: print('battle offset %d not fixed' % o, file=sys.stderr)
        spec['battle'][str(o)] = json.loads(sorted(v)[0])
    return spec


def carry(spec, s, nc, an, TM, amb_phase=None, t0=0):
    K = spec['K']; bt = {int(o): v for o, v in spec['battle'].items()}
    segs = {int(i): v for i, v in spec['segs'].items()}
    for t in range(t0, TM):
        if t >= TM - K: d = bt.get(t - TM, [])
        else:
            i = max(j for j in range(len(an)) if an[j] <= t); sg = segs[min(i, max(segs))]; o = t - an[i]
            d = sg['tmpl'].get(str(o), sg['steady']) if o < sg['L'] else sg['steady']
        for mx in d: s = rint(s, mx)[0]
        if amb_phase:
            for (site, mx, per), ph in zip(AMB, amb_phase):
                if ph is not None and t % per == ph: s = rint(s, mx)[0]
        if t == nc:
            s, v = rint(s, 100); nc = t + (48 if v >= 70 else 24)
        s = rint(s, 1)[0]
    return s, nc - TM


def amb_phases(T):
    out = []
    for site, mx, per in AMB:
        ts = [t for t, (f, d, c) in enumerate(T) if any(x[0].startswith(site) and x[1] == mx for x in d)]
        out.append(ts[0] % per if ts else None)
    return out


if __name__ == '__main__':
    if sys.argv[1] == 'fit':
        K = int(sys.argv[3]); runs = [json.load(open(p)) for p in sys.argv[4:]]
        json.dump(fit(K, runs), open(sys.argv[2], 'w'))
        print('fitted on', len(runs))
    else:
        spec = json.load(open(sys.argv[2])); ok = 0; n = 0
        for p in sys.argv[3:]:
            run = json.load(open(p)); an, TM, R, T = anchors(run); n += 1
            nc = next(t for t, (f, d, c) in enumerate(T) if c)
            s, ncm = carry(spec, R[0]['s0'], nc, an, TM, amb_phases(T))
            truth = [r for r in R if r['f'] == run['menu']][0]['s0']
            nct = next((t for t, (f, d, c) in enumerate(T) if c and t >= TM), None)
            nct = None if nct is None else nct - TM
            good = s == truth and (nct is None or ncm == nct); ok += good
            print(p, 'anchors', an, 'TM', TM, 'carried %08x nc %d' % (s, ncm), 'truth %08x nc %s' % (truth, nct), 'OK' if good else 'MISMATCH')
        print('exact', ok, 'of', n)
