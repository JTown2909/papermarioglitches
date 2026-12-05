"""Compare fbheap_trace.py / fbheap_skip.py outputs: per run, every draw's value is replayed from the frame's seed (and the
chain checked against the next frame's seed, so no draw went unlogged); runs that share state/seed/idle/K/P/hp but
differ in inputs during Bowser's turn (or in forced draw skips) are compared draw by draw.
usage: [IGN=hp,pre] python3 fbheap_compare.py OUT.json [OUT2.json ...]"""
import sys, os, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rngsim import rand_int

MODEL = {'step', 'bolt', 'coin', 'evt', 'cc'}
P130 = (78, 83, 113, 118); P220 = (18, 78, 88, 178)       # t6model.py: bolt frames of the stage's two Wait loops


def model_check(vals, f0, f1):
    """(bolts_ok, coins_ok) over frames [f0, f1): the bolt draws fit one fixed pair of loop phases (130 / 220) and every
    status-bar coin draw comes 24 frames after the previous one, or 48 when that one's value was >= 70."""
    bolts = collections.Counter(f for f, nm, mx, v in vals if nm == 'bolt' and f0 <= f < f1)
    ok_b = False
    for p130 in range(130):
        for p220 in range(220):
            if all(((f + p130) % 130 in P130) + ((f + p220) % 220 in P220) == bolts.get(f, 0) for f in range(f0, f1)):
                ok_b = (p130, p220); break
        if ok_b: break
    coins = [(f, v) for f, nm, mx, v in vals if nm == 'coin' and f0 <= f < f1]
    ok_c = all(b[0] - a[0] == (48 if a[1] >= 70 else 24) for a, b in zip(coins, coins[1:]))
    return ok_b, ok_c


def analyse(o):
    rows = o['rows']; chain_bad = 0; vals = []
    for i, x in enumerate(rows):
        s = x['s0']
        for nm, mx in x['d']:
            s, v = rand_int(s, mx); vals.append((x['f'], nm, mx, v))
        if i + 1 < len(rows) and s != rows[i + 1]['s0']: chain_bad += 1
    ai, cc = o['ai'], o['cc']
    ev = [v for f, nm, mx, v in vals if nm == 'evt' and f == ai]
    # attack from the test delay (AI -> target test: Body Slam 52, Fire Breath 55, Claw 62 on the Do Nothing route)
    atk = {52: 'slam', 55: 'fire', 62: 'claw'}.get(o['ai_to_cc'], o['ai_to_cc'])
    ccv = next((v for f, nm, mx, v in vals if nm == 'cc'), None)
    win = [(f - ai, nm, mx) for f, nm, mx, v in vals if ai is not None and cc is not None and ai <= f <= cc]
    seq = [(f, nm, mx, v) for f, nm, mx, v in vals if cc is None or f <= cc]
    inwin = [x for x in rows if ai is not None and cc is not None and ai <= x['f'] <= cc]
    mb, mc = model_check(vals, 61, (cc or rows[-1]['f']) + 1)
    return dict(model_bolts=mb, model_coins=mc, chain_bad=chain_bad, attack=atk, ccv=ccv, lucky=None if ccv is None else ccv < 30, win=win, seq=seq,
                srcs=sorted(set(nm for f, nm, mx in win)), unknown=sorted(set(nm for f, nm, mx in win) - MODEL),
                nstep=sum(1 for w in win if w[1] == 'step'),
                maxfx=max([x['nfx'] for x in inwin] or [0]), minlfg=min([x['lfg'] for x in inwin] or [0]),
                minlfb=min([x['lfb'] for x in inwin] or [0]),
                fx_in_win=collections.Counter(f[1] for x in inwin for f in x['fx'] if f[0] == 'c'))


IGN = set(os.environ.get('IGN', '').split(','))     # variant fields left out of the grouping key (e.g. IGN=hp,pre)


def key(v):
    return tuple(None if f in IGN else v.get(f, d) for f, d in
                 (('state', None), ('seed', None), ('idle', 0), ('K', 77), ('P', None), ('Pd', 0), ('hp', None), ('pre', 'none')))


if __name__ == '__main__':
    runs = []
    for p in sys.argv[1:]: runs += [o for o in json.load(open(p)) if not o.get('skip')]
    groups = collections.defaultdict(list)
    tot = collections.Counter()
    for o in runs:
        a = analyse(o); o['_a'] = a; groups[key(o['v'])].append(o)
        tot['runs'] += 1; tot['chain_bad'] += a['chain_bad']; tot['heap_mismatch_frames'] += sum(o['bad'].values())
        tot['unknown_src_runs'] += bool(a['unknown']); tot['step_ne_frames'] += (a['nstep'] != (o['ai_to_cc'] or 0) + 1)
        tot['lucky'] += bool(a['lucky']); tot['bolt_model_fail'] += a['model_bolts'] is False; tot['coin_model_fail'] += not a['model_coins']
    print('totals', dict(tot))
    for k, g in groups.items():
        b = g[0]; ba = b['_a']
        diffs = []
        for o in g[1:]:
            a = o['_a']
            same_seq = a['seq'] == ba['seq']
            if not same_seq or o['ai'] != b['ai'] or o['cc'] != b['cc']:
                diffs.append((o['v'].get('hold'), o['v'].get('skip'), o['v'].get('hp'), o['v'].get('pre'), o['ai'], o['cc'], a['attack'], a['ccv'], len(a['win'])))
        print('%s seed %s idle %s K %s P %s hp %s | AI %s CC %s (ai->cc %s) %s cc=%s nwin %d srcs %s maxfx %d minfree g %d b %d | %d variants, differing: %s' % (
            os.path.basename(k[0] or ''), k[1], k[2], k[3], b['P'], b['hp6'], b['ai'], b['cc'], b['ai_to_cc'], ba['attack'], ba['ccv'],
            len(ba['win']), ','.join(ba['srcs']), ba['maxfx'], ba['minlfg'], ba['minlfb'], len(g), diffs or 'none'))
