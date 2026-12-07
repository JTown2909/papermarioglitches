"""Final Bowser phase 2 T1 -> T6 end to end: emulator renders -> the capture simulation -> the page (test_fb14_page.js),
and the page's beeped frames pressed in the emulator (JP; Glide64 on an X display).

From BUILD/t1_menu.st (route_build.py; DIAGNOSTIC: gRandSeed written there, setup only). Per turn t = 1..4:
  a. render: PRE idle frames in Mario's menu, Mario's action (Super Charge / the Jelly, confirm delay 0; the "+3" popup
     closed with A on confirm + K), the partner menu, its inputs up to the last A (Cloud Nine's target on Mario /
     Strategies -> Do Nothing), then WAIT idle frames on that screen;
  b. that render, after the turns already played, through t6_capsim.py and fed to the page in real time; the page's last
     plan for this turn gives the clock frame to confirm on (clock frame 0 = T1's Mario confirm);
  c. the confirm pressed on that frame in the emulator (and, from the same state, one frame early and late for the
     outcome table), Bowser's turn played to the next menu with no input (Cloud Nine: its three A presses);
then T5 (Peach Beam, A every 20 frames outside menus for the text) and the T6 Super Charge (its popup left alone),
rendered and fed after all of it: the page's T6 lock (narrowed by the carried stream) against the true seed.
Writes OUT/report.json (per turn: the plan, the confirm pressed, Bowser's attack and dodge value, miss at -1/0/+1; T6:
the lock, its time, the truth). Needs the page served at URLBASE (tot.html) with OUT under it.
Env (v87): GUARD=1 one A in Bowser's turn; TRUTH=1 the true seeds into the manifest (the page's fb14Truth trace);
KEEP=1 keeps renders / video / frames / states (deleted as the run goes by default).
Env: START=4 begins at the build's T4 menu; STOP_ON_HIT=1 stops after a turn where Bowser hit (the route is off then);
LATEMS (default 25) drops a picture later than that; WAIT frames on each lever screen (default 400).
Run from /tmp/claude-0/pm/bot1: DISPLAY=:93 M64P_GFX=... M64P_DATA=... PYTHONPATH=. python3 fb14_e2e.py BUILD SEEDHEX OUT URLBASE [TURNS=4] [T6=1]"""
import sys, os, json, subprocess, random, struct, shutil, glob
from PIL import ImageGrab
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from route import *
from route_build import TURNS

HERE = os.path.dirname(os.path.abspath(__file__)); RNG = os.path.dirname(HERE)
WAIT = int(os.environ.get('WAIT', '400'))
GUARD = os.environ.get('GUARD') == '1'      # v87: one A in Bowser's turn (confirm + 400 on T1, + 87 on T2-T4), as a guard


def ncap(n):
    """v87: the capture index (t6_capsim.py, 60 fps against 29.97 game fps) where game step n of a stretch first shows; the
    v86 2 n drifted by a frame every ~500"""
    c = max(0, int(n * 60 / 29.97 - 0.5) - 2)
    while int((c + 0.5) / 60 * 29.97) < n: c += 1
    return c


def grab(d, n):
    """v92: the screen grabbed in-process (PIL, 0.02 s a picture; ImageMagick's import took 0.23 s), the same pixels"""
    ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).save('%s/s%04d.png' % (d, n), compress_level=1)


class Seg:
    """a rendered stretch: its screenshots (shot i = after step i of the stretch) and the seed before each step"""
    def __init__(self, r, d):
        self.r, self.d, self.n, self.s0, self.bs = r, d, 0, [], []
        os.makedirs(d, exist_ok=True)

    def step(self, b=0, y=0, shot=True):
        self.s0.append(self.r.e.u32(SEED)); self.r.step(b, y); self.bs.append(bstate(self.r.e))
        if shot: grab(self.d, self.n)
        self.n += 1

    def load(self, path, shot=True):
        """a savestate, and the frame the emulator runs on loading it (route.Run.load steps once): that frame is the
        stretch's step 0, with its picture, so the video and the frame count have no gap where a stretch begins"""
        e = self.r.e; e.load(path); self.s0.append(e.u32(SEED)); e.step(0, 0, 0, 2); self.bs.append(bstate(e))
        if shot: grab(self.d, self.n)
        self.n += 1

    def idle(self, k, shot=True):
        for i in range(k): self.step(0, 0, shot)

    def seq(self, items, shot=True):
        for b, y, n in items:
            self.step(b, y, shot)
            for i in range(n - 1): self.step(0, 0, shot)


def capsim(d, n, out, seed):
    subprocess.run([sys.executable, os.path.join(HERE, 't6_capsim.py'), d, '0', str(n - 1), out, str(seed)], check=True, stdout=subprocess.DEVNULL)
    jd = out + '_j'; shutil.rmtree(jd, ignore_errors=True); os.makedirs(jd)
    subprocess.run(['ffmpeg', '-v', 'error', '-i', out + '.mkv', '-q:v', '3', '-start_number', '0', jd + '/f%05d.jpg'], check=True)
    if not os.environ.get('KEEP'):          # v87: /dev/shm filled up once (an OOM): the renders and the video go as soon as the jpgs are out
        shutil.rmtree(d, ignore_errors=True); os.remove(out + '.mkv')
    return sorted(os.listdir(jd))


def mario_items(t, spec=None):
    ma, mv, pa = spec or TURNS[t - 1]
    r = Run.__new__(Run)
    items = (r.moves(mv['wheel']) + [(A, 0, 20)] + r.moves(mv['sub']) + [(A, 0, 15)])
    return items, pa


# v155 FULL=1: the whole fight to Bowser down. T5 the Peach Beam (+ Do Nothing, no lever), T6 Charge + Do Nothing on the page's beep
# (Close Call), then T7 the Power Bounce on its beep; after a T6 hit (the Life Shroom) the backup: T7 Charge + Do Nothing on its beep
# (anything but the wave / the shield), T8 the Power Bounce. The menus remember the last choice (route_build.TURNS' moves).
FULL = os.environ.get('FULL') == '1'
def turn_spec(t, backup):
    if t <= 4: return TURNS[t - 1]
    if t == 5: return ('peach_beam', dict(wheel=2, sub=-1), 'do_nothing')
    if t == 6: return ('charge', dict(wheel=-2, sub=2), 'do_nothing')
    if t == 7 and backup: return ('charge', dict(wheel=0, sub=0), 'do_nothing')
    return ('power_bounce', dict(wheel=0, sub=1), None)


def play_pb(seg, shot, cap=1500):
    """the Power Bounce's target A, an A one frame before each landing (D + 44 + 27 k), on to the next menu or the battle's end"""
    seg.step(A, 0, shot); k0 = seg.n; n = 0
    while n < cap:
        kk = seg.n - k0
        if kk > 60 and bstate(seg.r.e) == 13: break
        if kk > 60 and seg.r.e.s16(GAME_MODE) != 8: break
        seg.step(A if kk >= 43 and (kk - 43) % 27 == 0 and kk < 43 + 27 * 14 else 0, 0, shot); n += 1


