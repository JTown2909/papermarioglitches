"""Emulator + predictor search for Bombette (id 3).
From BASE (Mario standing under the Super Block, e.g. ub.st), run a random sequence of primitive actions in the
emulator with heap capture, walk back under the block, stand still WMAX steps (captured too: Goompa's late
landing/walking dust is real data, not modelled), then ask the model (apglib_model.predict_from) what a jump at
every J = T..T+WMAX would give, from the real events before J.  One emulator run thus scores WMAX finishes.  Candidates (fx3 instance exactly at menu+0x100) are logged with their raw inputs for verification.
Every VERIFY-th run also really jumps at a random J and logs predicted vs real (model accuracy).
If the game freezes on the menu (junk icon pointer), the run is logged and the process exits with code 3; rerun
with START_N=n+1 (runs are seeded per index).  apglib_searchloop.sh does that.
usage: apglib_search.py BASE.st SEED N OUT.jsonl     env: INIT (apglib_baseinfo.py json for BASE), SPARKLE (sparkle phase in BASE steps, default 43),
       WMAX (default 60), MAXA (max actions, default 5), VERIFY (default 8), MIX (action mix: default/jumpy/wall)"""
import json, os, random, sys, time
from apglib import *
from apglib import _goto
from apglib_model import prepare, predict_from, describe, is_bombette, Replayer

base, seed, N, outp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
SP = int(os.environ.get('SPARKLE', '43')); WMAX = int(os.environ.get('WMAX', '60'))
MAXA = int(os.environ.get('MAXA', '5')); VERIFY = int(os.environ.get('VERIFY', '8')); MIX = os.environ.get('MIX', 'default')
Rn = random.Random(seed)
INIT = json.load(open(os.environ.get('INIT', '/home/user/papermarioglitches/pm-kooper-bot/data/omo11/apglib_ub_info.json')))
SP = INIT.get('sparkle', SP)
SPOTS_X = list(range(-205, -95, 10)); SPOTS_Z = [-140, -125, -112, -100, -88]

def act():
    k = Rn.random()
    if MIX == 'jumpy' and k < 0.5:
        return Rn.choice([('njump', Rn.choice([10, 20, 30])), ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25])),
                          ('mjump', Rn.choice([0, 90, 180, 270]), Rn.choice([10, 30]))])
    if MIX == 'wall' and k < 0.5:
        return Rn.choice([('goto', Rn.choice(SPOTS_X), -140), ('hammer', 'back', Rn.choice([5, 12, 20])),
                          ('hammer', 'none', Rn.choice([0, 5, 12, 20])), ('goto', Rn.choice(SPOTS_X), -140)])
    if MIX == 'run' and k < 0.5:
        return Rn.choice([('rjump', Rn.choice([0, 90, 180, 270]), Rn.choice([3, 5, 8, 12]), Rn.choice([10, 20, 30])),
                          ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z)), ('jog', Rn.choice([0, 90]), Rn.choice([4, 10]), 80)])
    if k < 0.25: return ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z))
    if k < 0.35: return ('walk', Rn.choice([0, 90, 180, 270]), Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80]))
    if k < 0.45: return ('jog', Rn.choice([0, 90]), Rn.choice([4, 10, 20]), Rn.choice([40, 80]))
    if k < 0.6: return ('hammer', Rn.choice(['back', 'front', 'left', 'right', 'none']), Rn.choice([5, 12, 20]))
    if k < 0.72: return ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25]))
    if k < 0.84: return ('njump', Rn.choice([10, 20, 30]))
    if k < 0.9: return ('mjump', Rn.choice([0, 90, 180, 270]), Rn.choice([10, 30]))
    return ('wait', Rn.choice([2, 5, 10, 20, 35]))

# MIX=grid: walk east n1 steps from ah22, then one landing/swing, then the walk under the block
GRIDLIST = []
for n1 in range(0, 25):
    for a in [('rjump', 90, 0, 10), ('rjump', 90, 0, 20), ('njump', 10), ('njump', 20),
              ('hammer', 'back', 0), ('hammer', 'none', 0)]:
        GRIDLIST.append([('walk', 90, n1), a])
    for x in (-185, -165, -145):
        GRIDLIST.append([('walk', 90, n1), ('goto', x, -140), ('hammer', 'none', 0)])
