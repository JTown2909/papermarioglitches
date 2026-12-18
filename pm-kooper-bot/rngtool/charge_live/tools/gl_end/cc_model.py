"""gl_end Close Call model (python): from the seed at frame 0 of a menu state with the coin's next tick on nc, the lever K (the menu's
last confirm, frame), Bowser's AI on K + AI (RandInt(80), RandInt(60) if >= 20; the Body Slam / Claw allowed), the Close Call roll
rand_int(100) on AI + T[attack]; per frame [script draws] [coin] [step]. EXTRA: {frame: [maxes]} other draws (none seen here).
check: cc_model.py LOG.jsonl AI TS TC TF  -> every logged run against the model (draw list and values up to the roll)"""
import sys, os, json
sys.path.insert(0, os.environ.get('PMBOT', '/tmp/claude-0/pm/bot1'))
from rngsim import rand_int
def run(s, nc, K, AI, T, slam_ok=True, claw_ok=True, trace=None, pre=None, recover=False, starrod=False, stop_at_ai=False, sr_chance=0):
    """-> (attack, cc value, cc frame); T = {'slam': .., 'claw': .., 'fire': ..} frames after the AI; pre(f) -> [maxes] the turn's own draws"""
    f = 0; atk = None; tcc = None
    while True:
        if pre:
            for m in pre(f):
                s, v = rand_int(s, m)
                if trace is not None: trace.append((f, m, v))
        if f == K + AI:
            if recover:                                     # Mario's HP% - Bowser's > 25 (Final Bowser 2: > 25 and RecoversLeft): RandInt(100) < 75
                s, v = rand_int(s, 100)                     # and TurnsSinceRecover 1 (his T1): a second RandInt(100) (< 0: never)
                if trace is not None: trace.append((f, 100, v))
                if v < 75:
                    s, v = rand_int(s, 100)
                    if trace is not None: trace.append((f, 100, v))
            if starrod:                                     # TurnCount > 1, not enchanted: RandInt(100) < 0 / 0 / 15 / 75 by turns since the beam
                s, v = rand_int(s, 100)
                if trace is not None: trace.append((f, 100, v))
                if v < sr_chance: return 'starrod', None, f          # 15 at 3 turns after the beam, 75 later: he re-enchants
            s, v = rand_int(s, 80)
            if trace is not None: trace.append((f, 80, v))
            if v < 20 and slam_ok: atk = 'slam'
            else:
                s, v = rand_int(s, 60)
                if trace is not None: trace.append((f, 60, v))
                atk = 'claw' if (v < 20 and claw_ok) else 'fire'
            if stop_at_ai: return atk, None, f
            tcc = f + T[atk]
        if tcc is not None and f == tcc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            return atk, v, f
        if f == nc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            nc = f + (48 if v >= 70 else 24)
        s, v = rand_int(s, 1); f += 1
P130, P220 = [78, 83, 113, 118], [18, 78, 88, 178]          # Final Bowser's lightning (charge_live/nbg_model.js), rand_int(359) per bolt
def run_noai(s, nc, K, T0, pre=None, trace=None):
    """an attacker with no AI draw (Jr. Troopa's base form: Leap only): the Close Call roll on K + T0 -> roll value"""
    f = 0
    while True:
        if pre:
            for m in pre(f):
                s, v = rand_int(s, m)
                if trace is not None: trace.append((f, m, v))
        if f == K + T0:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            return v
        if f == nc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            nc = f + (48 if v >= 70 else 24)
        s, v = rand_int(s, 1); f += 1
def bolts(p1, p2):
    return lambda f: [359] * ((1 if ((f + p1) % 130) in P130 else 0) + (1 if ((f + p2) % 220) in P220 else 0))
def bolt_phases(frames, upto):
    """every (p1, p2) whose bolt frames below `upto` are exactly `frames` (a multiset list)"""
    out = []
    for p1 in range(130):
        b1 = [f for f in range(upto) if ((f + p1) % 130) in P130]
        if not set(b1) <= set(frames): continue
        for p2 in range(220):
            b = sorted(b1 + [f for f in range(upto) if ((f + p2) % 220) in P220])
            if b == sorted(frames): out.append((p1, p2))
    return out
if __name__ == '__main__':
    REC, SR, STOP = os.environ.get('RECOVER') == '1', os.environ.get('STARROD') == '1', os.environ.get('STOPAI') == '1'
    LOG = sys.argv[1]; AI = int(sys.argv[2]); T = dict(slam=int(sys.argv[3]), claw=int(sys.argv[4]), fire=int(sys.argv[5]))
    ok = 0; n = 0; callers = set()
    for line in open(LOG):
        r = json.loads(line); n += 1
        if STOP: r['cc'] = [r['K'] + AI]
        if not r['cc']: print('no cc', r['seed'], r['D']); continue
        act = [(d[0], d[1], d[2]) for d in r['draws'] if d[0] < r['cc'][0] or (d[0] == r['cc'][0] and (not STOP or d[3] in ('802d46e0', 'e00bc194')))]
        callers |= set(d[3] for d in r['draws'] if d[0] <= r['cc'][0])
        good = None; pres = [None]
        if os.environ.get('BOLTS'):
            bf = [d[0] for d in r['draws'] if d[3] == 'e00bc194' and d[0] <= r['cc'][0]]
            pres = [bolts(*ph) for ph in bolt_phases(bf, r['cc'][0] + 1)] or ['none']
        for pre in pres:
            if pre == 'none': break
            for nc in range(0, 49):
                if os.environ.get('NOAI'):
                    tr = []; run_noai(int(r['seed'], 16), nc, r['K'], AI, trace=tr)
                    if tr == act: good = (nc, None, tr[-1][2]); break
                    continue
                tr = []; atk, v, fcc = run(int(r['seed'], 16), nc, r['K'], AI, T, trace=tr, pre=pre, recover=REC, starrod=SR, stop_at_ai=STOP, slam_ok=os.environ.get('SLAMOK', '1') == '1', claw_ok=os.environ.get('CLAWOK', '1') == '1')
                if tr == act: good = (nc, atk, v); break
            if good: break
        if good: ok += 1
        else: print('MISMATCH', r['seed'], r['D'])
    print('model', ok, '/', n, 'callers', sorted(callers))
