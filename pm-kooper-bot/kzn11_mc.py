"""Monte Carlo over the Lava Bubbles' random state: run island_right from the island landing state with
randomised bubble headings / leg lengths / RNG seed. usage: kzn11_mc.py N K[,K...] [extra island_right kwargs as json]"""
import sys, json, random, os
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
LAND = os.environ.get('KZN11_LAND', '/dev/shm/kzn11/land.st')

def work(args):
    wid, seeds, k, kw = args
    from kzn11_lib import make_emu, island_right, set_bubbles
    e = make_emu('mc%d_%d' % (os.getpid(), wid)); out = []
    for s in seeds:
        e.load(LAND); set_bubbles(e, random.Random(s))
        r = island_right(e, k=k, **kw); r['seed'] = s; out.append(r)
    return out

if __name__ == '__main__':
    N = int(sys.argv[1]); Ks = [int(v) for v in sys.argv[2].split(',')]
    kw = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
    for key in ('ride', 'stops'):
        if key in kw: kw[key] = tuple(tuple(v) for v in kw[key])
    S0 = int(os.environ.get('SEED0', '1000'))
    for k in Ks:
        jobs = [(i, list(range(S0 + i, S0 + N, 4)), k, kw) for i in range(4)]
        with Pool(4) as p: res = [r for part in p.map(work, jobs) for r in part]
        cnt = {}
        for r in res: cnt[r['result']] = cnt.get(r['result'], 0) + 1
        fs = sorted(r['f'] for r in res if r['result'] == 'exit')
        bad = [(r['seed'], r['result'], r.get('contact'), r.get('chased')) for r in res if r['result'] not in ('exit', 'safe')][:12]
        md = {i: sorted(r['mind'][i] for r in res if 'mind' in r) for i in (100, 101)}
        q = lambda v: [round(v[int(len(v) * p)], 1) for p in (0, .01, .05, .25, .5)] if v else None
        ch = {i: sum(1 for r in res if i in (r.get('chased') or {})) for i in (100, 101)}
        print(json.dumps({'k': k, 'n': len(res), 'counts': cnt, 'exit_f': [fs[0], fs[len(fs)//2], fs[-1]] if fs else None,
                          'mind_q': {i: q(v) for i, v in md.items()}, 'chased': ch, 'bad': bad}), flush=True)
        if os.environ.get('DUMP'): json.dump(res, open(os.environ['DUMP'] + '_k%d.json' % k, 'w'))
