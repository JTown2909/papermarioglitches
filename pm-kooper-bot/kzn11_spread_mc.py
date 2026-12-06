"""Full-run Monte Carlo of a copy route with human timing spread: every trial replays the whole room from the entry
state with jittered inputs (entry jump jA -2..+1 (its window is only 4 frames wide), lane +-4, platform jump jB +0..2, run start +-2, each bar jump +-2 on the room clock (or, with react, the by-sight jump lead +-1), mount 0..3 frames
late, spin cadence +0..2) and fresh Lava Bubble wander states (yaw/duration redrawn at the island landing, which is
before either bubble moves). usage: kzn11_spread_mc.py N '<json params>' [nofire]; env SEED0 (default 5000)."""
import sys, os, json, random
import multiprocessing as mp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def jitter(P, r, L0):
    from kzn11_copy import default_params
    Q = default_params(); Q.update(P)
    Q['jA'] += r.randint(-2, 1); Q['lane'] += r.uniform(-4, 4); Q['jB'] += r.randint(0, 2); Q['run_lead'] += r.randint(-2, 2)
    if Q['react']: Q['react_jit'] = 1                  # bar jumps by sight: lead bar_k +-1 frame
    else: Q['jumps'] = [L0 + j + r.randint(-2, 2) for j in Q['jrel']]
    Q['mount_delay'] = r.randint(0, 3)
    Q['gap_jit'] = 2; Q['jit'] = r.randrange(1 << 30)
    return Q

def moved(e):
    """frames each bubble has already flown (0.8/frame) on this landing frame; the landing frame moves with the jitter"""
    import math
    from kzn11_copy import npcs
    k = {}
    for n in npcs(e):
        if n['id'] in (100, 101):
            cx = -150.0 if n['id'] == 100 else 150.0
            k[n['id']] = max(1, round(math.hypot(e.f32(n['addr'] + 0x38) - cx, e.f32(n['addr'] + 0x40) - 10.0) / 0.8))
    return k.get(100, 1), k.get(101, 1)

def work(a):
    wid, seeds, P, nofire = a
    from kzn11_copy import make_emu, copy_route, set_bubbles, STATE
    e = make_emu('sp%d_%d' % (os.getpid(), wid)); out = []
    e.load(STATE); L0 = copy_route(e, P, nofire=True, stop_safe=True)['land']   # nominal landing: bars are timed on the room clock
    for s in seeds:
        r = random.Random(s); Q = jitter(P, r, L0); e.load(STATE)
        res = copy_route(e, Q, on_land=lambda e, f: set_bubbles(e, r, *moved(e)), nofire=nofire)
        res.update(seed=s, jit={k: Q[k] for k in ('jA', 'jB', 'run_lead', 'jumps', 'mount_delay', 'lane')}); out.append(res)
    return out

def mc(N, P, nofire=False, S0=5000):
    ctx = mp.get_context('spawn')
    jobs = [(i, list(range(S0 + i, S0 + N, 4)), P, nofire) for i in range(4)]
    with ctx.Pool(4) as p: res = [r for part in p.map(work, jobs) for r in part]
    cnt = {}
    for r in res: cnt[r['result']] = cnt.get(r['result'], 0) + 1
    fs = sorted(r['f'] for r in res if r['result'] == 'exit')
    md = {i: sorted(r['mind'][i] for r in res if r.get('mind')) for i in (100, 101)}
    q = lambda v: [round(v[int(len(v) * p)], 1) for p in (0, .01, .05, .5)] if v else None
    return {'n': len(res), 'counts': cnt, 'exit_f': [fs[0], fs[int(len(fs) * .1)], fs[len(fs) // 2], fs[int(len(fs) * .9)], fs[-1]] if fs else None,
            'mean_exit': round(sum(fs) / len(fs), 1) if fs else None, 'mind_q': {i: q(v) for i, v in md.items()},
            'bad': [(r['seed'], r['result'], r['f'], r.get('x'), r['jit']) for r in res if r['result'] != 'exit'][:10]}

if __name__ == '__main__':
    N = int(sys.argv[1]); P = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    print(json.dumps(mc(N, P, nofire=len(sys.argv) > 3 and sys.argv[3] == 'nofire', S0=int(os.environ.get('SEED0', '5000')))), flush=True)
