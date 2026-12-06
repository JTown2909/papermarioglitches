"""kzn_11: a policy that copies the user's movement (clip 1 of their video) frame by frame, with knobs to
change it: entry jump, platform jump, island jump, spins every ~N frames along a lane, full jumps over the
fire bars at chosen frames, Lakilester mount, ride to the exit. Frames are emulator frames from the entry
state (video frame ~ emulator frame + 2). No standing: every wait is filled with Speedy Spins in place."""
import math
from kzn11_lib import *

AIR = (3, 4, 5, 6, 8)          # jump / bounce / hop / launch / fall

def default_params():
    return dict(jA=10, ex=-732.0, jB=84, pdx=15.0, jC=201, lane=15.0, spin_gap=20, idle='spin',
                land_spin=2, spin_len=30, nospin_before=40.0, nospin_lastjump=24, lane_gain=1.5, lane_max=20, run_lead=6, edge=8.0, jumps=None, jrel=(14, 50, 88), mount_x=330.0, mount_rel=110, mount_delay=0, jit=None, gap_jit=0,
                ride=((405, 62), (455, 108), (780, 118), (840, 60), (920, 0)), maxf=700)

def copy_route(e, P=None, inputs=None, log=None, on_land=None, on_frame=None, start_f=0, start_ph=0, stop_safe=False, nofire=False):
    """run the policy from the current state (normally the entry state, frame 0).
    on_land(e, f): called once on the island landing frame (e.g. to randomise the bubbles).
    returns dict(result=exit|battle|fire|lava|timeout|safe, f=frame, mind, chased, land, mount)"""
    Q = default_params(); Q.update(P or {}); P = Q
    f = start_f; ph = start_ph; area0 = where(e)[:2]; a_until = -1; last_spin = -99; land = None; mount = None; mstart = 0
    mind = {100: 1e9, 101: 1e9}; chased = {}; ri = 0; jumps = sorted(P['jumps'] or ())
    if nofire: disable_fire_bars(e)
    import random as _r; rj = _r.Random(P['jit']); gap = P['spin_gap']; mreach = None
    if start_ph == 3:                                  # resuming on the island landing frame
        land = f; last_spin = f - P['spin_gap'] + P['land_spin']
        jumps = sorted(P['jumps']) if P['jumps'] is not None else [land + j for j in P['jrel']]
    while f < P['maxf']:
        p = player(e); a = p['action']; b = 0; sx = sy = 0; grounded = a not in AIR
        def spin_in_place(until):
            nonlocal b, last_spin
            if P['idle'] == 'spin' and grounded and f - last_spin >= P['spin_gap'] and f + P['spin_len'] <= until:
                b |= Z_BTN; last_spin = f
        if ph == 0:                                    # entry ledge
            if f < P['jA']: sx = 80
            elif f == P['jA']: b = A_BTN; a_until = f + 12; sx = 80
            elif f < P['jB']:
                d = P['ex'] - p['x']; sx = int(max(-80, min(80, d * 4))) if abs(d) > 2 else 0
                if f > a_until and grounded and abs(d) < 6: sx = 0; spin_in_place(P['jB'])
            if f == P['jB']: b = A_BTN; a_until = f + 12; sx = 80; ph = 1
        elif ph == 1:                                  # jump to / ride the left platform
            L, R = collider_x(e, 26); tx = (L + R) / 2 + P['pdx']
            d = tx - p['x']; sx = int(max(-80, min(80, d * 4))) if abs(d) > 3 else 0
            if f > a_until and grounded and abs(d) < 8: sx = 0; spin_in_place(P['jC'] - P['run_lead'] - 4)
            if f >= P['jC'] - P['run_lead']: sx = 80; b &= ~Z_BTN
            if f >= P['jC'] - P['run_lead'] and p['x'] >= R - P['edge']: b = A_BTN; a_until = f + 12; sx = 80; ph = 2; jc = f
        elif ph == 2:                                  # jump to the island
            sx = 80
            if f > a_until + 2 and grounded and p['x'] > -480:
                ph = 3; land = f; last_spin = f - P['spin_gap'] + P['land_spin']
                if P['jumps'] is None: jumps = [land + j for j in P['jrel']]
                if on_land: on_land(e, f)
        if ph == 3:                                    # island: spin chain along the lane, jumps over the bars
            sx = 80; sy = int(max(-P['lane_max'], min(P['lane_max'], -(P['lane'] - p['z']) * P['lane_gain'])))
            if f in jumps: b |= A_BTN; a_until = f + 12
            elif f <= a_until: b |= A_BTN
            elif grounded and a != 10 and f - last_spin >= gap and p['x'] < P['mount_x'] - P['nospin_before'] and not (jumps and jumps[-1] - P['nospin_lastjump'] <= f <= jumps[-1]):
                b |= Z_BTN; last_spin = f; gap = P['spin_gap'] + rj.randint(0, P['gap_jit'])
            if mreach is None and (p['x'] >= P['mount_x'] if P['mount_x'] is not None else f >= land + P['mount_rel']) and f > a_until: mreach = f
            if mreach is not None and f >= mreach + P['mount_delay']:
                ph = 4; mstart = f
        if ph == 4:                                    # mount
            b = CD_BTN if (f - mstart) % 3 == 0 and a in (0, 1, 2) else 0; sx = sy = 0
            if a == 33: ph = 5; mount = (f, round(p['x']), round(p['z']))
        if ph == 5:                                    # ride
            tx, tz = P['ride'][ri]
            if math.hypot(tx - p['x'], tz - p['z']) < 12 and ri < len(P['ride']) - 1: ri += 1; tx, tz = P['ride'][ri]
            sx, sy = stick_to(e, tx, tz)
        if b & A_BTN == 0 and f <= a_until and ph in (0, 1, 2): b |= A_BTN
        if inputs is not None: inputs.append((b, sx, sy))
        if on_frame: on_frame(e, f, p, b)
        e.step(b, sx, sy, 2); f += 1
        m = e.s16(GAME_MODE); q = player(e)
        if log is not None: log.append((f, round(q['x'], 1), round(q['y'], 1), round(q['z'], 1), q['action'], ph))
        if m == GM_CHANGE_MAP or where(e)[:2] != area0:
            return dict(result='exit', f=f, mind=mind, chased=chased, land=land, mount=mount)
        if m != GM_WORLD: return dict(result='battle', f=f, mind=mind, chased=chased, land=land, mount=mount, x=round(q['x']))
        if q['action'] == 0x15: return dict(result='fire', f=f, x=round(q['x']), land=land, mind=mind)
        if q['action'] == 0x17: return dict(result='lava', f=f, x=round(q['x']), land=land, mind=mind)
        if ph >= 3:
            for i, bn in bubbles(e).items():
                dd = math.hypot(bn['x'] - q['x'], bn['z'] - q['z'])
                if dd < mind[i]: mind[i] = round(dd, 1)
                if bn['speed'] > 2 and i not in chased: chased[i] = f
        if stop_safe and ph == 5 and q['x'] > 420:
            return dict(result='safe', f=f, mind=mind, chased=chased, land=land, mount=mount)
    return dict(result='timeout', f=f, land=land, mind=mind)
