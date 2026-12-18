"""gl_end: a bounce turn followed by Bowser's turn when Mario acts last (one input: the target-screen A). From the seed at frame 0 and
the coin's tick nc: the chain (gbm's rules: the roll k on A + H0 + P(k+1) - 1, the hit's sparks on A + H0 + Pk), Bowser's AI on the
last hit + DAI, the Close Call roll on the AI + T[attack]. pre(f): the arena's lightning (Final Bowser). -> (hits, attack, cc value)"""
import os, sys
sys.path.insert(0, os.environ.get('PMBOT', '/tmp/claude-0/pm/bot1'))
from rngsim import rand_int
def thresholds(v, n=40):
    c = 200; out = []
    for i in range(n): c = c * v // 100; out.append(c)
    return out
def nsparks(d): return 11 if d >= 9 else 10 if d >= 5 else 8 if d >= 3 else 6
def joint(s, nc, A, cfg, DAI, T, pre=None, trace=None, slam_ok=True, claw_ok=True):
    TH = thresholds(cfg['v']); H0, P, B = cfg['H0'], cfg['P'], cfg['B']; hp = cfg.get('hp', 10 ** 9)
    n = 0; last = False; dealt = 0; fai = None; tcc = None; atk = None; f = 0; chain = True
    while True:
        if pre:
            for m in pre(f):
                s, v = rand_int(s, m)
                if trace is not None: trace.append((f, m, v))
        if chain and n >= 1 and not last and f == A + H0 + P * n - 1:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            if v > TH[n - 1]: last = True
        if chain and f == A + H0 + P * n:
            d = max(1, B - n)
            for i in range(nsparks(d)):
                s, v = rand_int(s, 359)
                if trace is not None: trace.append((f, 359, v))
            dealt += d; n += 1
            if last or dealt >= hp:
                chain = False; fai = f + DAI
                if dealt >= hp: return n, None, None
        if fai is not None and f == fai:
            s, v = rand_int(s, 80)
            if trace is not None: trace.append((f, 80, v))
            if v < 20 and slam_ok: atk = 'slam'
            else:
                s, v = rand_int(s, 60)
                if trace is not None: trace.append((f, 60, v))
                atk = 'claw' if (v < 20 and claw_ok) else 'fire'
            tcc = f + T[atk]
        if tcc is not None and f == tcc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            return n, atk, v
        if f == nc:
            s, v = rand_int(s, 100)
            if trace is not None: trace.append((f, 100, v))
            nc = f + (48 if v >= 70 else 24)
        s, v = rand_int(s, 1); f += 1
if __name__ == '__main__':
    # check against erun logs (Mario last): LOGS... with env CFG json, DAI, T (slam,claw,fire), BOLTS=1
    import json
    from cc_model import bolts, bolt_phases
    cfg = json.loads(os.environ['CFG']); DAI = int(os.environ['DAI']); T = dict(zip(('slam', 'claw', 'fire'), map(int, os.environ['T'].split(','))))
    ok = 0
    for p in sys.argv[1:]:
        L = json.load(open(p))['log']; i0 = [i for i, r in enumerate(L) if r.get('tA')][-1]
        act = []
        for r in L[i0:]:
            for c in r['c']:
                if c[0] != 's': act.append((r['f'] - L[i0]['f'], c[1], c[2], c[0]))
            if any(c[0] == '0x80277518' for c in r['c']): break
        act = [a for a in act if a[3] != '0x8021a090' and a[3] != '0x8021a09c']
        act = act[:[i for i, a in enumerate(act) if a[3] == '0x80277518'][0] + 1]          # up to the roll (a coin can follow on its frame)
        s0 = L[i0]['s0']; pres = [None]
        if os.environ.get('BOLTS'):
            bf = [a[0] for a in act if a[3] == '0xe00bc194']; pres = [bolts(*ph) for ph in bolt_phases(bf, act[-1][0] + 1)]
        good = None
        for pre in pres:
            for nc in range(49):
                tr = []; res = joint(s0, nc, 0, cfg, DAI, T, pre=pre, trace=tr)
                if tr == [(a[0], a[1], a[2]) for a in act]: good = res; break
            if good: break
        print(p.split('/')[-1], 'model', good, 'actual cc', [a for a in act if a[3] == '0x80277518'][-1:]); ok += bool(good)
    print('joint model', ok, '/', len(sys.argv) - 1)
