"""gl_end: Final Bowser phase 2 T1 with Parakarry's Shell Shot as the turn's last input. Model from the seed at frame 0 (the coin tick nc,
the lightning phases): the reticle's start angle rand_int(58) on the target A (K) + 19, the shot's 8 sparks (4 damage) on the stick
release R + 9, Bowser's AI on R + 62 (recover check, RandInt(80), RandInt(60)). Checks lever_log.py logs (K = the target A, R = K + REL).
usage: shell_check.py LOG REL   env T3=1: his T3 (no recover draw; the Star Rod check RandInt(100) < 15 recasts)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cc_model import run, bolts, bolt_phases
LOG, REL = sys.argv[1], int(sys.argv[2]); ok = n = 0
for line in open(LOG):
    r = json.loads(line); n += 1; K = r['K']; R = K + REL; fai = R + 62
    act = [(d[0], d[1], d[2]) for d in r['draws'] if d[0] < fai or (d[0] == fai and d[3] in ('802d46e0', 'e00bc194'))]
    bf = [d[0] for d in r['draws'] if d[3] == 'e00bc194' and d[0] <= fai]
    good = None
    for ph in bolt_phases(bf, fai + 1):
        b = bolts(*ph)
        pre = lambda f, b=b: b(f) + ([58] if f == K + 19 else []) + ([359] * 8 if f == R + 9 else [])
        for nc in range(49):
            T3 = os.environ.get('T3') == '1'
            tr = []; atk = run(int(r['seed'], 16), nc, fai, 0, {}, pre=pre, trace=tr, recover=not T3, starrod=T3, sr_chance=15 if T3 else 0, stop_at_ai=True)[0]
            if tr == act: good = atk; break
        if good: break
    ok += bool(good); print(r['seed'], r['D'], 'model', good)
print('shell shot T1 model', ok, '/', n)
