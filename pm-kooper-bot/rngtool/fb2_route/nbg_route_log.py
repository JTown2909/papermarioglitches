"""v224: the runner's Normal Boots Goombario phase 2 (v223) played in the emulator (JP, debug core), for the T7 / T8 / T9 models.
Route: T1 Peach Beam; Charge (states/boss_2304_nbg_t2menu.st, nb_p2_state.py) / T2, T3 Super Charge; Goombario Charge (box left to run
out) / T4 Super Charge; Headbonk x2 / T5 Repel Gel; Do Nothing / T6 Jammin' Jelly; Do Nothing / T7, T8 Super Charge; Do Nothing / T9
Power Bounce. Bowser's turns are played as they come (Mario's KOs use the Life Shrooms: the game's own revive).

MODE=make SEEDHEX OUT.json: T2..T6 unlogged from the T2 menu (gRandSeed written once at the T2 menu: DIAGNOSTIC); at the T7 menu the
state is saved to states/nbg_t7_<seed>.st and Bowser's vars, enchanted flag, Mario's HP / charge, Bowser's HP and each turn's attack
(TurnsSince* resets) are printed. A Star Rod shield, Mario's game over or a stuck menu ends it (try another seed).
MODE=turn STATE SEEDHEX OUT.json: from a Mario menu state (T7 or T8), gRandSeed written (DIAGNOSTIC), the turn logged: PRE idle frames,
Mario's Super Charge (confirm = M), its "+3" popup closed with A on M + K (K < 0: left alone), Goombario's Do Nothing on GD frames
after his menu (G), Bowser's turn to the next Mario menu (saved to SAVE if set) or a game over. GUARD=1: A pressed on every frame from
the AI + GLO to the AI + GHI (env) - unused by default. Every rand_int (caller, max) per frame, the seed before it, battle state, HP.
MODE=pb STATE SEEDHEX OUT.json: the T9 Power Bounce from a Mario menu state: PRE frames, Jump -> Power Bounce, target A (= T), the action
command on each bounce's first window frame, to Bowser's turn.
Run from /tmp/claude-0/pm/bot1 with M64P_DBG=1 PYTHONPATH=.:  python3 nbg_route_log.py ...   (env PRE, K, GD, SAVE, ITEMS)"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
MODE = os.environ.get('MODE', 'make'); env = lambda k, d: int(os.environ.get(k, d))
if MODE == 'make': ST, seed, OUT = '/tmp/claude-0/pm/bot1/states/boss_2304_nbg_t2menu.st', int(sys.argv[1], 16), sys.argv[2]
else: ST, seed, OUT = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/nbrl%d' % os.getpid())
e.load(ST); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                                       # DIAGNOSTIC: chosen seed
if (MODE == 'make' and os.environ.get('ITEMS', '1') == '1') or (MODE != 'make' and os.environ.get('ITEMS') == '1'):                  # DIAGNOSTIC: the route's items (Repel Gel, Jelly, 3 Life Shrooms)
    for i, it in enumerate([0x97, 0xA2, 0x95, 0x95, 0x95] + [0] * 5): e.w16(PLAYER_DATA + 0x1B4 + 2 * i, it)
UP, DOWN = 70, -70
out = dict(mode=MODE, state=os.path.basename(ST), seed='%08x' % seed)
a = e.u32(BSTATUS + 0xE0)
LOG = MODE != 'make'
if LOG: e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; marks = {}
NAMES = {0x80146D54: 'coin', 0xE00BC194: 'bolt'}
def step(b=0, y=0):
    s0 = e.u32(SEED); e.step(b, 0, y, 2)
    if not LOG: return
    calls = []
    for v in e.dbg_events():
        if v['ra'] == 0x800269AC: continue
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        calls.append([NAMES.get(v['ra'], '%08x' % v['ra']), mx])
    log.append({'s0': '%08x' % s0, 'c': calls, 'bs': bstate(e), 'hp': e.s8(PLAYER_DATA + 2)})
def w(n, b=0, y=0):
    for i in range(n): step(b if i == 0 else 0, y if i == 0 else 0)
def until(sts, cap=3000):
    for f in range(cap):
        if bstate(e) in sts: return f
        step()
    raise RuntimeError('state %d' % bstate(e))
mv = lambda k: [w(10, 0, UP if k < 0 else DOWN) for i in range(abs(k))]
bvars = lambda: [e.s32(a + 0x88 + 4 * i) for i in range(8)]
def enchanted():
    part = e.u32(a + 0x1F4); return bool(e.u32(part + 0x7C) & 0x00080000)
def actor_st(ptr_off):
    p = e.u32(BSTATUS + ptr_off)
    return [e.s8(p + 0x216), e.s8(p + 0x217), e.s8(p + 0x218), e.s8(p + 0x219)] if p else None      # koStatus / koDuration / transparentStatus / transparentDuration
def info():
    return dict(mario_st=actor_st(0xD8), goomba_st=actor_st(0xDC), bvars=bvars(), ench=enchanted(), hp=e.s8(PLAYER_DATA + 2), fp=e.s8(PLAYER_DATA + 5), fpmax=e.s8(PLAYER_DATA + 6), charge=e.s8(BSTATUS + 0x97), bhp=e.s8(a + 0x1B8), bmax=e.s8(a + 0x1B9),
                items=[x for x in (e.u16(PLAYER_DATA + 0x1B4 + 2 * i) for i in range(10)) if x])
TMP = '/dev/shm/pmbot/nbrl%d_menu.st' % os.getpid()
LEARN = {'sc': 39, 'hb': 134}     # (Super Charge 39, Headbonk 134: emulator) move IDs learnt on their first (known-good) path: later turns must pick the same move
def want_of(k): return LEARN.get(k)
def pick(variants, want, label):
    """open a menu path: each variant (a list of (frames, button, stick)) from a saved state; the first whose target screen (state 17)
    shows the wanted move ID (gBattleStatus.selectedMoveID; None: any) is kept. Menu idle frames are not logged (LOG off meanwhile)."""
    global LOG
    lg = LOG; LOG = False; e.save(TMP)
    for vi, var in enumerate(variants):
        e.load(TMP)
        for n, b, y in var: w(n, b, y)
        ok = False
        for f in range(60):
            if bstate(e) == 17: ok = True; break
            step()
        mid = e.s16(BSTATUS + 0x17C)
        if ok and (want is None or (want(mid) if callable(want) else mid == want)): LOG = lg; return mid
    LOG = lg; raise RuntimeError('menu %s: no variant reached move %s' % (label, want))
def sc_variants():
    out = []
    for wh in (-2, 0, -1, -3, 1, 2):
        for sub in (2, 0, 1, -1, -2, 3):
            v = [(10, 0, UP if wh < 0 else DOWN)] * abs(wh) + [(20, A, 0)] + [(15, 0, DOWN if sub > 0 else UP)] * abs(sub) + [(15, A, 0)]
            out.append(v)
    return out
def super_charge(K):
    until([13]); w(env('PRE', 30))
    mid = pick(sc_variants(), want_of('sc'), 'Super Charge'); LEARN.setdefault('sc', mid); out.setdefault('moves', []).append(['sc', mid])
    marks.setdefault('M', []).append(len(log)); step(A)
    if K >= 0: w(K); marks.setdefault('K', []).append(len(log)); step(A)
    until([14, 20, 21])                       # Goombario's menu, or Bowser's turn when he is KO'd (after the wave: 3 turns)
    if bstate(e) == 14: w(10)
def item_first(item):                 # Jump -> Items (1 up), the given item, on Mario (moveArgument = its ID)
    until([13]); w(env('PRE', 30))
    vs = []
    for wh in (-1, 0, -2, 1, 2):
        for sub in (0, 1, 2, 3, -1, -2, 4):
            vs.append([(20, 0, UP if wh < 0 else DOWN)] * abs(wh) + [(25, A, 0)] + [(15, 0, DOWN if sub > 0 else UP)] * abs(sub) + [(25, A, 0)])
    global LOG
    lg = LOG; LOG = False; e.save(TMP)
    for v in vs:
        e.load(TMP)
        for n, b, y in v: w(n, b, y)
        for f in range(60):
            if bstate(e) == 17: break
            step()
        if bstate(e) == 17 and e.s16(BSTATUS + 0x17A) == item: break
    else: LOG = lg; raise RuntimeError('item %x not reached' % item)
    LOG = lg; w(10); out.setdefault('moves', []).append(['item', item])
    marks.setdefault('I', []).append(len(log)); step(A); until([14, 20, 21])
    if bstate(e) == 14: w(10)
def g_variants(base):
    return [[(25, A, 0)] + [(25, 0, DOWN if sub > 0 else UP)] * abs(sub) + [(10, A, 0)] for sub in base]
def g_open(kind):                     # Goombario's menu up to the lever (his confirm): Do Nothing in Strategies, or his move's target screen
    if kind == 'donothing': w(10, 0, UP); w(20, A); w(10, 0, DOWN); return None
    if kind == 'charge': mid = pick(g_variants((2, 0, 1, -1, -2, 3)), 135, 'Goombario Charge')
    else: mid = pick(g_variants((-2, 0, -1, -3, 1)), want_of('hb') or (lambda m: m not in (135, 0) and m < 135), 'Headbonk'); LEARN.setdefault('hb', mid)
    out.setdefault('moves', []).append([kind, mid]); return mid
def g_go(kind, GD):                   # the lever: GD frames, his confirm (G), then Headbonk's action commands
    w(GD); marks.setdefault('G', []).append(len(log)); step(A)
    if kind == 'donothing':
        w(3); mid = e.s16(BSTATUS + 0x17C)
        if want_of('dn') is not None and mid != want_of('dn'): raise RuntimeError('Do Nothing picked move %d' % mid)
        LEARN.setdefault('dn', mid)
    if kind == 'headbonk':
        armed = True
        for f in range(400):
            q = e.s8(BSTATUS + 0x81); pr = q == -1 and armed and f > 5
            if pr: armed = False
            if q != -1: armed = True
            step(A if pr else 0)
            if bstate(e) not in (17, 18, 19, 20, 21) and f > 30: break
def g_donothing(GD): g_open('donothing'); g_go('donothing', GD)
def guard_frame():                    # GUARD=1 (the runner guards each hit, "ナイス"): a dry run, the first frame whose step lowers Mario's HP, else None
    global LOG
    lg = LOG; LOG = False; tmp = '/dev/shm/pmbot/nbrl%d_ag.st' % os.getpid(); e.save(tmp); hp0 = e.s8(PLAYER_DATA + 2); h = None
    for f in range(1500):
        e.step(0, 0, 0, 2)
        hn = e.s8(PLAYER_DATA + 2)
        if hn != hp0: h = f if hn < hp0 else None; break
        if bstate(e) == 13 and f > 20: break
    e.load(tmp); e.dbg_events(); LOG = lg; return h      # (the dry run's rand_int events drained: they are not the logged frame's)
def bowser_turn():                    # to the next Mario menu (13) or a game over; A every 25 frames late on for texts; GUARD=1: one A GUARD_D (2) frames before the hit
    v0 = bvars(); g = guard_frame() if os.environ.get('GUARD') == '1' else None
    if g is not None: g -= env('GUARD_D', 2); marks.setdefault('guard', []).append(len(log) + g); out['guard_at'] = g
    for f in range(5000):
        if bstate(e) == 13 and f > 20: break
        if e.s16(GAME_MODE) != GM0: raise RuntimeError('game over (mode %d)' % e.s16(GAME_MODE))
        step(A if (f > 1500 and f % 25 == 0) or f == g else 0)
    else: raise RuntimeError('stuck')
    v1 = bvars(); atk = 'starrod' if enchanted() and not v0_ench[0] else 'wave' if v1[2] == 0 else 'slam' if v1[5] == 0 else 'claw' if v1[4] == 0 else 'recover' if v1[6] == 0 else 'other'
    return atk
v0_ench = [enchanted()]; GM0 = e.s16(GAME_MODE)
try:
    if MODE == 'make':
        turns = []
        for t, (mario, gmove) in enumerate([('sc', 'charge'), ('sc', 'charge'), ('sc', 'headbonk'), (0x97, 'donothing'), (0xA2, 'donothing')], start=2):
            e.w8(PLAYER_DATA + 5, 10)                                       # DIAGNOSTIC: FP refilled (no draw depends on it; the state's 10 max FP runs dry by T4)
            print('T%d start' % t, info(), bstate(e), file=sys.stderr, flush=True)
            if os.environ.get('SCAN'): print('  scan', [(hex(o), hex(e.u16(PLAYER_DATA + o))) for o in range(0, 0x500, 2) if e.u16(PLAYER_DATA + o) in (0x93, 0x95, 0xa3, 0x97, 0xa2)], file=sys.stderr, flush=True)
            MN = '/dev/shm/pmbot/nbrl%d_turn.st' % os.getpid(); until([13]); e.save(MN)
            wantwave = os.environ.get('WAVE', '') == str(t)
            for GD in range(30, 30 + 7 * 40, 7):      # the runner's manipulation: Mario's action delayed GD frames until Bowser does not shield
                e.load(MN); os.environ['PRE'] = str(GD)
                if GD == 30 and str(t) in os.environ.get('SAVET', '').split(','):     # the turn's menu state (T5 / T6 logs; copied once loaded: a second save straight after the first is lost)
                    import shutil; shutil.copyfile(MN, '/tmp/claude-0/pm/bot1/states/nbg_t%d_%08x_w%s.st' % (t, seed, os.environ.get('WAVE', '0') or '0'))
                try:
                    (super_charge(90) if mario == 'sc' else item_first(mario))
                    if bstate(e) == 14: g_open(gmove); g_go(gmove, 20)
                    v0_ench = [enchanted()]; atk = bowser_turn()
                except RuntimeError as ex:
                    if 'Do Nothing picked' in str(ex) or 'menu' in str(ex) or 'not reached' in str(ex): raise
                    continue
                if atk not in ('starrod', 'recover') and (atk == 'wave') == wantwave: break
            else: raise RuntimeError('T%d: no timing without the shield%s' % (t, ' / with the wave' if wantwave else ''))
            turns.append(dict(t=t, atk=atk, GD=GD, **info()))
            print('  T%d: %s (GD %d)' % (t, atk, GD), file=sys.stderr, flush=True)
        out['turns'] = turns; until([13])
        p = '/tmp/claude-0/pm/bot1/states/nbg_t7_%08x_w%s.st' % (seed, os.environ.get('WAVE', '0')); e.save(p); out['saved'] = p; out['t7'] = info()
    elif MODE == 'turn':
        if os.environ.get('HP'): e.w8(PLAYER_DATA + 2, env('HP', 10))       # DIAGNOSTIC: Mario's HP at the menu (1: after the wave / a dodge; 10: after a revive)
        e.w8(PLAYER_DATA + 5, 10)                                           # DIAGNOSTIC: FP refilled
        out['pre'] = info()
        if os.environ.get('ITEM'): item_first(int(os.environ['ITEM'], 16))     # T5 Repel Gel (97) / T6 Jammin' Jelly (a2): its target A = marks I
        else: super_charge(env('K', 90))
        out['goomba_up'] = bstate(e) == 14
        if out['goomba_up']: g_open('donothing'); g_go('donothing', env('GD', 20))
        v0_ench = [enchanted()]
        out['atk'] = bowser_turn(); out['post'] = info(); marks['end'] = len(log)
        if os.environ.get('SAVE'): until([13]); e.save(os.environ['SAVE']); out['saved'] = os.environ['SAVE']
    elif MODE == 'pb':
        out['pre'] = info(); until([13]); w(env('PRE', 30))
        w(25, A); until([17, 16, 15], cap=80) if False else None
        raise RuntimeError('pb mode: see nbg_pb_log.py')
except Exception as ex: out['error'] = str(ex)
out.update(marks=marks, log=log, end=info())
json.dump(out, open(OUT, 'w'))
print(json.dumps({k: out[k] for k in out if k not in ('log',)}))
