"""Final Bowser phase 1: carry a seed read from Bowser's shaking line (MSG_CH8_0082) to Mario's first menu.
Model (fitted from carry_log.py runs; everything is counted in game ticks = main-loop steps, one per frame in the field;
the battle load runs 0-5 ticks in some frames):
  tick t draws, in order: [shake block] [scripts / effects] [speech blips] [coin if due] [step]
  - shake: 2 per glyph drawn: growth while page 1 prints (from the read frame R = tick 0), 38 while held, the closing
    pattern from A1 (the A that closes page 1).
  - speech blips (rand_int(15)): page 1 from R, page 2 from A1, MSG_CH8_0083 from A2 (no early A: the page prints alone).
  - arena lightning (world): one rand(359) every 5 ticks (tick = PH5 mod 5) and bolt / RandInt(7) / bolt every 30
    (tick = PH30 mod 30), until A3 + CUT ticks.
  - battle: the stage's draws at fixed ticks from the menu tick TM (lightning, Bowser's RandInt(100)).
  - coin: rand_int(100) on its 24 / 48-tick schedule (shine >= 70), from the read's next-coin tick.
  - the battle loads on a 3-tick grid: TM - A3 is 109, 110 or 111 ticks (A3 mod 3 against a global phase), one VI frame
    holds several ticks during the load, so in frames the menu comes 1 earlier.
Inputs the page knows: the seed before the read frame's shake block (from the read), the next coin tick and PH5 / PH30
(from the read frames' extra draws), A1, A2, A3 (the box closes, in ticks from R) and the menu frame (ticks A3 -> TM).
usage: carry_fb1.py fit RUN.json [RUN.json ...] > spec.json ;  carry_fb1.py check spec.json RUN.json [...]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
MUL = 0x5D588B65
adv = lambda s: (s * MUL + 1) & 0xFFFFFFFF
SHAKE = {'8012ffd0', '8012fff0'}


def rint(s, mx):
    """rand_int(mx) as in 43F0.c: returns (seed after, value)"""
    if mx == 1:
        s, v = rint_i(s, 1000); return s, 1 if v >= 501 else 0
    if mx == 100:
        s, v = rint_i(s, 1009); return s, v // 10
    return rint_i(s, mx)


def rint_i(s, mx):
    d = 0xFFFFFFFF // (mx + 1) or 1
    while True:
        s = adv(s); v = s // d
        if v <= mx: return s, v


def ticks(run):
    """per tick: (row frame, [draws except step / coin], coin?) and tick index of each row's start"""
    R = [r for r in run['rows'] if r['f'] >= 0]
    T, start = [], {}
    cur, coin = [], False
    for r in R:
        start[r['f']] = len(T)
        for x in r['d']:
            if x[0] == 'step': T.append((r['f'], cur, coin)); cur, coin = [], False
            elif x[0] == 'coin': coin = True
            else: cur.append((x[0], x[1]))
    return R, T, start


def anchors(run):
    R, T, start = ticks(run)
    ws = {r['f']: r.get('ws') for r in R}; bb = {r['f']: r['b'] for r in R}
    # the tick that advances a waiting page: a new A press, or B held (B held skips the wait)
    A = [r['f'] for r in R if ws.get(r['f'] - 1) == 5 and ((r['b'] & 0x80 and not (bb.get(r['f'] - 1, 0) & 0x80)) or r['b'] & 0x40)]
    M = run['menu']
    return dict(R=0, A1=start[A[0]], A2=start[A[1]], A3=start[A[2]], TM=start[M]), R, T, start


def classify(x, t, an, ph):
    if x[0] in SHAKE: return 'shake'
    if 'lightning' in x[0] or (x[0].startswith('evt') and x[1] == 7):
        return 'world' if t < an['TM'] + ph['cut'] else 'battle'
    if x[0].startswith('msg_play_speech'): return 'speech'
    return 'battle'


