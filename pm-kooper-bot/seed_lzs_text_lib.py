"""Helpers for LZS + text storage at Bub-ulb (mac_02, JP): per-frame watch of everything that matters for the
seed dupe, and a greedy LZS route builder on top of lzs.Lzs.

watch(e) adds to lzslib_seed.lz_status():
  ex_st     stateFlags of the stored exit script (bit 0x02 = EVT_FLAG_PAUSED), None if no exit script
  sign      the street-sign trigger script (TRIGGER_WALL_PRESS_A on the sign collider): None or its stateFlags
  freeze    gTimeFreezeMode (set_time_freeze_mode(NONE) = resume_all_group(INTERACT|MENUS))
  paused    number of live scripts with EVT_FLAG_PAUSED (a resume/suspend shows up as a change here)
  inspect   gCollisionStatus.curInspect
There is no debugger core build here, so suspend/resume calls are found by diffing script stateFlags frame by frame
(every suspend_all_group / resume_all_group call shows up as PAUSED bits flipping on the live scripts)."""
import math, shutil, os
from lzslib_seed import *
from lzs import Lzs

TIME_FREEZE_MODE = 0x8009A5B8          # gTimeFreezeMode (jp)
SCRIPT_LIST_PTR = 0x802DA890          # gCurrentScriptListPtr (Evt*[128])
TRIGGER_WALL_PRESS_A = 0x100
SIGN_COLLIDER = 12
EVT_FLAG_ACTIVE = 0x01


def triggers(e):
    out = []
    for i in range(64):
        t = e.u32(TRIGGER_LIST + 4 * i)
        if t == 0:
            continue
        out.append(dict(i=i, flags=e.u32(t), col=e.s32(t + 8), script=e.u32(t + 0x14)))
    return out


def sign_trigger(e):
    for t in triggers(e):
        if t['flags'] & TRIGGER_WALL_PRESS_A and t['col'] == SIGN_COLLIDER:
            return t
    return None


def watch(e):
    s = lz_status(e)
    s['ex_st'] = s['exit']['st'] if s['exit'] else None
    st = sign_trigger(e)
    s['sign'] = (e.u8(st['script']) if st and st['script'] else None)
    s['freeze'] = e.s32(TIME_FREEZE_MODE)
    s['inspect'] = e.s16(COLLISION + 0x0A)
    s['ps_flags'] = e.u32(PLAYER)
    s['paused'] = paused_scripts(e)
    return s


def paused_scripts(e):
    lst = e.u32(SCRIPT_LIST_PTR); n = 0
    for i in range(128):
        sc = e.u32(lst + 4 * i)
        if sc and e.u8(sc) & EVT_FLAG_ACTIVE and e.u8(sc) & EVT_FLAG_PAUSED: n += 1
    return n


def norm_route(L, start, prefix, jumps):
    """replay prefix + jumps (list of (sx, sy, a_hold)) with Lzs.jump semantics (stick held in the air, neutral on
    the landing frame); return the flat per-frame input list.  Replays from the start state each time (no save
    right after a load)."""
    e = L.e
    inputs = [list(p) for p in prefix]
    air = (3, 4, 5, 8, 9)

    def replay():
        e.load(start)
        for b, x, y in inputs: e.step(b, x, y, 2)
    for sx, sy, ah in jumps:
        replay(); land_at = None
        for f in range(120):
            e.step(A if f < ah else 0, sx, sy, 2)
            if f > 0 and player(e)['action'] not in air:
                land_at = f; break
        for f in range(land_at): inputs.append([A if f < ah else 0, sx, sy])
        inputs.append([0, 0, 0])
        replay()
        while player(e)['action'] in air:
            e.step(0, 0, 0, 2); inputs.append([0, 0, 0])
    return inputs


def greedy_route(L, ready, target, max_jumps=30, tol=6.0, final_yaw=None, log=print):
    """greedy LZS chain from a ready state (exit stored, just landed) toward target (x, z).
    returns the list of jumps (sx, sy, a_hold) and the path of the final ready state."""
    e = L.e
    D = L.tmp; cur = ready; jumps = []
    for step in range(max_jumps):
        e.load(cur); p = player(e); d0 = math.hypot(p['x'] - target[0], p['z'] - target[1])
        log('jump %d at (%.1f, %.1f, %.1f) dist %.1f' % (len(jumps), p['x'], p['y'], p['z'], d0))
        if d0 < tol: break
        best = None; base = math.atan2(target[0] - p['x'], target[1] - p['z'])
        for da in range(-90, 91, 10):
            a = base + math.radians(da)
            for mag in (20, 30, 50, 80):
                sx, sy = int(round(mag * math.sin(a))), int(round(-mag * math.cos(a)))
                for ah in (3, 6, 12):
                    r, s = L.jump(cur, D + '/c.st', sx, sy, ah)
                    if r != 'ready' or not stored_exit(e): continue
                    d = math.hypot(s['x'] - target[0], s['z'] - target[1])
                    if best is None or d < best[0] - 1e-6:
                        best = (d, sx, sy, ah); shutil.copy(D + '/c.st', D + '/best.st')
        if best is None or best[0] >= d0 - 0.5:
            log('no progress'); break
        jumps.append(best[1:]); cur = D + '/g%d.st' % step; shutil.copy(D + '/best.st', cur)
    return jumps, cur
