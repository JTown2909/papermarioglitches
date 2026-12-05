"""kzn_11 runner: load the entry state, set the RNG seed, play an input program, watch for Lava Bubble contact
(battle), fire bar hits, lava, and the exit. Programs are lists of (frames, buttons, stick_x, stick_y)."""
import os, sys, math
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *

SEED = 0x800743F0
STATE = os.environ.get('KZN11_STATE', '/tmp/claude-0/pm/bot1/states/kzn11_e0_speedy.st')
ROM = '/tmp/claude-0/pm/bot1/pm-jp.z64'
A_BTN, B_BTN, Z_BTN, CD_BTN = 0x80, 0x40, 0x20, 0x400

def make_emu(tag):
    return Emu(ROM, '/dev/shm/kzn11/' + tag)

def bubbles(e):
    out = {}
    for n in npcs(e):
        if n['id'] in (100, 101):
            out[n['id']] = n
    return out

def run(e, prog, seed=None, pre=0, log=None, maxf=1200, stop_x=None):
    """pre: idle frames (no input) before the program, to shift the run's timing against the room's clock.
    returns dict(result=exit|battle|fire|lava|timeout, f=frames from load, chase=first frame a bubble chased)"""
    e.load(STATE)
    if seed is not None:
        e.w32(SEED, seed & 0xFFFFFFFF)
    f = 0; chase = None; area0 = where(e)[:2]
    steps = [(pre, 0, 0, 0)] + list(prog) + [(maxf, 0, 80, 0)]
    for n, b, x, y in steps:
        for _ in range(n):
            e.step(b, x, y, 2); f += 1
            m = e.s16(GAME_MODE)
            if m == GM_CHANGE_MAP or where(e)[:2] != area0:
                return dict(result='exit', f=f, chase=chase)
            if m != GM_WORLD:
                return dict(result='battle', f=f, chase=chase)
            a = e.s8(PLAYER + PS_ACTION)
            if a == 0x15: return dict(result='fire', f=f, chase=chase)
            if a == 0x17: return dict(result='lava', f=f, chase=chase)
            if chase is None:
                for i, bn in bubbles(e).items():
                    if bn['speed'] > 2: chase = (f, i)
            if log is not None:
                p = player(e); log.append((f, round(p['x'], 1), round(p['y'], 1), round(p['z'], 1), a,
                    {i: (round(bn['x']), round(bn['z']), round(bn['speed'], 1)) for i, bn in bubbles(e).items()}))
            if stop_x is not None and player(e)['x'] >= stop_x:
                return dict(result='reached', f=f, chase=chase)
            if f >= maxf: return dict(result='timeout', f=f, chase=chase)
    return dict(result='timeout', f=f, chase=chase)

def run_route(e, route, seed=None, pre=0, log=None, maxf=1500, mount_at=1, tol=6, mag=80):
    """route: list of (x, z) waypoints steered at full tilt; mount Lakilester (C-down) on frame mount_at (None: walk).
    pre: idle frames first (the entry walk-in ignores input anyway, so this models a later start).
    returns dict(result, f, chase, minbd: closest distance Mario got to bubble 1 while it was alert-able)"""
    e.load(STATE)
    if seed is not None:
        e.w32(SEED, seed & 0xFFFFFFFF)
    area0 = where(e)[:2]; f = 0; chase = None; wi = 0; minbd = 1e9
    def chk():
        m = e.s16(GAME_MODE)
        if m == GM_CHANGE_MAP or where(e)[:2] != area0: return 'exit'
        if m != GM_WORLD: return 'battle'
        a = e.s8(PLAYER + PS_ACTION)
        if a == 0x15: return 'fire'
        if a == 0x17: return 'lava'
        return None
    for _ in range(pre):
        e.step(0, 0, 0, 2); f += 1
        r = chk()
        if r: return dict(result=r, f=f, chase=chase, minbd=minbd)
    while f < maxf:
        b = 0
        if mount_at is not None and f == pre + mount_at: b = CD_BTN
        if wi < len(route):
            p = player(e)
            dx, dz = route[wi][0] - p['x'], route[wi][1] - p['z']
            d = math.hypot(dx, dz)
            if d < tol and wi < len(route) - 1:
                wi += 1; continue
            sx, sy = int(round(dx / max(d, 1e-6) * mag)), int(round(-dz / max(d, 1e-6) * mag))
        else:
            sx, sy = mag, 0
        e.step(b, sx, sy, 2); f += 1
        r = chk()
        bs = bubbles(e); p = player(e)
        for i, bn in bs.items():
            if chase is None and bn['speed'] > 2: chase = (f, i)
        if 100 in bs: minbd = min(minbd, math.hypot(bs[100]['x'] - p['x'], bs[100]['z'] - p['z']))
        if log is not None:
            log.append((f, round(p['x'], 1), round(p['y'], 1), round(p['z'], 1), e.s8(PLAYER + PS_ACTION),
                        {i: (round(bn['x']), round(bn['z']), round(bn['speed'], 1)) for i, bn in bs.items()}))
        if r: return dict(result=r, f=f, chase=chase, minbd=round(minbd, 1))
    return dict(result='timeout', f=f, chase=chase, minbd=round(minbd, 1))