def bot_items(r, X, spec, pre):
    """v156: the menu moves that really do the turn's action from state X (after a Life Shroom revive the menus' remembered choices
    reset and the route's relative moves went to another action: no Charge on T2 / T4 / T6, no Jelly on T3). Tried on a copy, no
    shots: the route's moves first, then the wheel / submenu one or two either way; a Charge must add charges, the Jelly use one."""
    ma, mv, pa = spec
    if ma not in ('charge', 'jelly'): return mario_items(0, spec)[0], None
    cnt = lambda: [r.e.s16(PLAYER_DATA + 0x1B4 + 2 * i) for i in range(10)].count(162)
    tries = [(0, 0)] + [(dw, ds) for dw in (0, -1, 1, -2, 2) for ds in (0, -1, 1, -2, 2) if (dw, ds) != (0, 0)]
    for dw, ds in tries:
        sp = (ma, dict(wheel=mv['wheel'] + dw, sub=mv['sub'] + ds), pa)
        tmp = Seg(r, '/dev/shm/fb2r/fh'); tmp.load(X, False); c0 = r.e.s8(BSTATUS + 0x97); j0 = cnt()
        tmp.idle(pre, False); tmp.seq(mario_items(0, sp)[0], False); tmp.step(A, 0, False); n = 0
        while bstate(r.e) != 14 and n < 600: tmp.step(0, 0, False); n += 1
        okk = (r.e.s8(BSTATUS + 0x97) > c0) if ma == 'charge' else (cnt() < j0)
        if okk: return mario_items(0, sp)[0], (None if (dw, ds) == (0, 0) else dict(dw=dw, ds=ds))
    return mario_items(0, spec)[0], dict(failed=True)


SPINY = int(os.environ.get('SPINY_DMG', '2'))
def spiny_finish(r):
    """v180: the main T7 is Power Bounce then Lakilester's Spiny Flip (2): Bowser at 2 or less after the bounces is down on the turn"""
    bh = r.bowser_hp()
    return bh is not None and bh[0] <= SPINY


def bowser_down(r):
    """Bowser's HP at 0, or the battle over with Mario standing (a game over is not a win)"""
    bh = r.bowser_hp()
    return bh is not None and bh[0] <= 0     # (v156: a battle left otherwise - a game over - is not a win)


LIVE = os.environ.get('LIVE') == '1'; LIVE_CH = int(os.environ.get('LIVE_CH', '2'))
class LivePage:
    """v155 LIVE=1: one page (test_fb14_live.js) for the whole fight; res = everything it has said so far (t0, events, plans)"""
    def __init__(self, urlbase, M, logf):
        self.p = subprocess.Popen(['node', os.path.join(RNG, 'test_fb14_live.js'), urlbase], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=logf, text=True, env=dict(os.environ))
        self.res = dict(t0=None, events=[], plans=[], pageErrors=[]); self.sent = {}; self.cmd(dict(cmd='init', M=M))
    def cmd(self, c):
        self.p.stdin.write(json.dumps(c) + '\n'); self.p.stdin.flush(); a = json.loads(self.p.stdout.readline())
        R = self.res; R['t0'] = a.get('t0') or R['t0']; R['events'] += a.get('events', []); R['plans'] += a.get('plans', []); R['pageErrors'] += a.get('pageErrors', [])
        for k in ('i', 'step', 'fb14', 'fb2'): R[k] = a.get(k)
        return a
    def feed(self, fr):
        return self.cmd(dict(cmd='feed', frames=fr)) if fr else None
    def close(self):
        try: self.p.stdin.write(json.dumps(dict(cmd='quit')) + '\n'); self.p.stdin.flush(); self.p.wait(30)
        except Exception: self.p.kill()


SPREAD = os.environ.get('SPREAD') == '1'; _JR = [None]; _JC = {}
def jitter(info, key):
    """v254 (SPREAD=1): a console-like press error on every beeped press, drawn from a stream of its own (the fight's other draws
    unchanged): -2 3%, -1 20%, 0 54%, +1 20%, +2 3% (the runner's logged spread, sd ~0.7)"""
    if not SPREAD: return 0
    if key not in _JC:     # one draw per press (the runner functions are called again as the fight is fed: the same error each time)
        if _JR[0] is None: _JR[0] = random.Random(int(os.environ.get('SEEDHEX_J', '0'), 16) ^ 0x5bd1e995)
        u = _JR[0].random(); _JC[key] = -2 if u < 0.03 else -1 if u < 0.23 else 0 if u < 0.77 else 1 if u < 0.97 else 2
    info['jitter'] = _JC[key]; return _JC[key]