def fit(paths):
    runs = [json.load(open(p)) for p in paths]
    spec = dict(shake=None, speech={}, battle={}, cut=None)
    # lightning phases: world single-bolt ticks before A3
    grow, close, full = {}, {}, 0
    sp = {'R': {}, 'A1': {}, 'A2': {}}; bat = {}
    for run in runs:
        an, R, T, start = anchors(run)
        wb = [t for t, (f, d, c) in enumerate(T) if t < an['A3'] and any('lightning' in x[0] for x in d)]
        p5 = wb[0] % 5; p30 = [t for t, (f, d, c) in enumerate(T) if t < an['A3'] and any(x[0].startswith('evt') and x[1] == 7 for x in d)][0] % 30
        run['_ph'] = dict(p5=p5, p30=p30)
    cut = -46                     # world lightning stops 46 ticks before the menu tick (measured: last world bolt -47..-51, battle's first -43)
    spec['cut'] = cut
    for run in runs:
        an, R, T, start = anchors(run); ph = dict(cut=cut)
        for t, (f, d, c) in enumerate(T):
            if t >= an['TM'] + 1: break
            ns = sum(1 for x in d if x[0] in SHAKE)
            if t < an['A1']:
                if ns != 38 and ns: grow[t] = ns
            elif ns or t < an['A1'] + 12: close[t - an['A1']] = ns
            nsp = sum(1 for x in d if x[0].startswith('msg_play_speech'))
            if nsp:
                k = 'R' if t < an['A1'] else ('A1' if t < an['A2'] else 'A2')
                sp[k][t - an[k]] = sp[k].get(t - an[k], set()) | {nsp}
            b = [x for x in d if classify(x, t, an, ph) == 'battle']
            if b: bat.setdefault(t - an['TM'], set()).add(json.dumps(sorted(b)))
    spec['shake'] = dict(full=38, grow={str(k): v for k, v in sorted(grow.items())}, close={str(k): v for k, v in sorted(close.items())})
    for k in sp:
        bad = {o: v for o, v in sp[k].items() if len(v) > 1}
        if bad: print('speech not fixed', k, bad, file=sys.stderr)
        spec['speech'][k] = {str(o): min(v) for o, v in sorted(sp[k].items())}
    bad = {o: v for o, v in bat.items() if len(v) > 1}
    if bad: print('battle not fixed', bad, file=sys.stderr)
    spec['battle'] = {str(o): json.loads(sorted(v)[0]) for o, v in sorted(bat.items())}
    return spec


def printing(presses, A1, A2, rom=None):
    """per-tick speech and shake counts from the printer simulator (quickprint.py): page 1 + 2 of MSG_CH8_0082 open
    printing at tick -1, MSG_CH8_0083 at A2 + 108. presses(t) -> (a_pressed, a_held, b_held)."""
    from quickprint import sim, msg_bytes
    rom = rom or open(os.environ.get('ROM', 'pm-jp.z64'), 'rb').read()
    s1 = sim(msg_bytes(rom, 0x130082), -1, presses, 3000); s2 = sim(msg_bytes(rom, 0x130083), A2 + 108, presses, 3000)
    speech = {t: v['print'] for t, v in list(s1.items()) + list(s2.items()) if v['print']}
    shake = {}
    for t in range(0, A1 + 8):
        if t <= A1: shake[t] = 2 * s1[t - 1]['shake'] if t - 1 in s1 else 0
        elif s1[t - 1]['cur'] - s1[A1]['cur'] < 15: shake[t] = 2 * s1[A1]['shake']   # the shaking line scrolls out of the clip after 15 px
        # (6 px a tick: 3 more ticks after the advance; 12 a tick when the scroll runs quickly: 2)
    return shake, speech


def carry(spec, s, nc, p5, p30, A1, A2, A3, TM, shake=None, speech=None, t0=0):
    """seed before the read frame's shake block s (tick 0), next coin tick nc, phases -> seed before the menu tick TM and
    the next coin tick relative to TM"""
    g = {int(k): v for k, v in spec['shake']['grow'].items()}; c = {int(k): v for k, v in spec['shake']['close'].items()}
    sp = {k: {int(o): n for o, n in v.items()} for k, v in spec['speech'].items()}
    bt = {int(o): v for o, v in spec['battle'].items()}
    an = dict(R=0, A1=A1, A2=A2)
    for t in range(t0, TM):
        n = g.get(t, spec['shake']['full']) if t < A1 else c.get(t - A1, 0)
        if shake is not None: n = shake.get(t, 0)
        for i in range(n): s = rint(s, 10000)[0]
        if t < TM + spec['cut']:
            if t % 30 == p30: s = rint(s, 359)[0]; s = rint(s, 7)[0]; s = rint(s, 359)[0]
            elif t % 5 == p5: s = rint(s, 359)[0]
        for x in bt.get(t - TM, []): s = rint(s, x[1])[0]
        k = 'R' if t < A1 else ('A1' if t < A2 else 'A2')
        for i in range(sp[k].get(t - an[k], 0) if speech is None else speech.get(t, 0)): s = rint(s, 15)[0]
        if t == nc:
            s, v = rint(s, 100); nc = t + (48 if v >= 70 else 24)
        s = rint(s, 1)[0]
    return s, nc - TM