GCOLL = 0x800B42C0
def collider_x(e, cid):
    """min/max x of a collider's (transformed) vertices: the moving platforms are 25/26 (left), 29/30 (right)."""
    coll_ptr = e.u32(GCOLL + 4); c = coll_ptr + cid * 0x1C
    ntri = e.s16(c + 0xA); tbl = e.u32(c + 0xC); xs = []
    for t in range(ntri):
        for k in range(3):
            xs.append(e.f32(e.u32(tbl + t * 0x40 + 4 * k)))
    return min(xs), max(xs)

def left_crossing(e, G1=75, G2=80, Z=0, wait=0):
    """from the entry state: stand back from the edge, run and jump onto the left platform when its left edge is
    within G1 of the entry edge, wait on its left end, run and jump onto the island when the gap is under G2.
    wait: extra frames standing on the island-side edge's approach (shifts everything after).
    returns (ok, frame, jump frames, inputs) where inputs is the per-frame (buttons, x, y) list actually used."""
    f = 0; ph = 0; jf = []; inputs = []
    while f < 600:
        p = player(e); L, R = collider_x(e, 26); b = 0; sx = 0; a = p['action']
        sy = int(max(-80, min(80, -(Z - p['z']) * 4)))
        if ph == 0:
            sx = 80 if p['x'] < -775 else (0 if p['x'] < -765 else -30)
            if L + 722 < G1 and f > 5: ph = 1
        if ph == 1:
            sx = 80
            if p['x'] >= -726: b = A_BTN; ph = 2; jf.append(f)
        elif ph == 2:
            sx = 80; b = A_BTN if f - jf[-1] < 12 else 0
            if a in (0, 1, 2) and p['y'] > 19 and f - jf[-1] > 4: ph = 3
        elif ph == 3:
            tgt = L + 12; sx = 80 if p['x'] < tgt - 3 else (0 if p['x'] < tgt + 3 else -60)
            if (-480) - (R - 4) < G2: ph = 4
        elif ph == 4:
            sx = 80
            if p['x'] >= R - 6: b = A_BTN; ph = 5; jf.append(f)
        elif ph == 5:
            sx = 80; b = A_BTN if f - jf[-1] < 12 else 0
            if a in (0, 1, 2) and p['y'] > 19 and p['x'] > -480: return True, f, jf, inputs
        e.step(b, sx, sy, 2); f += 1; inputs.append((b, sx, sy))
        if e.s8(PLAYER + PS_ACTION) == 0x17: return False, f, jf, inputs
    return False, f, jf, inputs

def stick_to(e, tx, tz, mag=80):
    p = player(e); dx, dz = tx - p['x'], tz - p['z']; d = math.hypot(dx, dz) or 1.0
    return int(round(dx / d * mag)), int(round(-dz / d * mag))

FIRE_BAR_DATA = (0x803194D0, 0x80319510, 0x80319550)   # heap FireBarData of bars 1-3 (deterministic in this setup)

def disable_fire_bars(e):
    """test-only: set FireBarData.flags bit 2 so the bars never hit Mario (used for the no-fire baselines)."""
    for i, d in enumerate(FIRE_BAR_DATA):
        assert e.u32(d + 0x2C) == 0x80243B74 + 0x1C * i, 'fire bar data moved'
        e.w32(d, e.u32(d) | 2)


