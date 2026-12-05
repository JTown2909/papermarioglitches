"""Final Bowser phase 2 T6-menu states for fbheap_trace.py, as t6dn_log.py build (T1-T4 on the first wait that makes
Bowser miss, T4 guarded), but T5 offers every wait 1..60 and, with GUARD=1, the runner's T5 guard (one A press a few
frames before Bowser's hit; real runs always guard T5: 3 HP after a guarded Body Slam / Claw, 1 HP after Fire Breath).
For each T5 wait that leaves Mario alive and unpoisoned at the T6 menu it records HP and the attack and, with SAVE=n,
saves the first n such T6 menus as OUT/t6_<wait>_<guard>.st. Checks that Jump (Charge) is selectable on T6.
DIAGNOSTIC writes (setup only): Mario HP 10, Bowser HP 80, gRandSeed at the T1 menu (as t6dn_log.py).
Run from /tmp/claude-0/pm/bot1:
  M64P_DBG=1 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_build.py OUT SEEDHEX"""
import sys, os, json
sys.path.insert(0, os.getcwd())
from route import *
from route_build import TURNS
from t6dn_log import bowser_turn, pitems, items

CC_RA = 0x80277518


def t5_turn(r, guard_at=None, cap=5000):
    """Bowser's T5 turn from the Do Nothing confirm (A now). guard_at: frame k (1-based after the confirm) of one A.
    Returns (k of the target-test draw, k when Mario's HP first changed, frames)"""
    e = r.e; k = 0; hp0 = e.s8(PLAYER_DATA + 2); ktest = None; khit = None
    e.step(A, 0, 0, 2); e.dbg_events()
    while True:
        k += 1
        b = A if (guard_at is not None and k == guard_at) else 0
        if guard_at is None and k % 25 == 24 and k > 300 and bstate(e) not in (13, 14, 17): b = A
        if guard_at is not None and k > 300 and k % 25 == 24 and bstate(e) not in (13, 14, 17): b = A
        if k > 260 and bstate(e) == 13: break
        if k > cap: break
        e.step(b, 0, 0, 2)
        for x in e.dbg_events():
            if x['pc'] == RAND_INT and x['ra'] == CC_RA and ktest is None: ktest = k
        if khit is None and e.s8(PLAYER_DATA + 2) != hp0: khit = k; r.hhit = e.s8(PLAYER_DATA + 2)
    return ktest, khit, k


def jump_ok(r, st):
    """1 if the T6 Charge spends FP (Jump category selectable)"""
    e = r.e; e.load(st); e.step(0, 0, 0, 2)
    fp = e.s8(PLAYER_DATA + 5)
    getattr(r, TURNS[5][0])(0, **TURNS[5][1])
    for i in range(120): e.step(0, 0, 0, 2)
    return int(e.s8(PLAYER_DATA + 5) < fp)


def build(out, seed):
    os.makedirs(out, exist_ok=True)
    r = Run('fbb', log=False); e = r.e
    e.bp_add(RAND_INT); e.dbg_log(1)
    r.load('/dev/shm/fb2r/t1menu.st')
    e.w8(PLAYER_DATA + 2, 10)                     # DIAGNOSTIC: Mario HP 10 (the runner's T1-T4)
    r.set_bowser_hp(80)                           # DIAGNOSTIC: Bowser HP
    r.seed(seed)                                  # DIAGNOSTIC: gRandSeed at the T1 menu
    tmp = '/dev/shm/pmbot/fbh/fbb_%d_x.st' % os.getpid(); hp0 = 10
    for t in range(1, 5):
        ma, mv, pa = TURNS[t - 1]
        r.idle(30); getattr(r, ma)(0, **mv)
        n = 0
        while bstate(e) != 14 and n < 900: r.step(A if (ma != 'charge' and n % 25 == 24) else 0); n += 1
        r.idle(20)
        for b, y, k in pitems(pa): r.step(b, y); r.idle(k - 1)
        e.save(tmp); e.step(0, 0, 0, 2); pick = None
        for w in range(1, 61):
            e.load(tmp)
            for i in range(w): e.step(0, 0, 0, 2)
            bowser_turn(r, pa, t == 4, False)
            a4 = e.u32(BSTATUS + 0xE0); wave = bool(a4) and e.s32(a4 + 0x88 + 8) == 0
            if e.s8(PLAYER_DATA + 2) == hp0 and 149 in items(e) and (t != 4 or wave): pick = w; break
        e.load(tmp)
        for i in range(pick or 1): e.step(0, 0, 0, 2)
        bowser_turn(r, pa, t == 4, False); r.idle(20)
        print(json.dumps(dict(turn=t, wait=pick, hp=e.s8(PLAYER_DATA + 2), ko=r.partner_ko(), charges=e.s8(BSTATUS + 0x97))), flush=True)
        if pick is None: return
    # T5: Peach Beam + Do Nothing, every wait
    ma, mv, pa = TURNS[4]
    r.idle(30); getattr(r, ma)(0, **mv)
    n = 0
    while bstate(e) != 14 and n < 900: r.step(A if n % 25 == 24 else 0); n += 1
    r.idle(20)
    for b, y, k in pitems(pa): r.step(b, y); r.idle(k - 1)
    e.save(tmp); e.step(0, 0, 0, 2)
    guard = os.environ.get('GUARD') == '1'; nsave = int(os.environ.get('SAVE', '4')); saved = 0; res = []
    WAITS = [int(x) for x in os.environ.get('WAITS', '').split(',') if x] or list(range(1, 61))
    for w in WAITS:
        e.load(tmp)
        for i in range(w): e.step(0, 0, 0, 2)
        e.dbg_events()
        r.hhit = None
        kt, kh, kend = t5_turn(r); hh = r.hhit
        hp = e.s8(PLAYER_DATA + 2); pa_ = e.u32(BSTATUS + 0xD8)
        row = dict(wait=w, test=kt, hit=kh, hp_hit=hh, hp=hp, poison=e.s8(pa_ + 0x210), guard=None)
        if guard and kh is not None:
            for j in range(1, 9):
                e.load(tmp)
                for i in range(w): e.step(0, 0, 0, 2)
                e.dbg_events()
                r.hhit = None
                kt2, kh2, kend = t5_turn(r, guard_at=kh - j)
                if r.hhit is not None and hh is not None and r.hhit == hh + 1:
                    row.update(guard=kh - j, hp_hit=r.hhit, hp=e.s8(PLAYER_DATA + 2), poison=e.s8(pa_ + 0x210)); break
        ok = bstate(e) == 13 and 0 < e.s8(PLAYER_DATA + 2) <= 5 and e.s8(pa_ + 0x210) == 0 and (not guard or row['guard'])
        row['ok'] = ok
        if ok and saved < nsave:
            r.idle(20)
            st = '%s/t6_%d_%s.st' % (out, w, 'g' if guard else 'n'); e.save(st); e.step(0, 0, 0, 2)
            row['state'] = st; row['jump_ok'] = jump_ok(r, st); saved += 1
        res.append(row); print(json.dumps(row), flush=True)
    os.remove(tmp)
    json.dump(res, open(out + '/t5_%s.json' % ('g' if guard else 'n'), 'w'))


if __name__ == '__main__':
    build(sys.argv[1], int(sys.argv[2], 16))
