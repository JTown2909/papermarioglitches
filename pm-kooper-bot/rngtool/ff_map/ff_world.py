"""Overworld fast-forward actions in the Toad Town Tunnels rooms before Blooper (tik_06 sewer entrance, tik_01 Blooper's room).
For each action and seed: load the state, write gRandSeed (DIAGNOSTIC), idle PRE frames, play the action's inputs, idle to a
fixed window of W frames; the control run is the same seed idling PRE + W frames. Reported per run:
  act   = rand_int calls from call sites other than the per-frame step, the HUD coin and the drips (evt RandInt(200)),
  diff  = LCG advances in the action run minus the control run (what the action really moves the stream by),
  span  = first..last frame of the action's own draws, and the call sites.
usage: M64P_DBG=1 ff_world.py OUT.json [ACTION,..]  (states/ff_tik01.st etc. from ff_mkstate.py)"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
from nav import stick_world, world_yaw_to

BASE = ('step', 'coin')
SEEDS = [0x12345678, 0x9ABCDEF0, 0x0BADF00D]
PRES = [5, 23, 41]
if os.environ.get('LEAN') == '1': SEEDS, PRES = SEEDS[:2], [5, 23]   # LEAN: 3 runs, no control runs
CD, CL, CR, CU = D_CBUTTON, L_CBUTTON, R_CBUTTON, U_CBUTTON


def is_base(nm, mx):
    return nm in BASE or (nm == 'evt_RandInt' and mx == 200)


def go(f, x, z, maxf=300, tol=6):
    for i in range(maxf):
        p = player(f.e)
        if math.hypot(p['x'] - x, p['z'] - z) < tol: return True
        f.step(0, *stick_world(f.e, world_yaw_to(p, x, z)))
    return False


def a_idle(f): pass
def a_jump(f): f.tap(A, 40)
def a_jump10(f):
    for i in range(10): f.tap(A, 36)
def a_hammer(f): f.tap(B, 40)
def a_hammer10(f):
    for i in range(10): f.tap(B, 30)
def a_hammer_wall(f):
    for i in range(60): f.step(0, 0, 80)            # walk up (north) into the back wall
    f.tap(B, 40)
def a_hammer_jump(f):                                # hammer in mid-air is not possible: jump then hammer on landing
    f.tap(A, 30); f.tap(B, 40)
def a_spin(f): f.tap(Z, 50)
def a_spin_walk(f):
    f.step(Z, -80, 0); f.idle(40, 0, -80, 0)
def a_spin10(f):
    for i in range(10): f.tap(Z, 40)
def a_walk(f): f.idle(60, 0, -60, 0)
def a_run_turns(f):
    for i in range(6): f.idle(10, 0, 80, 0); f.idle(10, 0, -80, 0)
def a_partner(f): f.tap(CD, 150)
def a_pause(f): f.tap(START, 60); f.tap(START, 60)
def a_pause_long(f): f.tap(START, 300); f.tap(START, 60)
def a_items(f): f.tap(CL, 40); f.tap(B, 40)
def a_partner_menu(f): f.tap(CR, 40); f.tap(B, 40)
def a_swap(f):  f.tap(CR, 40); f.step(0, 0, -70); f.idle(14); f.tap(A, 160)
def a_mushroom(f): f.tap(CL, 40); f.tap(A, 30); f.tap(A, 150)    # C-left item menu, first item (Mushroom)
def a_room_east(f):
    w0 = where(f.e)
    for i in range(400):
        f.step(0, 80, 0)
        if where(f.e) != w0 and f.e.s16(GAME_MODE) == GM_WORLD: break
    f.idle(30)
def a_room_west(f):
    w0 = where(f.e)
    for i in range(500):
        f.step(0, -80, 0)
        if where(f.e) != w0 and f.e.s16(GAME_MODE) == GM_WORLD: break
    f.idle(30)
def a_saveblock(f):                                  # tik_06: walk under the Save Block (120, -75), jump into it, say No
    go(f, 120, -75); f.idle(5); f.tap(A, 60)
    f.tap(B, 30); f.tap(B, 30); f.tap(B, 30)


ACTIONS = {  # name: (state, fn, window W)
    'idle_tik01': ('ff_tik01', a_idle, 300), 'jump': ('ff_tik01', a_jump, 300), 'jump_x10': ('ff_tik01', a_jump10, 480),
    'hammer_air': ('ff_tik01', a_hammer, 300), 'hammer_x10': ('ff_tik01', a_hammer10, 420),
    'hammer_wall': ('ff_tik01', a_hammer_wall, 300), 'jump_then_hammer': ('ff_tik01', a_hammer_jump, 300),
    'spin_dash': ('ff_tik01', a_spin, 300), 'spin_dash_walk': ('ff_tik01', a_spin_walk, 300), 'spin_x10': ('ff_tik01', a_spin10, 480),
    'walk_60f': ('ff_tik01', a_walk, 300), 'run_turns': ('ff_tik01', a_run_turns, 300),
    'goombario_cdown': ('ff_tik01', a_partner, 300), 'bombette_cdown': ('ff_tik01_bomb', a_partner, 300),
    'kooper_cdown': ('ff_tik01_koop', a_partner, 300),
    'pause_unpause': ('ff_tik01', a_pause, 300), 'pause_10s': ('ff_tik01', a_pause_long, 480),
    'item_menu_open_close': ('ff_tik01', a_items, 300), 'partner_menu_open_close': ('ff_tik01', a_partner_menu, 300),
    'partner_swap': ('ff_tik01', a_swap, 400), 'use_mushroom': ('ff_tik01', a_mushroom, 400),
    'room_tik01_to_tik06': ('ff_tik01', a_room_east, 400), 'room_tik06_to_tik01': ('ff_tik06', a_room_west, 500),
    'save_block_tik06': ('ff_tik06', a_saveblock, 500),
}


def run(f, st, fn, W, sd, pre):
    f.load('states/%s.st' % st, sd); f.idle(pre); a = len(f.rows); fn(f); b = len(f.rows)
    if len(f.rows) < pre + W: f.idle(pre + W - len(f.rows))
    return a, b


if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2].split(',') if len(sys.argv) > 2 else list(ACTIONS)
    f = FF('ffw'); res = {}
    for nm in names:
        st, fn, W = ACTIONS[nm]; runs = []
        for sd in SEEDS:
            for pre in PRES[:2] if sd != SEEDS[0] else PRES:
                a, b = run(f, st, fn, W, sd, pre); rows = list(f.rows)
                if os.environ.get('LEAN') == '1': ctl = None
                else: f.load('states/%s.st' % st, sd); f.idle(len(rows)); ctl = list(f.rows)
                act = [(r['f'], c) for r in rows for c in r['c'] if not is_base(*c)]
                sites = {}
                for fr, (s, mx) in act: k = '%s(%d)' % (s, mx); sites[k] = sites.get(k, 0) + 1
                d = dict(seed='%08x' % sd, pre=pre, frames=len(rows), input_frames=b - a,
                         act=len(act), diff=(sum(r['n'] for r in rows) - sum(r['n'] for r in ctl)) if ctl else None,
                         span=[act[0][0] - a, act[-1][0] - a] if act else None, sites=sites,
                         coin_act=sum(1 for r in rows for c in r['c'] if c[0] == 'coin'),
                         coin_ctl=sum(1 for r in ctl for c in r['c'] if c[0] == 'coin') if ctl else None)
                runs.append(d)
                print(nm, d['seed'], 'pre', pre, 'act', d['act'], 'diff', d['diff'], 'span', d['span'], 'coin %s/%s' % (d['coin_act'], d['coin_ctl']), sites, flush=True)
        res[nm] = dict(state=st, window=W, runs=runs)
    json.dump(res, open(out, 'w'), indent=1)
