"""Emulator + predictor search for Bombette (id 3).
From BASE (Mario standing under the Super Block, e.g. ub.st), run a random sequence of primitive actions in the
emulator with heap capture, walk back under the block, then -- instead of jumping once -- ask the model
(apglib_model.predict_from) what every jump time J = T..T+WMAX would give.  One emulator run thus scores ~WMAX
finishes.  Candidates (fx3 instance exactly at menu+0x100) are logged with their raw inputs for verification.
Every VERIFY-th run also really jumps at a random J and logs predicted vs real (model accuracy).
usage: apglib_search.py BASE.st SEED N OUT.jsonl     env: SPARKLE (sparkle phase in BASE steps, default 43),
       WMAX (default 60), MAXA (max actions, default 5), VERIFY (default 8), MIX (action mix: default/jumpy/wall)"""
import json, os, random, sys, time
from apglib import *
from apglib import _goto
from apglib_model import prepare, predict_from, describe, is_bombette

base, seed, N, outp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
SP = int(os.environ.get('SPARKLE', '43')); WMAX = int(os.environ.get('WMAX', '60'))
MAXA = int(os.environ.get('MAXA', '5')); VERIFY = int(os.environ.get('VERIFY', '8')); MIX = os.environ.get('MIX', 'default')
Rn = random.Random(seed)
SPOTS_X = list(range(-205, -95, 10)); SPOTS_Z = [-140, -125, -112, -100, -88]

def act():
    k = Rn.random()
    if MIX == 'jumpy' and k < 0.5:
        return Rn.choice([('njump', Rn.choice([10, 20, 30])), ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25])),
                          ('mjump', Rn.choice([0, 90, 180, 270]), Rn.choice([10, 30]))])
    if MIX == 'wall' and k < 0.5:
        return Rn.choice([('goto', Rn.choice(SPOTS_X), -140), ('hammer', 'back', Rn.choice([5, 12, 20])),
                          ('hammer', 'back', 20)])
    if k < 0.25: return ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z))
    if k < 0.35: return ('walk', Rn.choice([0, 90, 180, 270]), Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80]))
    if k < 0.45: return ('jog', Rn.choice([0, 90]), Rn.choice([4, 10, 20]), Rn.choice([40, 80]))
    if k < 0.6: return ('hammer', Rn.choice(['back', 'front', 'left', 'right', 'none']), Rn.choice([5, 12, 20]))
    if k < 0.72: return ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25]))
    if k < 0.84: return ('njump', Rn.choice([10, 20, 30]))
    if k < 0.9: return ('mjump', Rn.choice([0, 90, 180, 270]), Rn.choice([10, 30]))
    return ('wait', Rn.choice([2, 5, 10, 20, 35]))

R = Rec()
fo = open(outp, 'a')
t_start = time.time()
for n in range(N):
    seq = [act() for i in range(Rn.randint(1, MAXA))]
    R.load(base)
    for a in seq: do(R, a)
    arrived = _goto(R, TX, TZ, maxf=150, tol=1.5)
    p = R.player()
    rec = {'n': n, 'seed': seed, 'seq': seq, 'T': R.nstep, 'pos': (round(p['x'], 2), round(p['y'], 2), round(p['z'], 2))}
    if p['y'] < 200 or not arrived:
        rec['bad'] = True; fo.write(json.dumps(rec) + '\n'); fo.flush(); continue
    T = R.nstep
    nodes = R.start_nodes.n
    prep = prepare(nodes, R.events, T)
    hits, owners = [], {}
    for J in range(T, T + WMAX):
        r = predict_from(prep, T, J, sparkle_phase=SP)
        o = r.get('owner')
        key = '%X:%s+%X' % (r['menu'], o[1] if o else '?', r.get('off', 0))
        owners.setdefault(key, []).append(J - T)
        if is_bombette(r): hits.append(J - T)
    rec['pred'] = {k: [v[0], v[-1], len(v)] for k, v in owners.items()}
    rec['hits'] = hits
    if hits or (VERIFY and n % VERIFY == 0):
        rec['inputs'] = R.inputs
        W = hits[0] if hits else Rn.randrange(WMAX)
        r = predict_from(prep, T, T + W, sparkle_phase=SP)
        for i in range(W): R.step()
        for i in range(6): R.step(A, 0, 0, 2)
        res = None
        for f in range(400):
            pp = popup(R.e)
            if pp: break
            R.step(A if f % 8 == 0 else 0, 0, 0, 2)
        if pp:
            e = R.e
            res = dict(menu=pp, id=e.u32(pp + 0x108), en=e.u32(pp + 0x18C), icon0=e.u32(pp), desc0=e.u32(pp + 0x294))
        rec['verify'] = {'W': W, 'pred_menu': r['menu'], 'pred': describe(r), 'real': res,
                         'menu_ok': bool(res) and res['menu'] == r['menu']}
        print(n, 'VERIFY W', W, describe(r), '| real', ('menu %08X id %X en %X' % (res['menu'], res['id'], res['en'])) if res else None,
              'OK' if rec['verify']['menu_ok'] else 'MISMATCH', flush=True)
    if hits: print(n, 'HITS', hits, seq, flush=True)
    fo.write(json.dumps(rec) + '\n'); fo.flush()
print('done', N, 'runs in %.0fs' % (time.time() - t_start), flush=True)
