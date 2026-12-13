"""Blooper turn timing (JP, emulator; High Caps v24 study). Run from a work dir with the repo's *.py, harness.so, pm-jp.z64 and
states/ff_bl_menu.st (rngtool/ff_map/ff_mkstate.py tik_01 ... battle: Goombario out, Power Bounce equipped), PYTHONPATH=. :
  tm.py pbgrid                 the Power Bounce action-command offset (A at conf + 52 + 26k keeps the chain going)
  tm.py hbgrid 52 20 60        Goombario's Headbonk command offset (A at pconf + 51..54: 2 damage)
  tm.py turns 52 52 hb|dn R N  N random seeds: Power Bounce, the partner (Headbonk / Do Nothing), Blooper's turn, the next menu
                               -> turns_hb.json / turns_dn.json (blooper_plan/turn_timing.json has the runs used)
DIAGNOSTIC: gRandSeed written at the state load (stand-in for a run). Nothing written during the measured span."""
import sys, os, json
sys.path.insert(0, os.getcwd())
from fflib import *
U, Dn = 70, -70
def mv(k): return [(0, 0, Dn if k > 0 else U, 10)] * abs(k)
def bl_hp(e):
    a = e.u32(BSTATUS + 0xE0); return e.s8(a + 0x1B8) if a else None
MHP = PLAYER_DATA + 2
def play(f, seq):
    for (b, x, y, n) in seq: f.step(b, x, y); f.idle(n - 1)
F = None
def one(seed, pboff, partner, hboff, rounds=1):
    global F
    if F is None: F = FF('tm')
    f = F; e = f.e
    f.load('states/ff_bl_menu.st', seed); f.idle(20)
    ev = []; t0 = None
    seq = mv(0) + [(A, 0, 0, 20)] + mv(2) + [(A, 0, 0, 20)]
    play(f, seq); f.step(A); conf = len(f.rows) - 1
    last_bs = None; last_hp = bl_hp(e); last_mhp = e.s8(MHP); pstart = None; rnd = 0
    k = 0
    while k < 3000:
        k += 1
        bs = bstate(e); hp = bl_hp(e); mh = e.s8(MHP); fr = len(f.rows) - conf
        if bs != last_bs: ev.append(('bs', fr, bs)); last_bs = bs
        if hp != last_hp: ev.append(('hp', fr, hp)); last_hp = hp
        if mh != last_mhp: ev.append(('mhp', fr, mh)); last_mhp = mh
        b = 0
        if bs == 18 and fr >= pboff and (fr - pboff) % 26 == 0: b = A
        if bs == 14 and pstart is None:
            pstart = fr; f.idle(20)
            if partner == 'hb': play(f, [(A, 0, 0, 20), (A, 0, 0, 20)]); f.step(A); pconf = len(f.rows) - 1 - conf; ev.append(('pconf', pconf))
            else: play(f, mv(-1) + [(A, 0, 0, 20)] + mv(1)); f.step(A); pconf = len(f.rows) - 1 - conf; ev.append(('pconf', pconf))
            continue
        if bs == 19 and partner == 'hb' and pstart is not None and (len(f.rows) - conf) == pconf + hboff: b = A
        if bs == 13 and fr > 50: ev.append(('menu', fr)); break
        f.step(b)
    return ev
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'pbgrid':
        for off in range(40, 60, 2):
            ev = one(0x12345678, off, 'dn', 0)
            hits = [x for x in ev if x[0] == 'hp']
            print(off, len(hits), hits[:4], [x for x in ev if x[0] == 'bs'][:6], flush=True)
    if mode == 'hbgrid':
        pboff = int(sys.argv[2])
        for off in range(int(sys.argv[3]), int(sys.argv[4])):
            ev = one(0x12345678, pboff, 'hb', off)
            print(off, ev, flush=True)
    if mode == 'turns':
        pboff, hboff, part = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        import random; random.seed(int(sys.argv[5]) if len(sys.argv) > 5 else 1)
        out = []
        for i in range(int(sys.argv[6]) if len(sys.argv) > 6 else 8):
            sd = random.getrandbits(32); ev = one(sd, pboff, part, hboff)
            print('%08x' % sd, ev, flush=True); out.append(dict(seed='%08x' % sd, ev=ev))
        json.dump(out, open('turns_%s.json' % part, 'w'))
