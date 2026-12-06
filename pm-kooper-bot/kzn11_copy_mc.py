"""Monte Carlo for the copy routes: build the island-landing state once (deterministic entry + platforms), then
rerun the island + ride with randomised Lava Bubble states. usage: kzn11_copy_mc.py N '<json params>' [nofire]
env SEED0 (default 1000), LANDST (reuse a landing state)."""
import sys, os, json, random
import multiprocessing as mp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def landing_state(P, path):
    from kzn11_copy import make_emu, copy_route, STATE
    e = make_emu('cl%d' % os.getpid()); e.load(STATE); box = {}
    def save(e, f): e.save(path); box['f'] = f
    class Stop(Exception): pass
    def hook(e, f): save(e, f); raise Stop()
    try: copy_route(e, P, on_land=hook)
    except Stop: pass
    return box.get('f')

def work(a):
    wid, seeds, P, land_path, land_f, nofire = a
    from kzn11_copy import make_emu, copy_route, set_bubbles
    e = make_emu('cm%d_%d' % (os.getpid(), wid)); out = []
    for s in seeds:
        e.load(land_path); set_bubbles(e, random.Random(s))
        r = copy_route(e, P, start_f=land_f, start_ph=3, nofire=nofire, stop_safe=nofire); r['seed'] = s; out.append(r)
    return out

def mc(N, P, nofire=False, S0=1000, tag='x'):
    path = '/dev/shm/kzn11/land_%s.st' % tag
    ctx = mp.get_context('spawn')
    with ctx.Pool(1) as p1: lf = p1.apply(landing_state, (P, path))
    if lf is None: return {'error': 'no landing'}
    jobs = [(i, list(range(S0 + i, S0 + N, 4)), P, path, lf, nofire) for i in range(4)]
    with ctx.Pool(4) as p: res = [r for part in p.map(work, jobs) for r in part]
    cnt = {}
    for r in res: cnt[r['result']] = cnt.get(r['result'], 0) + 1
    fs = sorted(r['f'] for r in res if r['result'] == 'exit')
    enc = sum(1 for r in res if r['result'] == 'battle')
    md = {i: sorted(r['mind'][i] for r in res if r.get('mind')) for i in (100, 101)}
    q = lambda v: [v[int(len(v) * p)] for p in (0, .01, .05, .5)] if v else None
    return {'land': lf, 'n': len(res), 'battle_rate': round(enc / len(res), 4), 'counts': cnt, 'exit_f': [fs[0], fs[len(fs) // 2], fs[-1]] if fs else None,
            'mind_q': {i: q(v) for i, v in md.items()},
            'bad': [(r['seed'], r['result'], r['f'], r.get('x')) for r in res if r['result'] != 'exit'][:None if os.environ.get('BADALL') else 8]}

if __name__ == '__main__':
    N = int(sys.argv[1]); P = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    print(json.dumps(mc(N, P, nofire=len(sys.argv) > 3 and sys.argv[3] == 'nofire', S0=int(os.environ.get('SEED0', '1000')))), flush=True)
