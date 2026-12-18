"""v317 DIAGNOSTIC end to end, Final Bowser (the runner's risky plan), as e2e_end.py: the emulator plays, the page module (e2e_page.js) plans.
fb1: from st/fp1.st (phase 1's first menu, Mario 1 HP, Parakarry): T1 Power Bounce on the beep; Parakarry's Shell Shot released on the beep
(Close Call); T2 Power Bounce on the beep. The lock: Hallway Bowser's carried as v316's (the anchor n0 draws back, the wide window) + the
battle's fade-in (the load frame of the state, LOAD, as its picture time). fb2: from B2/t6_menu.st (phase 2's T2 menu, Mario 1 HP): the
Charge (unplanned), the read as Any%'s reader hands it over (every phase pair with the true bolt pattern on the confirm + 13..60, the true
state at + 61), Parakarry's Shell Shot released on the beep, T3 Power Bounce on the beep. usage: e2e_fb.py fb1|fb2 N  env RS, JIT, IDLE1, LOAD"""
import sys, os, json, random, subprocess
MYDIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get('GLEND', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gl_end')))
from common_end import *
from cc_model import bolt_phases
K, N = sys.argv[1], int(sys.argv[2])
rng = random.Random(int(os.environ.get('RS', '1'))); JIT = float(os.environ.get('JIT', '0.3')); IDLE1 = float(os.environ.get('IDLE1', '20'))
FR = 1000 / (60000 / 1001 / 2); Tb = 100000.0; CC_RA = 0x80277518; LOAD = int(os.environ.get('LOAD', '-622'))
ST = {'fb1': H + 'st/fp1.st', 'fb2': os.environ.get('B2', H + 'b2') + '/t6_menu.st'}[K]
ROUTE = {'fb1': [('m', 'pb', True), ('p', 'shell', True), ('m', 'pb', True)], 'fb2': [('m', 'charge', False), ('p', 'shell', True), ('m', 'pb', True)]}[K]
P130, P220 = [78, 83, 113, 118], [18, 78, 88, 178]
nb = lambda f, a, b: (1 if (f + a) % 130 in P130 else 0) + (1 if (f + b) % 220 in P220 else 0)
def back(s): INV = pow(0x5D588B65, -1, 1 << 32); return ((s - 1) * INV) & 0xFFFFFFFF
node = subprocess.Popen(['node', os.path.join(MYDIR, 'js', 'e2e_page.js') if os.path.exists(os.path.join(MYDIR, 'js', 'e2e_page.js')) else os.path.join(MYDIR, 'e2e_page.js')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=open(os.environ.get('NODE_ERR', '/dev/null'), 'w'), text=True, bufsize=1)
def call(q): node.stdin.write(json.dumps(q) + '\n'); node.stdin.flush(); return json.loads(node.stdout.readline())
e = new_emu('e2efb'); res = []
for t in range(N):
    seed = rng.getrandbits(32)
    e.dbg_log(0); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
    out = dict(t=t, k=K, seed='%08x' % seed, turns=[])
    if K == 'fb1':
        Dg = rng.randrange(1500, 4000); n0 = Dg + Dg // 30 + rng.randrange(0, 3000); a = seed; [a := back(a) for i in range(n0)]
        call(dict(cmd='init', k='fb1', now=Tb, anchors=[a], anchorT=Tb - 1, anchorF=Tb + (3.4 + 3 - Dg) * FR, wide=True))
        call(dict(cmd='eval', code='GB.fb1.fadeT = %r; 0' % (Tb + (LOAD + 15 + 1 + 5.2) * FR))); out['n0'] = n0
    s = seed; f = 0; pend = []; evT = {}; cc_v = None; log = []; REPLAY = [False]; hyp_ready = None; cA = None
    HOLDS = [False]; REL = [None]
    def step(b=0, x=0, y=0):
        global f, s, cc_v
        if HOLDS[0] and not x and not y: x = -80     # Parakarry's stick held through every frame until the release
        s0 = s; e.step(b, x, y, 2); bs = bstate(e); vis = bs in (13, 14, 17) and not REPLAY[0]; d = []
        for c in e.dbg_events():
            mx = sval(c['a0']); s, v = rand_int(s, mx); d.append((c['ra'], mx, v))
            if c['ra'] == 0x80146d54 and vis:
                j = rng.uniform(-JIT, JIT); tt = Tb + (f + 1 + 5.2 + j) * FR; pend.append(dict(t=tt, b=tt - 5.2 * FR, draw=True, shine=None, c=0.9)); evT[round(tt, 3)] = f
                if v >= 70: j2 = rng.uniform(-JIT, JIT); t2 = Tb + (f + 24 + 1 + 5.2 + j2) * FR; pend.append(dict(t=t2, b=t2 - 5.2 * FR, draw=False, shine=None, c=0.9, vis_at=f + 24)); evT[round(t2, 3)] = f + 24
            if c['ra'] == CC_RA: cc_v = v
        log.append((f, s0, d)); f += 1
    def tick():
        now = Tb + (f + 1 + 5.2) * FR; ev = [x for x in pend if x['t'] <= now]
        for x in ev: pend.remove(x)
        ev = [{k_: v_ for k_, v_ in x.items() if k_ != 'vis_at'} for x in ev if not ('vis_at' in x and bstate(e) not in (13, 14, 17))]
        r = call(dict(cmd='tick', now=now, ev=ev))
        if r.get('err'): print(r['err'], flush=True); raise SystemExit
        if os.environ.get('DBGF') and r.get('logs'):
            with open(os.environ['DBGF'], 'a') as fh:
                for l in r['logs']: fh.write(json.dumps(dict(t=t, f=f, **l))[:300] + '\n')
        return r
    def st_t():
        step()
        if K == 'fb2' and cA is not None and hyp_ready is None and f >= cA + 150: give_read()
        return tick() if f % 3 == 0 else None
    def give_read():
        global hyp_ready
        L = {x[0]: x for x in log}; s61 = L[cA + 61][1]
        nc = next(x[0] for x in log if x[0] >= cA + 61 and any(c[0] == 0x80146d54 for c in x[2])) - (cA + 61)
        bf = [x[0] - cA for x in log if x[0] >= cA for c in x[2] if c[0] == 0xE00BC194]
        ph = bolt_phases([b for b in bf if b < 150], 150); assert ph, 'no phases'
        pat = [nb(n + 13, *ph[0]) for n in range(48)]; hyps = []
        for p2 in range(220):
            for p1 in range(p2 % 5, 130, 5):
                if all(nb(n + 13, p1, p2) == pat[n] for n in range(48)): hyps.append(dict(s=s61, nc=nc, ph=[(p1 + 61) % 130, (p2 + 61) % 220], w=1 if (p1 - p2) % 10 == 0 else 0.5, true=(p1, p2) == ph[0]))
        for dk in range(int(os.environ.get('DECOYS', '0'))):     # the real read's other kept seeds (fixtures/glpb_fb2_read.json: 55 pairs, 506 states): random states, each with a random pattern's phase pairs
            ds, dn = rng.getrandbits(32), rng.randrange(48); a2, b2 = rng.randrange(130), rng.randrange(220); a2 -= (a2 - b2) % 5; a2 %= 130
            pd = [nb(n + 13, a2, b2) for n in range(48)]
            for q2 in range(220):
                for q1 in range(q2 % 5, 130, 5):
                    if all(nb(n + 13, q1, q2) == pd[n] for n in range(48)): hyps.append(dict(s=ds, nc=dn, ph=[(q1 + 61) % 130, (q2 + 61) % 220], w=1 if (q1 - q2) % 10 == 0 else 0.5, true=False))
        out['hyps'] = len(hyps); out['ph'] = ph[0]
        call(dict(cmd='fb2set', now=Tb + (f + 1 + 5.2) * FR, c0=Tb + (cA + 1 + 5.2) * FR, hyps=[{k_: v_ for k_, v_ in h.items() if k_ != 'true'} for h in hyps]))
        hyp_ready = True
    def wait_menu(want):
        n = 0
        while bstate(e) != want and n < 3000:
            step(A if any(e.u8(0x80159C70 + i * 0x518 + 0x4B8) for i in range(3)) and f % 6 == 0 else 0); n += 1
            if f % 3 == 0: tick()
            if K == 'fb2' and cA is not None and hyp_ready is None and f >= cA + 150: give_read()
            if bstate(e) in (26, 27, 32): return False
        return bstate(e) == want
    for ti, (who, mk, planned) in enumerate(ROUTE):
        if not wait_menu(13 if who == 'm' else 14): out['end'] = 'no menu %d bs %d' % (ti, bstate(e)); break
        m0 = f; rec = dict(i=ti, mk=mk, menu=f)
        def nav():
            if mk == 'shell': step(A); [st_t() for i in range(20)]; step(0, 0, -80); [st_t() for i in range(12)]; step(A)
            elif mk == 'charge': step(0, 0, 80); [st_t() for i in range(10)]; step(0, 0, 80); [st_t() for i in range(10)]; step(A); [st_t() for i in range(20)]; step(0, 0, -80); [st_t() for i in range(10)]; step(0, 0, -80); [st_t() for i in range(10)]; step(A)
            else: step(A); [st_t() for i in range(20)]; step(0, 0, -80); [st_t() for i in range(12)]; step(A)
            n = 0
            while bstate(e) != 17 and n < 100: st_t(); n += 1
        fe = None
        if not planned:
            [st_t() for i in range(int((IDLE1 if ti == 0 else 2) * 30))]; nav(); [st_t() for i in range(5)]; fe = f
        else:
            [st_t() for i in range(20)]; nav(); hold = rng.randrange(30, 81); tgt = None
            while True:
                r = st_t()
                if r and r.get('plan') and r.get('tid') == {'fb1': ['T1', 'T1cc', 'T2'], 'fb2': [None, 'T2', 'T3']}[K][ti]:
                    P = r['plan']
                    if K == 'fb2': nf = cA + P['A']
                    else: f1 = evT.get(round(P['T0'], 3)); nf = P['A'] + f1 + 5 if f1 is not None else None
                    if nf is not None and ((fe is None and nf > f + 2) or (fe is not None and nf - f > 45)): fe = nf; rec.update(p=round(P['p'], 3), A=P['A'], need=P.get('need'), hp=P.get('hp'), top=r.get('top'), nH=r.get('nH'), win=r.get('win'), aimed=P.get('aimed'))
                if K == 'fb1' and fe is not None and 'truth' not in rec and r and r.get('g0') is not None and f1 is not None:     # DIAGNOSTIC: the truth among the page's states
                    g0e = r['g0'] + f1 + 5; L_ = {x[0]: x for x in log}
                    if g0e in L_:
                        ts = L_[g0e][1]; tn = next((x[0] for x in log if x[0] >= g0e and any(c[0] == 0x80146d54 for c in x[2])), None)
                        q = call(dict(cmd='eval', code='JSON.stringify(GB.fb1.S.map(o => [o.s >>> 0, o.nc, +o.w.toFixed(4), o.ph]))'))
                        S_ = json.loads(q['v']); hit = [x for x in S_ if x[0] == ts]
                        rec['truth'] = dict(nc=None if tn is None else tn - g0e, hits=hit[:3], top=S_[0][2] if S_ else None, n=len(S_))
                if K == 'fb1' and ti == 2 and fe is not None and 'anch' not in rec and REL[0]:     # DIAGNOSTIC: the T2 relock's anchors against the truth at the release
                    q = json.loads(call(dict(cmd='eval', code='JSON.stringify({a: GB.fb1.anchors.slice(0, 80), F: GB.fb1.anchorF, ax: GB.fb1.ax, win: GB.fb1.L && GB.fb1.L.win, best: GB.fb1.L && GB.fb1.L.best})'))['v'])
                    fr, sr = REL[0]; tr = {x[0]: x[1] for x in log}
                    if os.environ.get('LOGDUMP'): json.dump(dict(rel=REL[0], g0=r.get('g0'), T0f=evT.get(round(r['plan']['T0'], 3)) if r.get('plan') else None, log=[x for x in log if x[0] >= fr - 5], st=json.loads(call(dict(cmd='eval', code='JSON.stringify({S: GB.fb1.S.map(o => [o.s >>> 0, o.nc, o.w, o.ph]), aph: (GB.fb1.anchorPh || []).slice(0, 80), a: GB.fb1.anchors.slice(0, 80), w: (GB.fb1.anchorW || []).slice(0, 80), F: GB.fb1.anchorF, T0: GB.fb1.T0, g0: GB.fb1.L.g0, win: GB.fb1.L.win})'))['v'])), open(os.environ['LOGDUMP'], 'w'))
                    rec['anch'] = dict(at_rel=[k_ for k_ in (-1, 0, 1) if tr.get(fr + k_) in q['a']], n=len(q['a']), ax=q['ax'], win=q['win'], best=q['best'], cc_planned=out['turns'][1].get('A'), rel_e=out['turns'][1].get('e'))
                if r and not r.get('plan') and fe is not None and fe - f > 45 and tgt is None: fe = None     # the page took its beep back (a plan under its floor)
                if mk == 'shell' and fe is not None and tgt is None and f >= fe - hold - 1: tgt = f; step(A); step(); step(); HOLDS[0] = True     # Parakarry's target A, then the stick held
                if fe is not None and f >= fe - 1 and (mk != 'shell' or tgt is not None): break
                if f > m0 + 60 * 30: break
            if fe is None: rec['fail'] = 'no plan'; out['turns'].append(rec); out['end'] = 'no plan'; break
            e_ = rng.choice([-1, 0, 0, 1]); fe += e_; rec.update(e=e_, wait_s=round((fe - m0) / 30, 1))
            if mk == 'shell': rec['hold'] = fe - tgt
        if f > fe: rec['late'] = f - fe
        while f < fe: step()
        if mk == 'shell':
            HOLDS[0] = False; cc_v = None; s_rel = s; f_rel = f; step()          # the release
            n = 0
            while cc_v is None and n < 200: step(); n += 1
            if cc_v is not None: rec['cc'] = cc_v; rec['dodge'] = cc_v < 30
            REL[0] = (f_rel, s_rel)
            if cc_v is not None and not rec['dodge']: out['turns'].append(rec); out['end'] = 'hit'; break
        elif mk == 'charge':
            cA = f; step(A); rec['cA'] = cA
        else:
            hp0 = [x['hp'] for x in enemies(e)]; c = {'H0': 45, 'P': 27}; tmp = H + 'st/_efb_%d.st' % os.getpid(); e.save(tmp); e.save(tmp + 'b'); f_s, s_s = f, s; fb, sb = f, s; best = -1; REPLAY[0] = True; lg = len(log)
            for LD in (lambda k: 3 if k <= 3 else 2, lambda k: 2, lambda k: 3 if k <= 1 else 2):
                e.dbg_log(0); e.load(tmp); e.dbg_log(1); e.dbg_events(); f, s = f_s, s_s; del log[lg:]
                press = {f_s} | {f_s + c['H0'] - LD(k) + c['P'] * k for k in range(40)}; last = [x['hp'] for x in enemies(e)]; nh = 0
                for g in range(c['H0'] + c['P'] * 40):
                    step(A if f in press else 0); hp = [x['hp'] for x in enemies(e)]
                    if any(a_ > b_ for a_, b_ in zip(last, hp)): nh += 1
                    last = hp
                    if g > c['H0'] and bstate(e) not in (17, 18): break
                if nh > best: best = nh; e.save(tmp + 'b'); fb, sb = f, s; lgb = list(log[lg:])
            e.dbg_log(0); e.load(tmp + 'b'); e.dbg_log(1); e.dbg_events(); f, s = fb, sb; REPLAY[0] = False; del log[lg:]; log.extend(lgb)
            rec['hits'] = best; rec['bowser'] = [x['hp'] for x in enemies(e)]
        out['turns'].append(rec)
    res.append(out); print(json.dumps(out), flush=True)
    for fn in (H + 'st/_efb_%d.st' % os.getpid(), H + 'st/_efb_%d.stb' % os.getpid()):
        if os.path.exists(fn): os.remove(fn)
print('DONE', K, len(res), flush=True)