if os.environ.get('GRID') == 'wall':      # run to the back wall and swing at once, fine grid
    GRIDLIST = [[('walk', 90, n1), ('goto', x, -140), ('hammer', 'none', w)]
                for n1 in range(0, 25, 2) for x in range(-200, -120, 5) for w in (0,)]
    GRIDLIST += [[('walk', 90, n1), ('goto', x, -140), ('hammer', 'none', 0), ('hammer', 'none', 0)]
                 for n1 in range(0, 25, 4) for x in range(-200, -120, 10)]
if os.environ.get('GRID') == 'ev1':       # realise the apglib_eventplan.py hit: dust 27.., stop, dust 51.., landing ~66, jump ~69
    GRIDLIST = [[('wait', a), ('walk', 90, n1), ('wait', b), ('rjump', 90, n2, c)]
                for a in (23, 27, 31) for n1 in (12, 15) for b in (8, 12) for n2 in (0, 2, 4) for c in (8, 12)]
R = Rec()
fo = open(outp, 'a')
t_start = time.time()
import threading
def guarded(fn, timeout=60):
    """run fn in a thread; if the game freezes (h_step never returns: e.g. the menu drew a junk icon pointer),
    give up: the emulator cannot be recovered in this process"""
    out = {}
    th = threading.Thread(target=lambda: out.setdefault('r', fn()), daemon=True); th.start(); th.join(timeout)
    return out.get('r', 'FROZE') if not th.is_alive() else 'FROZE'

