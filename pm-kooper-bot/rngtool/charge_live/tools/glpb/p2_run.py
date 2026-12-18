"""DIAGNOSTIC v317: Final Bowser phase 2 on the runner's risky plan from st/fp2.st (Mario 10/10, P-Up D-Down, Parakarry Super, Bowser HP
BHP): T1 Peach Beam; Shell Shot (stick held HOLD frames) - Bowser's T1 (guard: GUARD=fire|all|none - A 2 frames before the hit, by
the attack seen in the AI draws); T2 Charge; Shell Shot - Bowser's T2; T3 Power Bounce (A + 45 + 27k presses); Shell Shot.
Logs every draw (frame, caller, max, value), the levers (target As, releases, the box-closing As), HPs. usage: p2_run.py SEEDHEX OUT.json"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'fb2_route'))
from route import *
sys.path.insert(0, '/tmp/claude-0/pm/bot1'); from rngsim import rand_int
seed = int(sys.argv[1], 16); OUT = sys.argv[2]; HOLD = int(os.environ.get('HOLD', '30')); GUARD = os.environ.get('GUARD', 'fire')
ST = os.environ.get('ST', os.environ.get('GLPB_OUT', '.') + '/st/fp2.st')
r = Run('p2r', log=True); r.load(ST); r.seed(seed)
if os.environ.get('BHP'): r.set_bowser_hp(int(os.environ['BHP']))
e = r.e; marks = []; evs = []; DIAG99 = [False]
PR, WS, PSZ = 0x80159C70, 0x4B8, 0x518
def msg(): return any(e.u8(PR + i * PSZ + WS) for i in range(3))
def stepx(b=0, x=0, y=0):
    s0 = e.u32(SEED); e.step(b, x, y, 2); d = []
    for c in e.dbg_events(): d.append((NAMES.get(c['ra'], '%08x' % c['ra']), c['a0'] if c['a0'] < 0x80000000 else c['a0'] - (1 << 32)))
    r.rows.append(dict(f=r.f, b=b, y=y, bs=bstate(e), s0=s0, s1=e.u32(SEED), d=d, mhp=e.s8(PLAYER_DATA + 2))); r.f += 1
def mark(k): marks.append((k, r.f))
def shell():
    r.wait_state((14,), cap=4000)
    mark('pmenu'); r.idle(20); r.seq([(A, 0, 20), (0, DOWN, 12), (A, 0, 15)]); r.wait_state((17,), cap=80, adv_text=False); r.idle(5); mark('tA'); r.step(A)
    n = 0
    while n < 40: stepx(); n += 1     # the reticle starts
    for i in range(HOLD): stepx(0, -80, 0)
    mark('rel'); stepx()
def enemy_turn():
    # Bowser's turn to the next Mario menu: A every 25 frames on his texts (a close is a lever: logged); the guard on its hit
    n = 0; ai = None; atk = None; gf = None
    while bstate(e) != 13 and n < 4000:
        b = 0
        if msg() and n % 25 == 24: b = A; mark('boxA')
        if gf is not None and r.f in gf: b = A
        stepx(b); n += 1
        if DIAG99[0] and bstate(e) in (5, 6, 7): e.w8(PLAYER_DATA + 2, 1); DIAG99[0] = False     # DIAGNOSTIC: 1 HP back before the turn ends
        d = r.rows[-1]['d']
        if ai is None and any(z[0] == 'evt' and z[1] == 80 for z in d):
            ai = r.f - 1; vals = []; s = r.rows[-1]['s0']
            for z in d:
                s, v = rand_int(s, z[1]); vals.append((z[0], z[1], v))
            ev = [v for v in vals if v[0] == 'evt']; i80 = [k for k, v in enumerate(ev) if v[1] == 80][0]
            atk = 'slam' if ev[i80][2] < 20 else ('claw' if len(ev) > i80 + 1 and ev[i80 + 1][2] < 20 else 'fire')
            mark('ai_' + atk); G = os.environ.get('GUARD', 'fire')
            if os.environ.get('DIAGT2') and sum(1 for m in marks if m[0].startswith('ai_')) == 2: e.w8(PLAYER_DATA + 2, 99); DIAG99[0] = True     # DIAGNOSTIC: survive T2
            off = {'fire': int(os.environ.get('GF', '62')), 'claw': int(os.environ.get('GC', '70')), 'slam': int(os.environ.get('GS', '69'))}[atk]
            if G == 'all' or (G == 'fire' and atk == 'fire') or (G == 'fc' and atk in ('fire', 'claw')): gf = {ai + off, ai + off + 1}
        if bstate(e) in (26, 27, 32): break
    return bstate(e)
mark('m1'); r.peach_beam(0); shell(); st1 = enemy_turn(); mark('m2')
if os.environ.get('SAVE_T2') and st1 == 13:
    os.makedirs(os.environ['SAVE_T2'], exist_ok=True); r.idle(10); e.save(os.environ['SAVE_T2'] + '/t6_menu.st'); print('saved T2 menu', flush=True); sys.exit(0)
hp1 = (e.s8(PLAYER_DATA + 2), r.bowser_hp())
if st1 == 13:
    r.idle(20); r.charge(0, wheel=-2, sub=2) if False else None
    # the Charge: Jump list, 2 down, the target (Mario), A
    r.seq(r.moves(-2) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); r.wait_state((17,), cap=80, adv_text=False); r.idle(5); mark('cA'); r.step(A)
    shell(); st2 = enemy_turn(); mark('m3')
    if os.environ.get('DIAGT2') and st2 == 13: r.idle(5); e.save(os.environ['DIAGT2'])     # DIAGNOSTIC: Mario back to 1 HP; the T3 menu saved
else: st2 = None
res = dict(seed='%08x' % seed, marks=marks, hp_after_t1=hp1, st1=st1, st2=st2, mhp=e.s8(PLAYER_DATA + 2), bowser=r.bowser_hp(), jc=e.s8(BSTATUS + 0x97),
           rows=[dict(f=x['f'], bs=x['bs'], s0=x['s0'], mhp=x.get('mhp'), d=[z for z in x['d'] if z[0] != 'step']) for x in r.rows])
if st2 == 13:
    r.idle(20); r.seq([(A, 0, 20)] + r.moves(-1) + [(A, 0, 15)]); r.wait_state((17,), cap=80, adv_text=False); r.idle(5); f0 = r.f; mark('pbA'); r.step(A)
    hits = 0; last = r.bowser_hp()[0]
    for g in range(45 + 27 * 12):
        k = (r.f - f0 - 45 + 3) // 27; p = (r.f - f0 - 45 + 3) % 27 == 0 and r.f - f0 > 40
        stepx(A if p else 0); h = r.bowser_hp()[0]
        if h < last: hits += 1
        last = h
        if g > 50 and bstate(e) not in (17, 18): break
    res['t3hits'] = hits; res['bowser_after_t3'] = r.bowser_hp()
json.dump(res, open(OUT, 'w'))
print('seed %08x' % seed, 'T1 ->', hp1, 'st', st1, '| after T2: mario', res['mhp'], 'bowser', res['bowser'], 'jc', res['jc'], '| T3 hits', res.get('t3hits'), res.get('bowser_after_t3'), flush=True)
