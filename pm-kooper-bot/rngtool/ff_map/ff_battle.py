"""In-battle fast-forward actions on Blooper (Mario's first menu, states/ff_bl_menu.st from ff_mkstate.py).
For each action and seed: load, write gRandSeed (DIAGNOSTIC), idle 20 + PRE frames on the menu, play the menu inputs (the last A is
the confirm), then step until the battle reaches the END state (Mario's menu 13 after a partner-first action, the partner menu 14
after a Mario action, or 13 again after the enemy turn) and idle 10 more. The control is the same seed idling the same frames
(menu: only the per-frame step and the coin draw there). Reported: act (draws from sites other than step / coin), diff (LCG
advances minus the control), time (frames from the confirm to the END state), the call sites, Blooper's HP.
usage: M64P_DBG=1 ff_battle.py OUT.json [ACTION,..]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *

SEEDS = [0x12345678, 0x9ABCDEF0, 0x0BADF00D, 0x31415926]
PRES = [0, 7, 19]
if os.environ.get('LEAN') == '1': SEEDS, PRES = SEEDS[:2], [0, 19]   # LEAN: 3 runs, no control runs
U, Dn = 70, -70


def bl_hp(e):
    a = e.u32(BSTATUS + 0xE0)
    return e.s8(a + 0x1B8) if a else None


def mv(k):  # stick moves on a wheel / list: + down
    return [(0, 0, Dn if k > 0 else U, 10)] * abs(k)


def seq_mario(wheel, sub, extra=()):
    return mv(wheel) + [(A, 0, 0, 20)] + mv(sub) + [(A, 0, 0, 20)] + list(extra) + [(A, 0, 0, 1)]


def seq_partner(wheel, sub):
    return [(Z, 0, 0, 25)] + mv(wheel) + [(A, 0, 0, 20)] + mv(sub) + [(A, 0, 0, 20), (A, 0, 0, 1)]


# name: (inputs, END states, after-confirm A presses (frame offsets) or None, note)
ACT = {
    'menu_idle_300f': ([], None, None, 'reference: 300 frames on the menu'),
    'charge': (seq_mario(0, 1), (14,), None, 'Mario Charge (+2; Jump submenu entry 2)'),
    'super_charge': (seq_mario(0, 3), (14,), None, 'Mario Super Charge (+3; S. Jump Charge badge)'),
    'power_bounce_no_ac': (seq_mario(0, 2), (14,), None, 'Power Bounce, no presses: one hit (reference)'),
    'enemy_turn_after_jump': (seq_mario(0, 0), (13,), 'cycle', 'Mario Jump, partner Do Nothing, then Blooper\'s turn to the next menu (no guard)'),
    'jump_noac': (seq_mario(0, 0), (14,), None, 'Mario Jump, no action command'),
    'jump_ac': (seq_mario(0, 0), (14,), 'ac', 'Mario Jump with the action command'),
    'item_mushroom': (seq_mario(-1, 0), (14,), None, 'Mushroom'),
    'item_fire_flower': (seq_mario(-1, 1), (14,), None, 'Fire Flower'),
    'item_snowman_doll': (seq_mario(-1, 2), (14,), None, 'Snowman Doll'),
    'item_thunder_rage': (seq_mario(-1, 3), (14,), None, 'Thunder Rage'),
    'item_pow_block': (seq_mario(-1, 4), (14,), None, 'POW Block'),
    'item_pebble': (seq_mario(-1, 5), (14,), None, 'Pebble'),
    'item_honey_syrup': (seq_mario(-1, 6), (14,), None, 'Honey Syrup'),
    'item_sleepy_sheep': (seq_mario(-1, 7), (14,), None, 'Sleepy Sheep'),
    'item_dizzy_dial': (seq_mario(-1, 8), (14,), None, 'Dizzy Dial'),
    'item_shooting_star': (seq_mario(-1, 9), (14,), None, 'Shooting Star'),
    'goombario_headbonk_noac': (seq_partner(0, 0), (13,), None, 'partner first (Z): Headbonk, no action command'),
    'goombario_headbonk_ac': (seq_partner(0, 0), (13,), 'ac', 'partner first: Headbonk with the action command'),
    'goombario_tattle': (seq_partner(0, 1), (13,), 'text', 'partner first: Tattle (text advanced with A)'),
    'partner_do_nothing': ([(Z, 0, 0, 25)] + mv(-1) + [(A, 0, 0, 20)] + mv(1) + [(A, 0, 0, 1)], (13,), None, 'partner Do Nothing'),
    'mario_do_nothing': (mv(2) + [(A, 0, 0, 20)] + mv(1) + [(A, 0, 0, 1)], (14,), None, 'Mario Strategies: 2nd entry'),
    'browse_menus': (mv(-1) + [(A, 0, 0, 20), (0, 0, Dn, 10), (0, 0, Dn, 10), (B, 0, 0, 20)] + mv(1) + [(A, 0, 0, 20), (B, 0, 0, 20),
                     (Z, 0, 0, 25), (Z, 0, 0, 25), (0, 0, 0, 1)], None, None, 'open / close Items, Jump, swap to partner menu and back'),
    'target_screen_in_out_x5': ([(A, 0, 0, 20), (0, 0, Dn, 10), (A, 0, 0, 20), (B, 0, 0, 20), (A, 0, 0, 20), (B, 0, 0, 20), (A, 0, 0, 20),
                                 (B, 0, 0, 20), (A, 0, 0, 20), (B, 0, 0, 20), (A, 0, 0, 20), (B, 0, 0, 20), (B, 0, 0, 20), (0, 0, 0, 1)],
                                None, None, 'Power Bounce target screen entered and left 5 times'),
    'change_member': ([(Z, 0, 0, 25)] + mv(-1) + [(A, 0, 0, 20), (A, 0, 0, 20), (0, 0, Dn, 10), (A, 0, 0, 1)], (13, 14), None,
                      'partner Strategies: Change Member (to the next partner)'),
}


def run(f, st, nm, sd, pre):
    inputs, end, ac, note = ACT[nm]
    f.load(st, sd); f.idle(20)
    for i, (b, x, y, n) in enumerate(inputs):
        if i == len(inputs) - 1: f.idle(pre); conf = len(f.rows)
        f.step(b, x, y); f.idle(n - 1)
    if not inputs: conf = len(f.rows); f.idle(300 + pre)
    hp0 = bl_hp(f.e); t_end = None; cyc = False
    if end:
        k = 0
        while k < 3000:
            bs = bstate(f.e)
            if k > 30 and bs in end: t_end = len(f.rows) - conf; break
            b = 0
            if ac == 'ac' and bs not in (13, 14): b = A if k % 2 == 0 else 0     # mash A for the action command
            if ac == 'text' and k % 20 == 19: b = A
            if ac == 'cycle' and bs == 14 and not cyc:
                f.idle(20); cyc = True
                for (bb, x, y, n) in [(0, 0, U, 10), (A, 0, 0, 20), (0, 0, Dn, 10), (A, 0, 0, 1)]: f.step(bb, x, y); f.idle(n - 1)
                continue
            f.step(b); k += 1
    f.idle(10)
    return conf, t_end


if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2].split(',') if len(sys.argv) > 2 else list(ACT)
    st = os.environ.get('ST', 'states/ff_bl_menu.st')
    f = FF('ffb'); res = {}
    for nm in names:
        runs = []
        for si, sd in enumerate(SEEDS):
            for pre in (PRES if si == 0 else PRES[:1] + PRES[2:]):
                conf, t_end = run(f, st, nm, sd, pre); rows = list(f.rows); hp = bl_hp(f.e)
                if os.environ.get('LEAN') == '1': ctl = None
                else: f.load(st, sd); f.idle(len(rows)); ctl = list(f.rows)
                act = [(r['f'], c) for r in rows[conf:] for c in r['c'] if c[0] not in ('step', 'coin')]
                pre_act = sum(1 for r in rows[:conf] for c in r['c'] if c[0] not in ('step', 'coin'))
                sites = {}
                for fr, (s, mx) in act: k = '%s(%d)' % (s, mx); sites[k] = sites.get(k, 0) + 1
                d = dict(seed='%08x' % sd, pre=pre, act=len(act), pre_confirm_act=pre_act,
                         diff=(sum(r['n'] for r in rows) - sum(r['n'] for r in ctl)) if ctl else None, time=t_end,
                         span=[act[0][0] - conf, act[-1][0] - conf] if act else None, sites=sites, hp_after=hp,
                         per_frame_act=[[fr - conf, s, mx] for fr, (s, mx) in act])
                runs.append(d)
                print(nm, d['seed'], 'pre', pre, 'act', d['act'], 'preconf', pre_act, 'diff', d['diff'], 'time', t_end, 'span', d['span'], 'hp', hp, sites, flush=True)
        res[nm] = dict(note=ACT[nm][3], runs=runs)
    json.dump(res, open(out, 'w'), indent=1)