if __name__ == '__main__':
    if sys.argv[1] == 'fit':
        print(json.dumps(fit(sys.argv[2:]), indent=1))
    else:
        spec = json.load(open(sys.argv[2])); ok = 0
        for p in [a for a in sys.argv[3:] if not a.startswith('--')]:
            run = json.load(open(p)); an, R, T, start = anchors(run)
            r0 = R[0]
            s0 = r0['s0']                     # seed before the read frame (its shake block is first)
            nc = next(t for t, (f, d, c) in enumerate(T) if c)
            wb = [t for t, (f, d, c) in enumerate(T) if t < an['A3'] and any('lightning' in x[0] for x in d)]
            p5 = wb[0] % 5; p30 = [t for t, (f, d, c) in enumerate(T) if t < an['A3'] and any(x[0].startswith('evt') and x[1] == 7 for x in d)][0] % 30
            ov = {}
            if '--sim' in sys.argv:             # printing from the printer simulator and the run's presses
                Pb = {r['f']: r['b'] for r in R}
                sh, sp = printing(lambda t: (bool(Pb.get(t, 0) & 0x80) and not (Pb.get(t - 1, 0) & 0x80), bool(Pb.get(t, 0) & 0x80),
                                             bool(Pb.get(t, 0) & 0x40)), an['A1'], an['A2'])
                ov = dict(shake=sh, speech=sp)
            if '--recon' in sys.argv:           # only what the capture shows: quick-print starts, A-held runs, page advances
                from quickprint import sim, msg_bytes, observable_inputs
                rom = open(os.environ.get('ROM', 'pm-jp.z64'), 'rb').read()
                Pb = {r['f']: r['b'] for r in R}
                full = lambda t: (bool(Pb.get(t, 0) & 0x80) and not (Pb.get(t - 1, 0) & 0x80), bool(Pb.get(t, 0) & 0x80), bool(Pb.get(t, 0) & 0x40))
                o1 = sim(msg_bytes(rom, 0x130082), -1, full, 3000); o2 = sim(msg_bytes(rom, 0x130083), an['A2'] + 108, full, 3000)
                rp = dict(observable_inputs(o1)); rp.update(observable_inputs(o2))
                sh, sp = printing(lambda t: rp.get(t, (False, False, False)), an['A1'], an['A2'])
                ov = dict(shake=sh, speech=sp)
            if '--observed' in sys.argv:        # per-tick shake / speech counts taken from the log (what the read and the page see)
                ov = dict(shake={t: sum(1 for x in d if x[0] in SHAKE) for t, (f, d, c) in enumerate(T)},
                          speech={t: sum(1 for x in d if x[0].startswith('msg_play')) for t, (f, d, c) in enumerate(T)})
            s, ncm = carry(spec, s0, nc, p5, p30, an['A1'], an['A2'], an['A3'], an['TM'], **ov)
            truth = [r for r in R if r['f'] == run['menu']][0]['s0']
            nct = next(t for t, (f, d, c) in enumerate(T) if c and t >= an['TM']) - an['TM']
            okk = s == truth and ncm == nct; ok += okk
            print(p, 'A', an['A1'], an['A2'], an['A3'], 'TM', an['TM'], 'carried %08x nc %d' % (s, ncm), 'truth %08x nc %d' % (truth, nct), 'OK' if okk else 'MISMATCH')
        print('exact', ok, 'of', len([a for a in sys.argv[3:] if not a.startswith('--')]))


def phases_from_gaps(s, t0, gaps, glyphs=19, A1=None):
    """the read's own extra draws -> (p5, p30, nc) candidates. s: seed before tick t0's shake block; gaps[i]: draws between
    the shake blocks of ticks t0+i and t0+i+1 (shake_search2's gap list): lightning + coin + step of tick t0+i (page fully
    printed: no speech). Coin values are simulated from s, so a shine moves the next coin draw 48 ticks on."""
    out = []
    for p5 in range(5):
        for p30 in range(p5, 30, 5):
            for nc0 in range(t0, t0 + 48):
                x, nc, ok = s, nc0, True
                for i, g in enumerate(gaps):
                    t = t0 + i
                    for k in range(2 * glyphs): x = rint(x, 10000)[0]
                    n = 1
                    if t % 30 == p30: x = rint(x, 359)[0]; x = rint(x, 7)[0]; x = rint(x, 359)[0]; n += 3
                    elif t % 5 == p5: x = rint(x, 359)[0]; n += 1
                    if t == nc:
                        x, v = rint(x, 100); nc = t + (48 if v >= 70 else 24); n += 1
                    x = rint(x, 1)[0]
                    if n != g: ok = False; break
                if ok: out.append((p5, p30, nc0))
    return out