def fb2_press(res, nbefore, M, R0, G, t, GMS, kind):
    """v155: the runner on the T6 / backup T7 Do Nothing (fb2PlanP k: clock frame k of this turn's Charge, Mario's confirm M) or the
    T7 / T8 Power Bounce target A (fb2PlanT7 d: on the clock of the Charge turn before): follows the beeps as runner_press does"""
    t0 = res.get('t0') or 0
    step_of = lambda tt: ((tt - t0) * 60 / 1000 - nbefore + 2) * 29.97 / 60
    H = M + 1; Dl = H + int(round(DL * 29.97)); evs = res.get('events', [])
    # v253: the page's FB2 clock (T6 / backup T7 Do Nothing, T7 / T8 bounce) runs one frame ahead of the harness's Mario-confirm origin: with
    # the press exactly on the plan's frame the page read every T6 confirm 0.91-1.18 frames late (T2 / T4: 0.02-0.13), and b2000002's
    # T7 bounce pressed on the plan's frame was short while the frame before (the page's own frame) took Bowser down. FB2ORG (default 1)
    # moves the harness's origin onto the page's clock, so the runner presses the frame the page beeps
    org = (GMS.get(t) if kind == 'dn' else GMS.get(t - 1)) - G - int(os.environ.get('FB2ORG', '1'))
    key = 'k' if kind == 'dn' else 'd'; nm = 'fb2PlanP' if kind == 'dn' else 'fb2PlanT7'
    plans = sorted([dict(E=step_of(e['t']), T=org + e[key], p=e) for e in evs if e.get('ev') == nm and e.get(key) is not None and not e.get('none')], key=lambda x: x['E'])
    info = dict(hide=H, nplans=len(plans), plan_s=round((plans[0]['E'] - H) / 29.97, 2) if plans else None)
    plans = [x for x in plans if x['E'] >= H - (0 if kind == 'dn' else 9999) and x['T'] >= R0 + 1]      # (a beep before the screen is up cannot be pressed: the runner waits for the next)
    first = next((x for x in plans if x['E'] <= max(Dl, R0 + 1) and x['E'] < x['T']), None)
    if first:
        cur = first
        for x in plans:
            if x['E'] > cur['E'] and x['E'] < cur['T'] and x['E'] < x['T']: cur = x
        info.update(planned=True, p=cur['p'].get('p') if kind == 'dn' else cur['p'].get('p7', cur['p'].get('p6')), press_s=round((cur['T'] - H) / 29.97, 2))
        return int(cur['T']) + jitter(info, (kind, t)), info
    P = max(Dl if kind == 'dn' else R0 + 1 + WAIT // 2, R0 + 1); info.update(planned=False, press_s=round((P - H) / 29.97, 2)); return int(P), info


FAST = os.environ.get('FAST') == '1'      # v92: the "+3" popup closed at 78-86 (the earliest is 77): the partner's screen ~5.5 s after the hide
                                           # (faster menu inputs were eaten: the hand stayed on the first move)


def partner_items(pa):
    if pa == 'cloud_nine': return [(A, 0, 20), (0, DOWN, 10), (0, DOWN, 10), (A, 0, 15)]
    return [(0, UP, 10), (A, 0, 20), (0, DOWN, 10)]


AUTOG = {'on': False}      # v178 (harness): set per turn (T5 on): the runner guards Bowser's hit (an A 2 frames before Mario's HP changes)
AUTOG_D = int(os.environ.get('AUTOG_D', '2'))


def autoguard_k(seg, pa, cap=4000):
    """dry run from the state just after the confirm step: the first frame (after the confirm) where Mario's HP changes, else None;
    the emulator is put back (the guard press is chosen from it: the console runner guards each hit, "ナイス")"""
    e = seg.r.e; tmp = os.path.join(seg.d, '_ag.st'); e.save(tmp); hp0 = e.s8(PLAYER_DATA + 2); k = 0; h = None
    while k < cap:
        seg.r.step(0, 0); k += 1
        hpn = e.s8(PLAYER_DATA + 2)
        if hpn != hp0: h = k if hpn < hp0 else None; break
        if bstate(e) == 13 and k > 30: break
    e.load(tmp)
    return h


def play_after_confirm(seg, pa, shot, cap=4000, skip=None):
    """the confirm A, then (Cloud Nine) its three A presses, Bowser's turn to the next Mario menu. v101 skip: one A on the
    confirm + skip (steps after the confirm's own step), Cloud Nine's message skip (cn_skip.py: + 255 .. + 314 moves Bowser's AI)"""
    seg.step(A, 0, shot); k0 = seg.n
    sk = lambda k: skip is not None and k + 1 == skip
    if AUTOG['on'] and pa != 'cloud_nine':      # v178: the runner's guard on this Bowser turn's hit (the dry run's frame - AUTOG_D)
        h = autoguard_k(seg, pa, cap)
        if shot: print('guard: HP changes %s frames after the confirm' % h, flush=True)     # v181: T5's hit frame (Body Slam 82 / Claw 77 / Fire 70), for fb2T5Hit
        n = 0; gk = (h - AUTOG_D) if h is not None else None
        while bstate(seg.r.e) != 13 and n < cap:
            k = seg.n - k0; seg.step(A if (gk is not None and k + 1 == gk) else 0, 0, shot); n += 1
        return
    if pa == 'cloud_nine':
        for i in range(259):
            k = seg.n - k0; seg.step(A if k in (132, 152, 172) or (GUARD and k == 400) or sk(k) else 0, 0, shot)
    n = 0
    while (bstate(seg.r.e) != 13 or (skip is not None and seg.n - k0 < skip + 2)) and n < cap:
        k = seg.n - k0; seg.step(A if sk(k) or (GUARD and ((pa == 'cloud_nine' and k == 400) or (pa != 'cloud_nine' and k == 87))) else 0, 0, shot); n += 1


def wave_now(r):
    """v87: Bowser's TurnsSinceShockwave (actor + 0x88 + 8) is 0: the wave came this turn"""
    a = r.e.u32(BSTATUS + 0xE0); return bool(a) and r.e.s32(a + 0x88 + 8) == 0


def outcome(r):
    its = [r.e.s16(PLAYER_DATA + 0x1B4 + 2 * i) for i in range(10)]
    return dict(hp=r.e.s8(PLAYER_DATA + 2), ko=r.partner_ko(), charges=r.e.s8(BSTATUS + 0x97), menu=bstate(r.e) == 13, shroom=its.count(149), wave=wave_now(r))


def run_page(urlbase, out, manifest, tag):
    mf = os.path.join(out, 'manifest_%s.json' % tag); json.dump(manifest, open(mf, 'w'))
    p = subprocess.run(['node', os.path.join(RNG, 'test_fb14_page.js'), urlbase, mf], capture_output=True, text=True, env=dict(os.environ))
    line = [l for l in p.stdout.splitlines() if l.startswith('{')]
    res = json.loads(line[-1]) if line else dict(error=p.stderr[-2000:])
    json.dump(res, open(os.path.join(out, 'page_%s.json' % tag), 'w'))
    return res


# v92: the runner's timing (RUNNER=runner: the confirm on the beeps when the plan is up within DL seconds of the
# Charge's bar hide, else at DL unplanned; RUNNER=patient: up to 12 s for the beeps or a "No edge"). Console: the runner
# confirms 5.2-5.9 s after the hide when no beep comes (v91, clips A-D).
RUNNER = os.environ.get('RUNNER', '')
# v101 SKIP=1: T1's lever is the A that skips Cloud Nine's message (the page's default; SKIP=0 the v100 lever, the page set to
# "Confirm Cloud Nine on the beep"). The runner confirms Cloud Nine C9AT frames after its target shows (no beep for it), then
# skips the message on the page's skip beeps, or BLINDSKIP frames after the confirm with none (the box shows on + 255)
SKIP = os.environ.get('SKIP', '1') == '1'
C9AT = os.environ.get('C9AT', '15,45'); BLINDSKIP = int(os.environ.get('BLINDSKIP', '267'))


def skip_press(res, nbefore, c_step, GM1, G):
    """v101: the stretch step offset (from the Cloud Nine confirm step c_step) the runner skips on: the page's skip plan up at
    the press (made before its target; a later plan made before the target replaces it), else blind"""
    t0 = res.get('t0') or 0
    step_of = lambda tt: ((tt - t0) * 60 / 1000 - nbefore + 2) * 29.97 / 60
    plans = sorted([dict(E=step_of(p['t']), T=GM1 + p['target'] - G, p=p) for p in res.get('plans', []) if p.get('turn') == 1 and p.get('sk') and p.get('target') is not None], key=lambda x: x['E'])
    plans = [x for x in plans if x['E'] < x['T'] and x['E'] >= c_step]
    noedge = [step_of(e['t']) for e in res.get('events', []) if e.get('ev') == 'fb14NoEdge' and e.get('turn') == 1 and step_of(e['t']) >= c_step]
    info = dict(nplans=len(plans), plan_s=round((plans[0]['E'] - c_step) / 29.97, 2) if plans else None)
    if plans:
        cur = plans[0]
        for x in plans:
            if x['E'] > cur['E'] and x['E'] < cur['T']: cur = x
        if not [e for e in noedge if cur['E'] < e < cur['T']]:
            info.update(planned=True, pp=cur['p'].get('pp'), target=cur['p']['target'])
            return int(cur['T'] - c_step) + jitter(info, ('skip', GM1)), info
        info['cancelled'] = True
    info.update(planned=False)
    return BLINDSKIP, info
DL = float(os.environ.get('DL', '30' if RUNNER == 'patient' else '5.5'))     # v253: patient 30 s (12 before): the T6 / backup T7 Do Nothing may say "wait on the Strategies screen" up to 25 s after the lock
REACT = 15                                  # frames from a "No edge" on the screen to the runner's confirm (patient)


def runner_press(res, nbefore, M, R0, GM1, G, t, GMS=None):
    GMS = GMS or {}
    """the stretch step the runner confirms on, and why. Page times -> capture frames (60 fps from res t0, VCLOCK) ->
    the stretch's game steps (ncap's inverse); the hide = Mario's confirm step M + 1 (the HUD goes with the action)"""
    t0 = res.get('t0') or 0
    step_of = lambda tt: ((tt - t0) * 60 / 1000 - nbefore + 2) * 29.97 / 60
    H = M + 1; Dl = H + int(round(DL * 29.97))
    evs = res.get('events', [])
    # the plan's target frame on the page's clock: clock frame 0 is the Mario confirm of the turn whose lock started the clock
    # (T1's, or after a hit the next fresh lock's: fb14Lock M 0). (v92 first used the beep's time tPress: that is when to
    # press, ~2 frames ahead of the frame the confirm lands on, and pressed 2 frames early.)
    zero = [(e['t'], e.get('turn')) for e in evs if e.get('ev') == 'fb14Lock' and e.get('M') == 0]
    def origin(tp):
        z = [k for (tt, k) in zero if tt <= tp]
        return GMS.get(z[-1], GM1) if z else GM1
    plans = sorted([dict(E=step_of(p['t']), T=origin(p['t']) + p['target'] - G, p=p) for p in res.get('plans', []) if p.get('turn') == t and p.get('target') is not None], key=lambda x: x['E'])
    noedge = [step_of(e['t']) for e in evs if e.get('ev') == 'fb14NoEdge' and e.get('turn') == t]
    trig = [step_of(e['t']) for e in evs if e.get('ev') == 'chargeTrigger' and step_of(e['t']) >= 0]
    lock = [step_of(e['t']) for e in evs if e.get('ev') == 'chargeLock' and step_of(e['t']) >= 0]
    info = dict(hide=H, lock_s=round((lock[0] - H) / 29.97, 2) if lock else None, trig_s=round((trig[0] - H) / 29.97, 2) if trig else None,
                plan_s=round((plans[0]['E'] - H) / 29.97, 2) if plans else None, beep_s=round((plans[0]['T'] - H) / 29.97, 2) if plans else None,
                nplans=len(plans), noedge=len(noedge), noedge_s=round((noedge[0] - H) / 29.97, 2) if noedge else None)
    plans = [x for x in plans if x['E'] >= H]          # (a plan from before this turn's Charge is not this turn's beeps)
    # (the beeps followed when they start before the runner's own confirm time, or before the screen is up at all: T3's Jelly)
    first = next((x for x in plans if x['E'] <= max(Dl, R0 + 1) and x['E'] < x['T']), None)
    if first:
        # follow the beeps: the plan up at the press (a replan before the target moves it; a "No edge" after it cancels)
        cur = first
        for x in plans:
            if x['E'] > cur['E'] and x['E'] < cur['T'] and x['E'] < x['T']: cur = x
        cancel = [e for e in noedge if cur['E'] < e < cur['T']]
        if not cancel:
            info.update(planned=True, beep_before_dl=cur['T'] <= Dl, press_s=round((cur['T'] - H) / 29.97, 2))
            return cur['T'] + jitter(info, ('fb14', t, GM1)), info
        info['cancelled'] = True
    P = Dl
    if RUNNER == 'patient':
        ne = [e for e in noedge if e <= Dl]
        if ne: P = int(ne[0]) + REACT
    P = max(P, R0 + 1)
    info.update(planned=False, beep_before_dl=False, press_s=round((P - H) / 29.97, 2))
    return int(P), info


PLANCHECK = os.environ.get('PLANCHECK') == '1'


def plan_check(r, Y, res, nbefore, R0, GM1, G, GMS, t, pa, ok, dC=None):
    """v104 PLANCHECK=1 (diagnostic, the emulator's own outcome): every plan of turn t pressed on its own target frame from Y
    (no shots): did Bowser miss there? (the truth a plan's claim is about, whatever states it kept)"""
    evs = res.get('events', []); zero = [(e['t'], e.get('turn')) for e in evs if e.get('ev') == 'fb14Lock' and e.get('M') == 0]
    def origin(tp):
        z = [k for (tt, k) in zero if tt <= tp]
        return GMS.get(z[-1], GM1) if z else GM1
    out = []
    for p in res.get('plans', []):
        if p.get('turn') != t or p.get('target') is None: continue
        T = origin(p['t']) + p['target'] - G; row = dict(target=p['target'], pp=p.get('pp'), states=p.get('states'), doubt=p.get('doubt'), sk=bool(p.get('sk')))
        tmp = Seg(r, '/dev/shm/fb2r/fh'); tmp.load(Y, False)
        if p.get('sk'):
            if dC is None: continue
            k = int(T - (R0 + dC))
            if k < 255 or k > 314: row['out'] = 'window'; out.append(row); continue
            tmp.idle(dC - 1, False); play_after_confirm(tmp, 'cloud_nine', False, skip=k)
        else:
            d = int(T - R0 - 1)
            if d < 0 or d >= WAIT: row['out'] = 'window'; out.append(row); continue
            tmp.idle(d, False); play_after_confirm(tmp, pa, False)
        row['miss'] = ok(outcome(r)); out.append(row)
    return out


def find_hit(r, Y, d, pa, ok, maxk=40):
    """FORCE_HIT: the nearest confirm delay to d where Bowser hits (from Y, no shots); None if every one misses"""
    for k in range(1, maxk):
        for dd in (d + k, d - k):
            if dd < 0 or dd >= WAIT: continue
            tmp = Seg(r, '/dev/shm/fb2r/fh'); tmp.load(Y, False); tmp.idle(dd, False); play_after_confirm(tmp, pa, False)
            if not ok(outcome(r)): return dd
    return None


def find_hit_skip(r, Y, d, kS, ok, maxk=40):
    """v102 FORCE_HIT on T1's skip: the nearest skip offset to kS (Cloud Nine confirmed after d idle steps) where Bowser hits"""
    for k in range(1, maxk):
        for kk in (kS + k, kS - k):
            if kk < 255 or kk > 314: continue
            tmp = Seg(r, '/dev/shm/fb2r/fh'); tmp.load(Y, False); tmp.idle(d, False); play_after_confirm(tmp, 'cloud_nine', False, skip=kk)
            if not ok(outcome(r)): return kk
    return None


def black_frame(out, like):
    """one black picture the size of a capture frame (the screen between attempts: the HUD bar gone)"""
    f = os.path.join(out, 'black.jpg')
    if not os.path.exists(f): subprocess.run(['convert', like, '-fill', 'black', '-colorize', '100', f], check=True)
    return f


if __name__ == '__main__':
    build, seed, out, urlbase = sys.argv[1], int(sys.argv[2], 16), os.path.abspath(sys.argv[3]), sys.argv[4]
    os.environ.setdefault('SEEDHEX_J', sys.argv[2])     # v254: the press spread's own stream (SPREAD=1)
    turns = int(sys.argv[5]) if len(sys.argv) > 5 else 4; do_t6 = (sys.argv[6] if len(sys.argv) > 6 else '1') == '1'
    start = int(os.environ.get('START', '1'))      # START=4: from the build's T4 menu (the page starts on T4's step)
    SERVE = os.environ.get('SERVE_ROOT', os.path.dirname(out)); rel = os.path.relpath(out, SERVE)
    rng = random.Random(seed); os.makedirs(out, exist_ok=True)
    r = Run('e2e', log=False)
    r.load(build + '/t%d_menu.st' % start); r.seed(seed)            # DIAGNOSTIC: gRandSeed at that menu (setup only)
    # v180: Bowser's Phase 2 HP on the runner's route (README v161: 99 - Phase 1's 2 + 6 + 5 + 4 + 3 + 2 = 77; the build had 80, so the
    # main T7's 6 bounces (75) + Spiny Flip (2) were scored as short) - DIAGNOSTIC write at the menu
    if os.environ.get('BOWSER_HP', '77'): r.set_bowser_hp(int(os.environ.get('BOWSER_HP', '77')))
    # v155: SHROOMS=n: the route's Life Shrooms (the runner carries 3; the build has 1) - DIAGNOSTIC inventory write at the menu (no draw):
    # the Jelly (162) first, then n Life Shrooms (149)
    if os.environ.get('SHROOMS'):
        inv = [162] + [149] * int(os.environ['SHROOMS'])
        for i in range(10): r.e.w16(PLAYER_DATA + 0x1B4 + 2 * i, inv[i] if i < len(inv) else 0)
    X = os.path.join(out, 'x1.st'); r.e.save(X)
    report = dict(seed='%08x' % seed, runner=RUNNER or 'first-plan', dl=DL if RUNNER else None, turns=[]); frames = []; G = 0; GM1 = None; refM = refS = refB = None; truth = []   # truth: the seed before every global step
    # v92 retries: ATTEMPTS=n attempts; attempt a plays T1..ATT_TURNS[a] (default all), then a gap of GAP seconds (default
    # 40-80) with no HUD bar on the screen while the game runs on in the battle (the console's RNG runs on across a retry,
    # v91: 75-89 steps a second), then the phase-2 start state again with the seed the game had at the gap's end
    # (DIAGNOSTIC write: a savestate would reset the stream, the console does not). FORCE_HIT=a.t,...: on those turns the
    # confirm goes to the nearest frame where Bowser hits. FINAL=1: one more page run over everything (the last turn's
    # Bowser turn: the T4 hit's "Route off", the trackers' last word).
    ATT = int(os.environ.get('ATTEMPTS', '1')); ATT_TURNS = [int(x) for x in os.environ.get('ATT_TURNS', '').split(',') if x]
    FORCE = set(os.environ.get('FORCE_HIT', '').split(',')) - {''}
    MHP = int(os.environ.get('MARIO_HP', '5'))          # v86: the build's Mario HP (MARIO_HP=10: the runner's T1-T4, route_build.py)
    dead = False; zeros = []
    for att in range(1, ATT + 1):
      if att > 1:
        gap = float(os.environ.get('GAP', '0') or 0) or rng.uniform(40, 80); gN = int(gap * 29.97)
        r.load(X)
        for i in range(gN): r.step(0)
        sc = r.e.u32(SEED); r.load(build + '/t%d_menu.st' % start); r.seed(sc)   # DIAGNOSTIC: the stream continues (console retry)
        if os.environ.get('BOWSER_HP', '77'): r.set_bowser_hp(int(os.environ.get('BOWSER_HP', '77')))
        X = os.path.join(out, 'x1_a%d.st' % att); r.e.save(X)
        bf = black_frame(out, os.path.join(SERVE, frames[-1])); frames = frames + [os.path.relpath(bf, SERVE)] * int(gap * 60)
        G += gN + 1; GM1 = None; dead = False
        report.setdefault('gaps', []).append(dict(after_attempt=att - 1, s=round(gap, 1), steps=gN, seed='%08x' % sc))
      last = ATT_TURNS[att - 1] if att - 1 < len(ATT_TURNS) else turns
      if LIVE:
          LM = dict(step='charge' if start == 1 else 'lever', turn=start, lateMs=int(os.environ.get('LATEMS', '25')), fbc9='skip' if SKIP else 'bar')
          # v179: these renders read Lakilester's Strategies box closing 2.3 frames later than the console clips that set FB14_READX.S 3.4
          # (every fight: T2 +2.4, T4 +2.3, T6 +1.3 .. +3.2 on the exact press), which cost T6's carry into T7; READXS='' keeps the page's
          if os.environ.get('READXS', '1.1') != '': LM['readxS'] = float(os.environ.get('READXS', '1.1'))
          LP = LivePage(urlbase, LM, open(os.path.join(out, 'live_page.log'), 'a'))
      backup = False; won = None
      if FULL: last = 8
      for t in range(start, last + 1):
        if FULL and t == 8 and not backup: break
        spec = turn_spec(t, backup); ma = spec[0]
        AUTOG['on'] = GUARD and t >= 5 and os.environ.get('AUTOG', '1') == '1'
        items, pa = mario_items(t, spec)
        tg = 'a%dt%d' % (att, t)       # v92: per attempt (a retry's renders must not overwrite the earlier attempt's pictures)
        sa = Seg(r, os.path.join(out, tg + 'a')); sa.load(X)
        hp0 = r.e.s8(PLAYER_DATA + 2); sh0 = [r.e.s16(PLAYER_DATA + 0x1B4 + 2 * i) for i in range(10)].count(149)
        pre = rng.randint(40, 80)
        if os.environ.get('BOTCHECK', '1') == '1':
            items, botfix = bot_items(r, X, spec, pre)
            if botfix: print('T%d: the menu moves corrected %s' % (t, botfix), flush=True)
            sa = Seg(r, os.path.join(out, tg + 'a')); sa.load(X)
        else: botfix = None
        sa.idle(pre)
        sa.seq(items); M = sa.n
        if ma != 'power_bounce': sa.step(A)                         # Mario's confirm on step M of the stretch (the Power Bounce: the target A is the lever)
        if t == start: GM1 = G + M; GMS = {}
        GMS[t] = G + M                                          # (each turn's Mario confirm: a fresh lock's clock frame 0)
        K = (rng.randint(78, 86) if FAST else rng.randint(78, 100)) if ma == 'charge' else -1
        if ma == 'power_bounce': R0 = sa.n                         # (Y below holds step R0 - 1's end: the target screen up)
        else:
            cap0 = 3000 if ma == 'peach_beam' else 600
            while bstate(r.e) != 14 and sa.n - M < cap0: sa.step(A if (K >= 0 and sa.n - M == K) or (ma == 'peach_beam' and (sa.n - M) % 20 == 19 and bstate(r.e) not in (13, 14, 17)) else 0)
            sa.idle(20); sa.seq(partner_items(pa)); R0 = sa.n
        Y = os.path.join(out, 'y%d.st' % t); r.e.save(Y)
        skm = SKIP and pa == 'cloud_nine'
        if skm:       # v101: Cloud Nine at once (no beep for it), its message left up to its own close (+ 315) in this render
            lo, hi = [int(x) for x in C9AT.split(',')]; dC = rng.randint(lo, hi); sa.idle(dC); sa.step(A); kc = sa.n
            while sa.n - kc < 330: k = sa.n - kc; sa.step(A if k in (132, 152, 172) else 0)
        else: sa.idle(WAIT)
        if pa == 'cloud_nine' and refM is None: refM = ('a', t, R0 + 10)
        if pa != 'cloud_nine' and refS is None: refS = ('a', t, R0 + 10)
        # v179: the Power Bounce target screen (the page's jr_B: on console Time Out's own screen, targets.timeout): without it the
        # live page never saw T7 / T8's target screen (autoPlan), so the backup T8 never planned (b7000002)
        if ma == 'power_bounce' and refB is None: refB = ('a', t, R0 + 10)
        jpg = capsim(sa.d, sa.n, os.path.join(out, tg + 'a_cap'), seed + t + 100 * att)
        segA = ['%s/%sa_cap_j/%s' % (rel, tg, f) for f in jpg]
        man = dict(frames=frames + segA, step='charge' if start == 1 else 'lever', turn=start, lateMs=int(os.environ.get('LATEMS', '25')), fbc9='skip' if SKIP else 'bar')
        zeros = [z for z in zeros if z[0] < len(frames)] + [[len(frames) + ncap(M), G + M]]
        if os.environ.get('FADEB0') and start == 1:     # v144 (tests): Phase 2's fade-in as the build's battle start puts it
            man['fadeF'] = 13.5 - (int(os.environ['FADEB0']) + GM1)   # (FADEB0 = the battle frame of the build's global step 0; b10: 640)
        if os.environ.get('NOBROAD') == '1': man['noBroad'] = True      # v104: the page claims as v103 did (fb14Broad logged only)
        if os.environ.get('TRUTH'):          # v87 (diagnostic): the true seeds, for the page's fb14Truth trace only
            # v102: zeros = each turn's Mario confirm (capture index, global step): a fresh lock after a hit restarts the page's
            # clock on its own turn's confirm, so the truth offset follows it (v101's trace kept T1's: post-hit "no true state")
            man['truthSeeds'] = dict(off=-GM1, s=truth + sa.s0, zeros=zeros)
        # the reference screens: capture frames of those game frames (2 per game frame)
        for nm, ref in (('refM', refM), ('refS', refS), ('refB', refB)):
            if ref and ref[1] == t and ('ref_' + nm) not in report: man[nm] = len(frames) + ncap(ref[2])
            elif ref: man[nm] = report['ref_' + nm]
        for nm in ('refM', 'refS', 'refB'):
            if nm in man: report['ref_' + nm] = man[nm]
        ok = lambda o, tt: o['hp'] == hp0 and o['shroom'] == sh0 and o['menu'] and (tt != 4 or o['wave'])
        if FULL and t >= 5:      # v155: T5 any (alive); T6 the Close Call (no hit); backup T7 neither the wave (4 HP) nor the shield (no change); T7 / T8 Power Bounce: Bowser down
            ok = (lambda o, tt: o['menu']) if t == 5 else (lambda o, tt: o['hp'] == hp0 and o['shroom'] == sh0 and o['menu']) if (t == 6) else \
                 (lambda o, tt: o['menu'] and o['hp'] < hp0 and o['hp'] != 4 and o['shroom'] == sh0) if ma == 'charge' else (lambda o, tt: o.get('down', False))
        def decide(res):
            plans = [p for p in res.get('plans', []) if p.get('turn') == t and p.get('target') is not None]
            rinfo = None; skinfo = None; kS = None
            if FULL and t >= 5:
                if ma == 'peach_beam': d = WAIT // 2; blind = True; tgt = None
                else:
                    P, rinfo = fb2_press(res, len(frames), M, R0, G, t, GMS, 'dn' if ma == 'charge' else 'pb'); d = max(0, min(P - R0 - 1, WAIT - 1)); blind = not rinfo['planned']; tgt = G + P
            elif skm:
                kS, skinfo = skip_press(res, len(frames), R0 + dC, GM1, G); d = dC - 1; blind = not skinfo['planned']; tgt = skinfo.get('target')
            elif RUNNER:
                P, rinfo = runner_press(res, len(frames), M, R0, GM1, G, t, GMS); d = P - R0 - 1; tgt = (G + P) - GM1 if rinfo['planned'] else None
                blind = not rinfo['planned']
                d = max(0, min(d, WAIT - 1))
            else:
                tgt = plans[0]['target'] if plans else None      # the first beeps are the ones pressed
                zs = [e.get('turn') for e in res.get('events', []) if e.get('ev') == 'fb14Lock' and e.get('M') == 0 and plans and e['t'] <= plans[0]['t']]
                o1 = GMS.get(zs[-1], GM1) if zs else GM1         # v140: a fresh relock restarts the page's clock at that turn's Mario confirm
                d = (o1 + tgt) - (G + R0) - 1 if tgt is not None else None    # Y holds step R0 - 1's end: loading it runs step R0, then d idle steps, then the confirm
                blind = d is None or d < 0 or d >= WAIT
                if blind: d = WAIT // 2
            pstep = (R0 + dC + kS) if skm else (R0 + 1 + d)
            return plans, rinfo, skinfo, kS, d, blind, tgt, pstep
        if LIVE:      # v155: the live page: this turn's pictures fed as played, up to the runner's press (decided on what the page has shown so far)
            if t == start and os.environ.get('FADEB0') and start == 1: LP.cmd(dict(cmd='set', fadeF=13.5 - (int(os.environ['FADEB0']) + GM1)))
            for nm, ref in (('refM', refM), ('refS', refS), ('refB', refB)):
                if ref and ref[1] == t and ('ref_' + nm) in report and not LP.sent.get(nm): LP.cmd(dict(cmd='refs', **{nm: segA[ncap(ref[2])]})); LP.sent[nm] = True
            if os.environ.get('TRUTH'): z0 = [e.get('turn') for e in LP.res['events'] if e.get('ev') == 'fb14Lock' and e.get('M') == 0]; LP.cmd(dict(cmd='set', truthSeeds=dict(off=-(GMS.get(z0[-1], GM1) if z0 else GM1), off2=(-GMS[6] if 6 in GMS and t >= 6 and not backup else (-GMS[7] if 7 in GMS and backup and t >= 7 else None)), s=truth + sa.s0), skipCheck=t == 2))     # v182: off2 = the fb2 clock's frame 0 (T6's Mario confirm; the backup T7's)   # (diagnostic: fb14TruthPlan in the live page; the clock's zero: the last fresh M 0 lock's turn, so a relock within this turn is not followed)
            idx = 0; pst = None
            while True:
                lim = ncap(pst) if pst is not None else len(segA)
                n = min(len(segA), idx + LIVE_CH, max(lim, idx))
                if n > idx: LP.feed(segA[idx:n]); idx = n
                plans, rinfo, skinfo, kS, d, blind, tgt, pstep = decide(LP.res); pst = pstep
                if idx >= len(segA) or idx >= ncap(pstep): break
            if ncap(pstep) != idx:      # the press on the first step whose picture is not shown yet (a replan to a frame already shown: pressed now)
                st_ = R0 + 1
                while ncap(st_) < idx: st_ += 1
                if ncap(st_) > idx: LP.feed(segA[idx:ncap(st_)]); idx = ncap(st_)
                if skm: kS = st_ - R0 - dC
                else: d = st_ - R0 - 1
            res = LP.res; fedA = idx
        else:
            res = run_page(urlbase, out, man, 'a%dt%d' % (att, t))
            if os.environ.get('SAVERES') == '1': json.dump(res, open(os.path.join(out, 'res_a%dt%d.json' % (att, t)), 'w'))   # (diagnostic: every plan and event the page made)
            plans, rinfo, skinfo, kS, d, blind, tgt, pstep = decide(res)
        forced = None
        if '%d.%d' % (att, t) in FORCE and not skm:
            dh = find_hit(r, Y, d, pa, lambda o: ok(o, t))
            if dh is not None: forced = dict(d_was=d, d=dh); d = dh
        elif '%d.%d' % (att, t) in FORCE:        # v102: T1's skip moved to the nearest skip frame where Bowser hits
            kh = find_hit_skip(r, Y, d, kS, lambda o: ok(o, t))
            if kh is not None: forced = dict(k_was=kS, k=kh); kS = kh
        row = dict(attempt=att, turn=t, botfix=botfix, pre=pre, K=K, M=G + M, R0=G + R0, plan=plans[0] if plans else None, nplans=len(plans), confirm_global=G + R0 + 1 + d, blind=blind, runner=rinfo, forced=forced,
                   skip=dict(k=kS, global_=G + R0 + 1 + d + kS, info=skinfo) if skm else None,
                   page=dict(late=res.get('late'), fb14=res.get('fb14'), fb2=res.get('fb2'), errors=res.get('pageErrors'), panels=res.get('panels'), events=[e for e in res.get('events', []) if e.get('ev', '').startswith('fb14') or e.get('ev', '').startswith('fb2') or e.get('ev', '').startswith('charge') or e.get('ev', '').startswith('fbStream') or e.get('ev', '').startswith('bolt') or e.get('ev') == 'harnessMsg'][-80:]))
        if PLANCHECK: row['plancheck'] = plan_check(r, Y, res, len(frames), R0, GM1, G, GMS, t, pa, lambda o: ok(o, t), dC if skm else None)
        scan7 = os.environ.get('SCAN7') == '1' and FULL and t == 7 and ma != 'charge'     # v255: the main T7's Power Bounce, Bowser's HP after it on d-12..d+12
        if (((FULL and t >= 6) or os.environ.get('SCANALL') == '1') and ma == 'charge' and not skm and os.environ.get('SCAN6', '1') == '1') or scan7:     # v156: which Do Nothing frames around the press work (the truth for the page's T6 / backup T7 window)
            sc = {}; hp7 = {}
            for dd in range(max(0, d - 12), min(WAIT - 1, d + 12) + 1):
                tmp = Seg(r, os.path.join(out, 'tmp')); tmp.load(Y, False); tmp.idle(dd, False); play_after_confirm(tmp, pa, False); o7 = outcome(r); sc[dd - d] = 1 if ok(o7, t) else 0
                if scan7: bh7 = r.bowser_hp(); hp7[dd - d] = bh7[0] if bh7 else None
            row_scan = ''.join(str(sc[k]) for k in sorted(sc)); print('T%d scan d-12..d+12 (the press at d): %s' % (t, row_scan), flush=True)
            if scan7: print('T7 Bowser HP d-12..d+12: %s' % json.dumps(hp7), flush=True)
        else: row_scan = None
        # the neighbours: from Y, confirm at d - 1 and d + 1 (no shots)
        nb = {}
        for dd in (-1, 1):
            tmp = Seg(r, os.path.join(out, 'tmp')); tmp.load(Y, False)
            if skm: tmp.idle(d, False); play_after_confirm(tmp, pa, False, skip=kS + dd)     # v101: the skip one frame early / late
            elif ma == 'power_bounce': tmp.idle(d + dd, False); play_pb(tmp, False)
            else: tmp.idle(d + dd, False); play_after_confirm(tmp, pa, False)
            nb[dd] = outcome(r); nb[dd]['down'] = bowser_down(r) or (t == 7 and not backup and spiny_finish(r))
        sb = Seg(r, os.path.join(out, tg + 'b')); sb.load(Y, False); sb.idle(d, False); sb.n = 0
        if ma == 'power_bounce': play_pb(sb, True)
        else: play_after_confirm(sb, pa, True, skip=kS if skm else None)
        oc = outcome(r); oc['down'] = bowser_down(r) or (t == 7 and not backup and spiny_finish(r)); oc['bowser_hp'] = r.bowser_hp()
        nxt = os.path.join(out, 'x%d.st' % (t + 1)); r.e.save(nxt); X = nxt
        row.update(outcome=oc, minus1=nb[-1], plus1=nb[1], s0_rays0_true='%08x' % sa.s0[M + 13] if t != 3 else None)
        if row_scan is not None: row['scan'] = row_scan
        # v87: at 10 HP a hit kills Mario and the Life Shroom revives him to 10; v92: a miss keeps the HP and the Shrooms of
        # the turn's start (a revived Mario has none left); T4: the wave came
        row.update(miss=ok(oc, t), miss_m1=ok(nb[-1], t), miss_p1=ok(nb[1], t))
        errs = res.get('pageErrors') or []; nodec = [e for e in res.get('events', []) if e.get('ev') == 'fb14NoDecision']
        row.update(errors=len(errs), nodecision=len(nodec))
        print(json.dumps({k: v for k, v in row.items() if k not in ('page', 'plan')}), flush=True)
        report['turns'].append(row)
        # the actual stretch: segment a up to the confirm, then segment b
        endA = (t == last or not oc['menu']) and att == ATT and os.environ.get('FINAL') != '1'
        # v102: the attempt's last Bowser turn is never fed to the page (no later turn, no FINAL run): not rendered to video
        if endA and not os.environ.get('KEEP'): shutil.rmtree(sb.d, ignore_errors=True)
        jb = [] if endA else capsim(sb.d, sb.n, os.path.join(out, tg + 'b_cap'), seed + 10 + t + 100 * att)
        na = ncap(R0 + 1 + d)                                      # capture frames of a before the confirm's picture
        jb0 = 0
        if LIVE and skm and jb:      # v177 (harness): the page already saw a's Cloud Nine stretch up to the skip (b replays it from the confirm): not fed twice
            jb0 = max(0, min(len(jb), ncap(kS)))     # (b's step 0 is a's R0 + dC; the page saw a's pictures before step R0 + dC + kS: b from the one where its step kS shows)
        if LIVE: na = fedA; LP.feed(['%s/%sb_cap_j/%s' % (rel, tg, f) for f in jb[jb0:]])     # (the page saw a up to the press; then Bowser's turn)
        frames = frames + segA[:na] + ['%s/%sb_cap_j/%s' % (rel, tg, f) for f in jb[jb0:]]
        G += R0 + 1 + d + sb.n; truth += sa.s0[:R0] + sb.s0
        json.dump(dict(GM1=GM1, s0=['%08x' % x for x in truth]), open(os.path.join(out, 'truth.json'), 'w'))
        json.dump(report, open(os.path.join(out, 'report.json'), 'w'), indent=1)
        if FULL and t == 6 and not row['miss']: backup = True; print('T6: Close Call failed, the backup ending', flush=True)
        if FULL and oc.get('down'): won = t; report['won'] = t; print('Bowser down on T%d' % t, flush=True); json.dump(report, open(os.path.join(out, 'report.json'), 'w'), indent=1); break
        if FULL and ma == 'power_bounce': report['won'] = None; print('T%d: Bowser not down (Power Bounce short)' % t, flush=True); break
        if not oc['menu']: print(('T%d: no Mario menu after Bowser\'s turn (Mario down, or the shield\'s cutscene): the attempt ends' % t) if FULL and t >= 5 else 'Mario is down (no Life Shroom left): the attempt ends', flush=True); dead = True; break
        if not row['miss'] and os.environ.get('STOP_ON_HIT'): print('Bowser hit: the route is off (Peach heals Mario); stopping', flush=True); do_t6 = False; break
    if LIVE:
        LP.close(); json.dump(dict(t0=LP.res['t0'], events=LP.res['events'], plans=LP.res['plans'], errors=LP.res['pageErrors']), open(os.path.join(out, 'live_res.json'), 'w'))
    if os.environ.get('FINAL') == '1':
        res = run_page(urlbase, out, dict(frames=frames, step='charge' if start == 1 else 'lever', turn=start, lateMs=int(os.environ.get('LATEMS', '25')), refM=report.get('ref_refM'), refS=report.get('ref_refS'), waitMs=3000), 'final')
        report['final'] = dict(panels=res.get('panels'), errors=res.get('pageErrors'), step=res.get('step'),
                               events=[e for e in res.get('events', []) if e.get('ev') in ('fb14NewAttempt', 'fb14StepToT1', 'fb14StepByBurst', 'fb14StepByLock', 'fb14Hit', 'fb14HitCleared', 'fb14NoDecision', 'fb14NoEdge', 'fb14Plan', 'chargeLock', 'chargeNoLock', 'fb14Confirm', 'fb14Jelly', 'step', 'fbStreamNote', 'chargeStream')])
        print(json.dumps(dict(final_panels=res.get('panels'), errors=res.get('pageErrors'))), flush=True)
        json.dump(report, open(os.path.join(out, 'report.json'), 'w'), indent=1)
    if do_t6 and not FULL:
        # T5 and the T6 Charge up to just before the earliest popup A (+77): the frames are the same whatever K is
        s5 = Seg(r, os.path.join(out, 't56')); s5.load(X)
        s5.idle(rng.randint(40, 80)); s5.seq([(0, DOWN, 10)] * 2 + [(A, 0, 20)] + [(0, UP, 10)] + [(A, 0, 20)]); PB = s5.n; s5.step(A)
        n = 0
        while bstate(r.e) != 13 and n < 3000: s5.step(A if (n % 20 == 19 and bstate(r.e) not in (13, 14, 17)) else 0); n += 1
        hp5 = r.e.s8(PLAYER_DATA + 2)
        s5.idle(rng.randint(40, 90)); s5.seq([(0, UP, 10)] * 2 + [(A, 0, 20)] + [(0, DOWN, 10)] * 2 + [(A, 0, 15)]); M6 = s5.n; s5.step(A)
        s5.idle(76); Z = os.path.join(out, 'z6.st'); r.e.save(Z); nZ = s5.n          # Z holds step M6 + 76's end
        s5.idle(64)                                                                   # (pass 1: the popup closes by itself)
        j5 = capsim(s5.d, s5.n, os.path.join(out, 't56_cap'), seed + 56)
        lateMs = int(os.environ.get('LATEMS', '25'))
        man = dict(frames=frames + ['%s/t56_cap_j/%s' % (rel, f) for f in j5], step='charge' if start == 1 else 'lever', turn=start, lateMs=lateMs, refM=report.get('ref_refM'), refS=report.get('ref_refS'))
        res = run_page(urlbase, out, man, 't6')
        ev = lambda R, k: [e for e in R.get('events', []) if e.get('ev') == k]
        lock = ev(res, 'chargeLock'); planK = ev(res, 'fb2PlanK'); Kp = planK[0].get('k') if planK and planK[0].get('k') else None
        report['t6'] = dict(PB=G + PB, M6=G + M6, hp_after_t5=hp5, s0_rays0_true='%08x' % s5.s0[M6 + 13], lock=lock[-1] if lock else None,
                            narrow=ev(res, 'chargeNarrow'), t6cands=ev(res, 'fb14T6Cands'), peach=ev(res, 'fb14Peach'), planK=planK[:1], fb2=res.get('fb2'), errors=res.get('pageErrors'))
        x = s5.s0[PB]; k = 0
        while x != s5.s0[M6 + 13] and k < 20000: x = (x * 0x5D588B65 + 1) & 0xFFFFFFFF; k += 1
        report['t6'].update(steps_pb_to_rays0=k, frames_pb_to_rays0=M6 + 13 - PB)
        print(json.dumps(report['t6'])[:3000], flush=True)
        # pass 2: the popup A on the planned K (no plan: K = 100), Bowser's turn, the T7 Power Bounce target screen, a wait
        K = Kp if Kp is not None and 78 <= Kp <= 136 else 100
        s7 = Seg(r, os.path.join(out, 't67')); s7.load(Z, False); s7.n = 0              # the load runs step M6 + 77
        while 78 + s7.n < K: s7.step(0)                                                # steps M6 + 78 .. M6 + K - 1
        s7.step(A); n = 0                                                              # the popup A on M6 + K
        while not (n > 80 and bstate(r.e) == 13) and n < 1500: s7.step(0); n += 1
        hp6 = r.e.s8(PLAYER_DATA + 2); s7.idle(20)
        s7.seq([(A, 0, 20)] + [(0, DOWN, 10)] + [(A, 0, 15)]); R7 = s7.n; Y7 = os.path.join(out, 'y7.st'); r.e.save(Y7)
        s7.idle(WAIT)
        j7 = capsim(s7.d, s7.n, os.path.join(out, 't67_cap'), seed + 67)
        # the video: T5 / T6 to step M6 + 76 (its picture is shot M6 + 77), then pass 2 (its first shot is step M6 + 77's)
        f56 = ['%s/t56_cap_j/%s' % (rel, f) for f in j5][:ncap(nZ + 1)]
        man = dict(frames=frames + f56 + ['%s/t67_cap_j/%s' % (rel, f) for f in j7], step='charge' if start == 1 else 'lever', turn=start, lateMs=lateMs, refM=report.get('ref_refM'), refS=report.get('ref_refS'),
                   refB=len(frames) + len(f56) + ncap(R7 + 10))
        res = run_page(urlbase, out, man, 't7')
        planT7 = ev(res, 'fb2PlanT7'); d = planT7[0].get('d') if planT7 and planT7[0].get('d') is not None else None
        kSeen = ev(res, 'fb2K')
        # press: the page's d is confirm-relative (T6 confirm = step M6); Y7 holds the end of step M6 + 78 + R7 - 1
        out7 = {}
        for dd in ((-1, 0, 1) if d is not None else (None,)):
            r.e.load(Y7); r.e.step(0, 0, 0, 2); at = M6 + 79 + R7                       # the next step (the load ran M6 + 78 + R7)
            want = (d + dd) if d is not None else at + WAIT // 2 - M6
            while at < M6 + want: r.step(0); at += 1
            dc = at; r.step(A); at += 1
            for i in range(27 * 14 + 100):
                kk = at - dc; r.step(A if kk >= 44 and (kk - 44) % 27 == 0 else 0); at += 1
            bh = r.bowser_hp(); lost = 80 - (bh[0] if bh else 0); cum = [sum(max(1, 15 - j) for j in range(n2)) for n2 in range(1, 12)]
            out7[str(dd)] = dict(bowser_hp=bh, bounces=(next((n2 + 1 for n2, c in enumerate(cum) if c >= lost), None) if lost > 0 else 0) if lost < 84 else '7+ (dead)')
        report['t7'] = dict(K_pressed=K, K_planned=Kp, closecall=hp6 == 5, hp_after_t6=hp6, kSeen=kSeen[:1], planT7=planT7[:1], pressed=out7, fb2=res.get('fb2'), errors=res.get('pageErrors'), late=res.get('late'))
        print(json.dumps(report['t7'])[:3000], flush=True)
        truth += s5.s0; json.dump(dict(GM1=GM1, s0=['%08x' % x for x in truth]), open(os.path.join(out, 'truth.json'), 'w'))
    json.dump(report, open(os.path.join(out, 'report.json'), 'w'), indent=1)
    if not os.environ.get('KEEP'):          # v87: the capture frames too (only report / page / manifest json stay)
        for jd in ([] if os.environ.get('KEEPJ') else glob.glob(os.path.join(out, '*_cap_j'))): shutil.rmtree(jd, ignore_errors=True)     # v182: KEEPJ=1 keeps the pictures (the bolt reader's offline check)
        for x in glob.glob(os.path.join(out, '*.st')): os.remove(x)
