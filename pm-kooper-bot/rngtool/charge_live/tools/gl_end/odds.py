"""gl_end odds on the emulator-checked models (seed known: the ceiling a lock gives). Per random state, the outcome on each lever frame
0..N-1; blind = per-frame rate; exact = a good frame within the window; spread = the planner's pick with the press 25/50/25 over -1/0/+1
(the earliest frame whose chance is 1.0, else the best), its real chance. usage: odds.py SCEN [STATES] [N]"""
import sys, os, random, json
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cc_model import run, bolts
from joint_model import joint
HW_T, P1_T = dict(slam=54, claw=70, fire=55), dict(slam=52, claw=62, fire=55)
def scen(name, s, nc, ph, K):
    pre = bolts(*ph)
    if name == 'hw_cc':   return run(s, nc, K, 13, HW_T)[1] < 30
    if name == 'p1_cc':   return run(s, nc, K, 12, P1_T, pre=pre)[1] < 30
    if name == 'hw_joint':
        n, a, v = joint(s, nc, K, dict(v=65, H0=48, P=27, B=7), 47, HW_T); return n >= 5 and v < 30
    if name == 'hw_5':
        n, a, v = joint(s, nc, K, dict(v=65, H0=48, P=27, B=7), 47, HW_T); return n >= 5
    if name == 'p1_joint':
        n, a, v = joint(s, nc, K, dict(v=50, H0=45, P=27, B=6), 46, P1_T, pre=pre); return v < 30
    if name == 'p2_t1':   return run(s, nc, K, 226, {}, pre=pre, recover=True, stop_at_ai=True)[0] in ('slam', 'claw')
    if name == 'p2_t2_after_slam': return run(s, nc, K, 53, {}, pre=pre, starrod=True, stop_at_ai=True, slam_ok=False)[0] == 'claw'
    if name == 'p2_t2_after_claw': return run(s, nc, K, 53, {}, pre=pre, starrod=True, stop_at_ai=True, claw_ok=False)[0] == 'slam'
    P2_T = dict(slam=52, claw=62, fire=55)
    if name == 'p2c_t1':  return run(s, nc, K, 62, {}, pre=pre, recover=True, stop_at_ai=True)[0] == 'fire'       # the release R = K
    if name == 'p2c_t2':  return run(s, nc, K, 9, P2_T, pre=pre, starrod=True)[1] < 30                             # the box close = K
    if name == 'p2c_t3':
        a, v, f = run(s, nc, K, 62, P2_T, pre=pre, starrod=True, sr_chance=15); return a != 'starrod' and v < 30
    raise SystemExit(name)
def one(args):
    name, seed, N = args; R = random.Random(seed)
    s, nc, ph = R.getrandbits(32), R.randrange(24), (R.randrange(130), R.randrange(220))
    return [scen(name, s, nc, ph, K) for K in range(N + 2)]
WINS = (30, 90, 300)
if __name__ == '__main__':
    name = sys.argv[1]; M = int(sys.argv[2]) if len(sys.argv) > 2 else 200; N = int(sys.argv[3]) if len(sys.argv) > 3 else 300
    with Pool(int(os.environ.get('NP', '6'))) as pool: rows = pool.map(one, [(name, 1000 + i, N) for i in range(M)])
    out = dict(scen=name, states=M, blind=round(sum(sum(r[1:N + 1]) for r in rows) / (M * N), 3))
    for W in WINS:
        ex = sp = 0; waits = []
        for r in rows:
            g = [i for i in range(1, W + 1) if r[i]]; ex += bool(g)
            p = [0.25 * r[i - 1] + 0.5 * r[i] + 0.25 * r[i + 1] for i in range(1, W + 1)]
            j = next((i for i, x in enumerate(p) if x >= 0.999), None)
            if j is None: j = max(range(len(p)), key=lambda i: p[i])
            sp += p[j]; waits.append(j / 30)
        waits.sort()
        out['win_%ds' % (W // 30)] = dict(exact=round(ex / M, 3), spread=round(sp / M, 3), median_wait_s=round(waits[len(waits) // 2], 1))
    print(json.dumps(out), flush=True)