for n in range(int(os.environ.get('START_N', '0')), N):
    Rn.seed(seed * 100000 + n)           # per-run seed: a restart with START_N reproduces the same runs
    if MIX == 'grid':      # deterministic: GRIDLIST[n] (built below)
        if n >= len(GRIDLIST): break
        seq = GRIDLIST[n]
    elif MIX == 'ah':        # from ah22 (block 22 west end): walk east n steps, then 1-3 landing/hammer/wait/walk actions
        seq = [('walk', 90, Rn.randint(0, 20))] + [Rn.choice([
            ('rjump', 90, Rn.choice([0, 2, 4, 6, 8]), Rn.choice([10, 15, 20, 30])), ('njump', Rn.choice([10, 15, 20, 30])),
            ('hammer', Rn.choice(['back', 'none', 'right']), Rn.choice([0, 5, 12, 20])), ('wait', Rn.choice([2, 5, 10, 20])),
            ('walk', 90, Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80])), ('goto', Rn.choice(SPOTS_X), -140)])
            for i in range(Rn.randint(1, MAXA))]
    else:
        seq = [act() for i in range(Rn.randint(1, MAXA))]
    R.load(base)
    early = False
    def run_actions():
        for a in seq:
            p = R.player()
            if a[0] in ('njump', 'mjump', 'hop', 'rjump') and abs(p['x'] - TX) < 25 and abs(p['z'] - TZ) < 25: continue  # would hit the block
            do(R, a)
            if popup(R.e): return True
        return False
    early = guarded(run_actions, 120)
    if early == 'FROZE':
        rec = {'n': n, 'seed': seed, 'seq': seq, 'froze': 'during the actions'}
        print(n, 'game froze during the actions; restart with START_N=%d' % (n + 1), flush=True)
        fo.write(json.dumps(rec) + '\n'); fo.flush(); os._exit(3)
    if early:
        rec = {'n': n, 'seed': seed, 'seq': seq, 'early_hit': True}; fo.write(json.dumps(rec) + '\n'); fo.flush(); continue
    arrived = _goto(R, TX, TZ, maxf=150, tol=1.5)
    p = R.player()
    rec = {'n': n, 'seed': seed, 'seq': seq, 'T': R.nstep, 'pos': (round(p['x'], 2), round(p['y'], 2), round(p['z'], 2))}
    if p['y'] < 200 or not arrived:
        rec['bad'] = True; fo.write(json.dumps(rec) + '\n'); fo.flush(); continue
    T = R.nstep
    nodes = R.start_nodes.n
    if guarded(lambda: [R.step() for i in range(WMAX)], 120) == 'FROZE':   # stand still under the block (Goompa included)
        fo.write(json.dumps(dict(rec, froze='while waiting')) + '\n'); fo.flush(); os._exit(3)
    if popup(R.e): rec['bad'] = 'menu while waiting'; fo.write(json.dumps(rec) + '\n'); fo.flush(); continue
    hits, owners, fx3offs = [], {}, {}
    RP = Replayer(nodes, R.events, INIT)
    for J in range(T, T + WMAX):
        r = predict_from(RP.advance(J).snapshot(), J, J, sparkle_phase=SP)
        o = r.get('owner')
        key = '%X:%s+%X' % (r['menu'], o[1] if o else '?', r.get('off', 0))
        owners.setdefault(key, []).append(J - T)
        if is_bombette(r): hits.append(J - T)
        for off in r.get('fx3_offs', []): fx3offs.setdefault('%+X' % off, []).append(J - T)
    if os.environ.get('SAVECAP'):     # keep the capture (base heap + events through the waiting window) for what-ifs
        os.makedirs(os.environ['SAVECAP'], exist_ok=True)
        json.dump({'start_nodes': {hex(k): v for k, v in nodes.items()}, 'events': [
            {k: e[k] for k in ('pc', 'a0', 'a1', 'a2', 'caller', 'step', 'sim_ret') if k in e} for e in R.events],
            'T': T, 'WMAX': WMAX, 'seq': seq, 'inputs': R.inputs[:T], 'base': base},
            open(os.path.join(os.environ['SAVECAP'], 'cap%d_%d.json' % (seed, n)), 'w'))
    rec['pred'] = {k: [v[0], v[-1], len(v)] for k, v in owners.items()}
    rec['hits'] = hits
    rec['fx3_offs'] = {k: [v[0], v[-1], len(v)] for k, v in fx3offs.items()}
    if hits or (VERIFY and n % VERIFY == 0):
        rec['inputs'] = R.inputs[:T]
        W = hits[0] if hits else Rn.randrange(WMAX)
        r = predict_from(prepare(nodes, R.events, T + W, INIT), T + W, T + W, sparkle_phase=SP)
        inp = R.inputs[:T]
        R.load(base)
        for s_ in inp: R.step(*s_)
        for i in range(W): R.step()
        for i in range(6): R.step(A, 0, 0, 2)
        res = None
        def wait_menu():
            for f in range(400):
                pp = popup(R.e)
                if pp: return pp
                R.step(A if f % 8 == 0 else 0, 0, 0, 2)
            return None
        pp = guarded(wait_menu)
        if pp == 'FROZE':
            rec['verify'] = {'W': W, 'pred': describe(r), 'real': 'game froze (junk menu icon?)'}
            print(n, 'VERIFY W', W, describe(r), '| game froze; restart with START_N=%d' % (n + 1), flush=True)
            fo.write(json.dumps(rec) + '\n'); fo.flush(); os._exit(3)
        if pp:
            e = R.e
            res = dict(menu=pp, id=e.u32(pp + 0x108), en=e.u32(pp + 0x18C), icon0=e.u32(pp), desc0=e.u32(pp + 0x294))
        rec['verify'] = {'W': W, 'pred_menu': r['menu'], 'pred': describe(r), 'real': res,
                         'menu_ok': bool(res) and res['menu'] == r['menu'], 'id_ok': bool(res) and is_bombette(r) == (res['id'] == 3)}
        if not rec['verify']['menu_ok']:
            json.dump({'start_nodes': {hex(k): v for k, v in R.start_nodes.n.items()}, 'events': R.events, 'inputs': R.inputs,
                       'T': T + W, 'W': 0, 'seq': seq, 'result': res}, open('%s.mm%d_%d.json' % (outp, seed, n), 'w'))
        print(n, 'VERIFY W', W, describe(r), '| real', ('menu %08X id %X en %X' % (res['menu'], res['id'], res['en'])) if res else None,
              'OK' if rec['verify']['menu_ok'] else 'MISMATCH', flush=True)
    if hits: print(n, 'HITS', hits, seq, flush=True)
    fo.write(json.dumps(rec) + '\n'); fo.flush()
print('done', N, 'runs in %.0fs' % (time.time() - t_start), flush=True)