def island_right(e, k=0, lane=73.0, stops=(), spin_every=20, mount_x=398.0, mount_z=60.0,
                 ride=((430, 90), (460, 112), (780, 118), (840, 60), (920, 0)), last_x=100.0, maxf=700, log=None, f0=0, stop_safe=False, inputs=None, nofire=False):
    """from the island landing: stand k frames, then chain Speedy Spins (Z every spin_every frames) along z=lane;
    stops: ((x, frames), ...) stand still that long once Mario passes x. Once Mario passes last_x the next spin is
    aimed straight at (mount_x, mount_z) (the island's right tip, at the edge of fire bar 3's reach and outside Lava Bubble 2's
    territory) and no more are pressed; there Mario mounts Lakilester (C-down) and rides the bottom-right lava to
    the green ledge and the exit.  returns dict(result=exit|battle|fire|lava|timeout, f=frames since landing + f0)"""
    f = 0; lastz = -99; stops = list(stops); si = 0; held = 0; ph = 0; ri = 0; area0 = where(e)[:2]
    contact = None; mind = {100: 1e9, 101: 1e9}; chased = {}
    if nofire: disable_fire_bars(e)
    while f < maxf:
        p = player(e); b = 0; a = p['action']
        if f < k:
            sx, sy = 0, 0
        elif ph == 0:
            if si < len(stops) and p['x'] >= stops[si][0] and held < stops[si][1]:
                held += 1; sx, sy = 0, 0
                if held >= stops[si][1]: si += 1; held = 0
            else:
                dz = lane - p['z']
                sx, sy = 80, int(max(-40, min(40, -dz * 3)))
                if p['x'] >= last_x:
                    sx, sy = stick_to(e, mount_x, mount_z)
                    if f - lastz >= min(spin_every, 18) and a in (0, 1, 2, 26): b = Z_BTN; lastz = f; ph = 1
                elif f - lastz >= spin_every and a in (0, 1, 2, 26): b = Z_BTN; lastz = f
        elif ph == 1:
            sx, sy = stick_to(e, mount_x, mount_z)
            d = math.hypot(p['x'] - mount_x, p['z'] - mount_z)
            if d < 8 or (a != 26 and d < 14): ph = 2
            elif d < 30 and a != 26: sx, sy = stick_to(e, mount_x, mount_z, 40)
        if ph == 2:
            if a != 33: b = CD_BTN; sx, sy = 0, 0
            else: ph = 3
        if ph == 3:
            while ri < len(ride) - 1 and math.hypot(p['x'] - ride[ri][0], p['z'] - ride[ri][1]) < 12: ri += 1
            sx, sy = stick_to(e, *ride[ri])
        e.step(b, sx, sy, 2); f += 1
        if inputs is not None: inputs.append((b, sx, sy))
        m = e.s16(GAME_MODE)
        if m == GM_CHANGE_MAP or where(e)[:2] != area0: return dict(result='exit', f=f + f0, contact=contact, mind={i: round(v, 1) for i, v in mind.items()}, chased=chased)
        if m != GM_WORLD: return dict(result='battle', f=f + f0, contact=contact, mind={i: round(v, 1) for i, v in mind.items()}, chased=chased)
        a = e.s8(PLAYER + PS_ACTION)
        if a == 0x15: return dict(result='fire', f=f + f0, x=round(player(e)['x']), mind={i: round(v, 1) for i, v in mind.items()}, chased=chased)
        if a == 0x17: return dict(result='lava', f=f + f0, x=round(player(e)['x']), mind={i: round(v, 1) for i, v in mind.items()}, chased=chased)
        q = player(e); bs = bubbles(e)
        if log is not None:
            log.append((f, round(q['x'], 1), round(q['z'], 1), a,
                        {i: (round(bn['x']), round(bn['z']), round(bn['speed'], 1)) for i, bn in bs.items()}))
        for i, bn in bs.items():
            dd = math.hypot(bn['x'] - q['x'], bn['z'] - q['z'])
            if dd < mind[i]: mind[i] = dd
            if bn['speed'] > 2 and i not in chased: chased[i] = f
            if contact is None and dd < 40 and bn['speed'] > 2: contact = (f, i)
        if stop_safe and ph == 3 and q['x'] > 420:
            return dict(result='safe', f=f + f0, mind={i: round(v, 1) for i, v in mind.items()}, chased=chased)
    return dict(result='timeout', f=f + f0, contact=contact)

def set_bubbles(e, rnd, moved1=4, moved2=1):
    """randomise what the room's RNG decides for the two Lava Bubbles: the first wander leg's heading
    (spawn yaw +-30: 60..119 for bubble 1, 240..299 for bubble 2) and length (50..100 frames), plus the RNG seed
    for everything later. moved: frames each has already flown at 0.8 (bubble 1 starts moving just before landing)."""
    for n in npcs(e):
        if n['id'] not in (100, 101): continue
        a = n['addr']; base = 90 if n['id'] == 100 else 270; cx = -150.0 if n['id'] == 100 else 150.0
        yaw = base + rnd.randrange(60) - 30; dur = 50 + rnd.randrange(51)
        k = moved1 if n['id'] == 100 else moved2
        e.wf32(a + 0xC, float(yaw)); e.w16(a + 0x8E, dur - (k - 1))
        e.wf32(a + 0x38, cx + 0.8 * k * math.sin(math.radians(yaw)))
        e.wf32(a + 0x40, 10.0 - 0.8 * k * math.cos(math.radians(yaw)))
    e.w32(SEED, rnd.getrandbits(32))


def replay(e, inputs, start=None, log=None):
    """play a recorded per-frame (buttons, x, y) list from the entry state (or `start`); returns (result, frames)."""
    if start is not False: e.load(start or STATE)
    area0 = where(e)[:2]
    for f, (b, x, y) in enumerate(inputs):
        e.step(b, x, y, 2)
        m = e.s16(GAME_MODE)
        if m == GM_CHANGE_MAP or where(e)[:2] != area0: return 'exit', f + 1
        if m != GM_WORLD: return 'battle', f + 1
        a = e.s8(PLAYER + PS_ACTION)
        if log is not None:
            q = player(e); log.append((f + 1, round(q['x'], 1), round(q['y'], 1), round(q['z'], 1), a))
        if a == 0x15: return 'fire', f + 1
        if a == 0x17: return 'lava', f + 1
    return 'end', len(inputs)
