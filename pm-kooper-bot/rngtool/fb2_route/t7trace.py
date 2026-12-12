"""T6 -> T7 on the runner's route (Lakilester alive, Do Nothing), with the T7 Power Bounce, logging every draw (debug core).
DIAGNOSTIC writes: gRandSeed at the T6 menu (setup only). usage (from /tmp/claude-0/pm/bot1):
  M64P_DBG=1 PYTHONPATH=. python3 t7trace.py STATE OUT.json SEEDHEX[,..] DS(comma) [PDELAY]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from route import *
from route_build import TURNS
st, out, seeds, DS = sys.argv[1], sys.argv[2], [int(x, 16) for x in sys.argv[3].split(',')], [int(x) for x in sys.argv[4].split(',')]
PD = int(sys.argv[5]) if len(sys.argv) > 5 else 1
r = Run('t7t', log=True); e = r.e; runs = []
for sd in seeds:
    r.load(st); r.idle(30); r.seed(sd)                     # DIAGNOSTIC: gRandSeed at the T6 menu
    r.charge(0, **TURNS[5][1]); M = r.marks['charge']
    n = 0
    while bstate(e) != 14 and n < 900: r.step(0); n += 1
    menu14 = r.f - M; r.idle(20)
    for b, y, k in [(0, UP, 10), (A, 0, 20), (0, DOWN, 10)]: r.step(b, y); r.idle(k - 1)
    ready = r.f - M; r.idle(PD - 1); P = r.f - M + 1
    r.step(A); k = 0
    while not (k > 100 and bstate(e) == 13) and k < 1500: r.step(0); k += 1
    menu = r.f - M; hp = e.s8(PLAYER_DATA + 2); r.idle(20)
    tmp = '/dev/shm/pmbot/t7t_%d.st' % os.getpid(); e.save(tmp)
    base = [dict(f=x['f'] - M, s0=x['s0'], d=x['d'], bs=x['bs']) for x in r.rows[M:]]
    pbs = []
    for D in DS:
        r.load(tmp); r.idle(0); f0 = r.f; r.power_bounce(D, **TURNS[6][1]); dc = r.marks['pb']
        for i in range(27 * 14 + 100):
            kk = r.f - dc; r.step(A if kk >= 44 and (kk - 44) % 27 == 0 else 0)
        rows = [dict(f=x['f'] - f0, s0=x['s0'], d=x['d'], bs=x['bs']) for x in r.rows]
        pbs.append(dict(D=D, dconf=dc - f0, rolls=sum(1 for x in rows for nm, mx in x['d'] if nm == 'pbroll'), bowser=r.bowser_hp(), rows=rows))
    runs.append(dict(seed='%08x' % sd, P=P, ready=ready, menu14=menu14, menu=menu, hp=hp, ko=r.partner_ko(), rows=base, pb=pbs))
    print('%08x P %d menu14 %d T7menu +%d hp %d ko %s pb %s' % (sd, P, menu14, menu, hp, r.partner_ko(), [(p['D'], p['rolls'], p['bowser']) for p in pbs]), flush=True)
json.dump(runs, open(out, 'w'))
