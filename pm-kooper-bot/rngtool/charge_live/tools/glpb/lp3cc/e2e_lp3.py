"""v325 (Lava Piranha's Triple Close Call): a copy of e2e_end.py for the lp fight from lpi0 / lpb0 (Mario's T1 menu, 1 HP, Close Call):
T1 Power Bounce first on the page's beep, then the partner's Do Nothing on the page's Triple Close Call beep; every roll logged.
usage: lp3cc/e2e_lp3.py watt|bow N [LEAD_S]  env as e2e_end.py (the line anchor: a random stream place n0 < 20000 back, window [0, 20000]).
--- e2e_end.py's notes:
v316 DIAGNOSTIC end to end: the emulator plays a fight from its first menu (seed written at frame 0) while the page module (js/e2e_page.js:
glpb_live.js in a vm) gets the coin's spin starts of the visible menus (bs 13 / 14 / 17) on a page clock; the runner waits LEAD seconds in
each unplanned menu, then on a planned turn presses the final A on the page's planned frame (+ the press spread e) - the bounce turn's
action command on every landing (the best of 3 schemes, replayed from a save). Logs per turn: the plan (p), the outcome (hits / the roll).
usage: e2e_end.py jr|hw N [LEAD_S,...]  env RS, JIT, IDLE1 (s in the first menu), DBG (the page log, jsonl), TRACE (init + every tick: test_v316 2b)
(states: gl_end/mkend.py jr0 = PUD=1 MAXHP=10 mkend.py 0207 jr0 10 9; hw0 = PUD=1 MAXHP=10 mkend.py 2302 hw0 1 9; GLPB_OUT their folder)"""
import sys, os, json, random, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'gl_end'))
from common_end import *
K, N = sys.argv[1], int(sys.argv[2]); LEADS = [float(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '3').split(',')]
rng = random.Random(int(os.environ.get('RS', '1'))); JIT = float(os.environ.get('JIT', '0.3')); IDLE1 = float(os.environ.get('IDLE1', '20'))
FR = 1000 / (60000 / 1001 / 2); Tb = 100000.0; CC_RA = 0x80277518
ST = {'watt': H + 'st/lpi0.st', 'bow': H + 'st/lpb0.st'}[K]
# the runner's turns: (who, macro kind, planned?)
ROUTE = [('m', 'pb', True), ('p', 'nothing', True)]
CFG = {0: dict(H0=47, P=39)}
def back(s): INV = pow(0x5D588B65, -1, 1 << 32); return ((s - 1) * INV) & 0xFFFFFFFF
node = subprocess.Popen(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e_page.js')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)
def call(q): node.stdin.write(json.dumps(q) + '\n'); node.stdin.flush(); return json.loads(node.stdout.readline())
e = new_emu('e2eend')
res = []
for t in range(N):
    seed = rng.getrandbits(32); LEAD = LEADS[t % len(LEADS)]
    e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    n0 = rng.randrange(200, 15000); a = seed; [a := back(a) for i in range(n0)]; q = dict(cmd='init', k='lp', now=Tb, anchors=[a], anchorT=Tb - 1)
    call(q); call(dict(cmd='eval', code="GB.lp.lp3 = true; GB_ROUTE = '%s'; ''" % ('risky' if K == 'bow' else 'normal'))); trace = dict(init=q, ticks=[], plans=[])
    s = seed; f = 0; evs = []; pend = []; turn = 0; phase = 'wait'; menu_f = None; plan = None; out = dict(t=t, seed='%08x' % seed, n0=n0, lead=LEAD, turns=[]); dead = False; cc_v = None
    REPLAY = [False]; CCS = []; COINF = []
    evT = {}     # event time -> emulator frame (the stretch's T0 -> f1)
    def step(b=0, x=0, y=0):
        global f, s, cc_v
        e.step(b, x, y, 2); bs = bstate(e); vis = bs in (13, 14, 17) and not REPLAY[0]
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx)
            if c['ra'] == 0x80146d54 and vis:
                j = rng.uniform(-JIT, JIT); tt = Tb + (f + 1 + 5.2 + j) * FR; pend.append(dict(t=tt, b=tt - 5.2 * FR, draw=True, shine=None, c=0.9)); evT[round(tt, 3)] = f
                if v >= 70: j2 = rng.uniform(-JIT, JIT); t2 = Tb + (f + 24 + 1 + 5.2 + j2) * FR; pend.append(dict(t=t2, b=t2 - 5.2 * FR, draw=False, shine=None, c=0.9, vis_at=f + 24)); evT[round(t2, 3)] = f + 24
            if c['ra'] == CC_RA: cc_v = v; CCS.append(v)
            if c['ra'] == 0x80146d54: COINF.append(f)
        f += 1
    def tick():
        now = Tb + (f + 1 + 5.2) * FR; ev = [x for x in pend if x['t'] <= now]
        for x in ev: pend.remove(x)
        if any('vis_at' in x and bstate(e) not in (13, 14, 17) for x in ev): ev = [x for x in ev if not ('vis_at' in x and bstate(e) not in (13, 14, 17))]
        ev = [{k_: v_ for k_, v_ in x.items() if k_ != 'vis_at'} for x in ev]
        trace['ticks'].append([round(now, 3), ev]); r = call(dict(cmd='tick', now=now, ev=ev))
        if r.get('plan') and (not trace['plans'] or trace['plans'][-1]['A'] != r['plan']['A'] or trace['plans'][-1]['tid'] != r['tid']): trace['plans'].append(dict(r['plan'], tid=r['tid'], now=now))
        if os.environ.get('DBG') and r.get('logs'):
            with open(os.environ['DBG'], 'a') as fh:
                for l in r['logs']: fh.write(json.dumps(dict(t=t, f=f, **l))[:400] + '\n')
        return r
    def wait_menu(want):
        n = 0
        while not (bstate(e) == want) and n < 3000:
            step(A if any(e.u8(0x80159C70 + i * 0x518 + 0x4B8) for i in range(3)) and f % 6 == 0 else 0); n += 1
            if f % 3 == 0: tick()
            if bstate(e) in (26, 27, 32): return False
        return bstate(e) == want
    for ti, (who, mk, planned) in enumerate(ROUTE):
        if not wait_menu(13 if who == 'm' else 14): out['end'] = 'no menu %d bs %d' % (ti, bstate(e)); break
        m0 = f; rec = dict(i=ti, who=who, mk=mk, menu=f)
        def st_t():
            step()
            return tick() if f % 3 == 0 else None
        def nav():     # to the confirm's screen: Do Nothing highlighted / the target screen
            if mk == 'nothing':
                step(0, -80, 0); [st_t() for i in range(15)]; step(A); [st_t() for i in range(15)]; step(0, 0, -80); [st_t() for i in range(15)]
            else:
                step(A); [st_t() for i in range(15)]
                if mk == 'charge': step(0, 0, -80); [st_t() for i in range(10)]
                step(0, 0, -80); [st_t() for i in range(10)]; step(A); n = 0
                while bstate(e) != 17 and n < 100: st_t(); n += 1
        fe = None
        if not planned:
            W = int((IDLE1 if ti == 0 else LEAD) * 30)
            while f < m0 + W: st_t()
            nav(); fe = f + 5
        else:
            [st_t() for i in range(20)]; nav(); navd = True; P = None     # the runner waits on the confirm's screen (Do Nothing highlighted / the target screen)
            while True:
                r = st_t()
                if r and r.get('err'): print(r['err']); raise SystemExit
                if r and r.get('plan'):
                    P = r['plan']; f1 = evT.get(round(P['T0'], 3)); nf = P['A'] + f1 + 5 if f1 is not None else None
                    if nf is not None and ((fe is None and nf > f + 2) or (fe is not None and nf - f > 45)): fe = nf; rec.update(p=round(P['p'], 3), A=P['A'], top=r.get('top'), nS=r.get('nS'), win=r.get('win'), aimed=P.get('aimed'))
                if r and not r.get('plan') and fe is not None and fe - f > 45: fe = None     # the page took its beep back (v316: a Close Call under 70 %)
                if fe is not None and f >= fe - 1: break
                if f > m0 + 60 * 30: break
            if fe is None or not navd: rec['fail'] = 'no plan'; out['turns'].append(rec); out['end'] = 'no plan'; break
            e_ = rng.choice([-1, 0, 0, 1]); fe += e_; rec.update(e=e_, wait_s=round((fe - m0) / 30, 1))
        if f > fe: rec['late'] = f - fe
        while f < fe: step()
        if mk == 'nothing':
            sK = e.u32(SEED); fK = f; cc_v = None; step(A)
            if planned:
                n = 0
                while cc_v is None and n < 120: step(); n += 1
                n = 0
                while n < 400 and len(CCS) < 3 and not (CCS and CCS[-1] >= 30): step(); n += 1
                rec['cc'] = list(CCS); rec['dodge'] = len(CCS) == 3 and CCS[-1] < 30
                nx = [g for g in COINF if g >= fK]; rec['sK'] = '%08x' % sK; rec['ncK'] = nx[0] - fK if nx else None     # the true state at the A's frame (model check)
                out['turns'].append(rec); out['end'] = 'triple' if rec['dodge'] else 'hit'; break
        else:
            if mk == 'pb':
                c = CFG[ti]; tmp = H + 'st/_e2e_%d.st' % os.getpid(); e.save(tmp); e.save(tmp + 'b'); f_s, s_s = f, s; fb, sb = f, s; best = 0; REPLAY[0] = True
                for LD in (lambda k: 3 if k <= 3 else 2, lambda k: 2, lambda k: 3 if k <= 1 else 2):
                    e.dbg_log(0); e.load(tmp); e.step(0, 0, 0, 2) if False else None; e.dbg_log(1); e.dbg_events(); f, s = f_s, s_s
                    press = {f_s} | {f_s + c['H0'] - LD(k) + c['P'] * k for k in range(40)}; last = [x['hp'] for x in enemies(e)]; nh = 0
                    for g in range(c['H0'] + c['P'] * 40):
                        step(A if f in press else 0); hp = [x['hp'] for x in enemies(e)]
                        if any(a_ > b_ for a_, b_ in zip(last, hp)): nh += 1
                        last = hp
                        if g > c['H0'] and bstate(e) not in (17, 18): break
                    if nh > best: best = nh; e.save(tmp + 'b'); fb, sb = f, s
                rec['hits'] = best; e.dbg_log(0); e.load(tmp + 'b'); e.dbg_log(1); e.dbg_events(); f, s = fb, sb; REPLAY[0] = False
                # the page's clock skips the replays: frames since the save already counted (f restored to the best run's)
            else:
                step(A)
        out['turns'].append(rec)
    res.append(out); print(json.dumps(out), flush=True)
    if os.environ.get('TRACE'):
        with open(os.environ['TRACE'], 'a') as fh: fh.write(json.dumps(dict(out=out, trace=trace)) + '\n')
    for fn in (H + 'st/_e2e_%d.st' % os.getpid(), H + 'st/_e2e_%d.stb' % os.getpid()):
        if os.path.exists(fn): os.remove(fn)
print('DONE', K, len(res), flush=True)
