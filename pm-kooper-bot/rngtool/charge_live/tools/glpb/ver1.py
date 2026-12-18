"""DIAGNOSTIC: ver.py for one (seed, d): the draws vs gbm. usage: ver1.py STATE CFG SEED D [LEAD]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from gbm import *
from cfgs import CFG
ST, name, seed, d = sys.argv[1], sys.argv[2], int(sys.argv[3], 16), int(sys.argv[4]); LEAD = int(sys.argv[5]) if len(sys.argv) > 5 else 2; cfg = CFG[name]
e = new_emu('v1'); e.load(ST); e.step(0, 0, 0, 2); e.w32(SEED, seed); e.w32(SEED2, seed); e.dbg_log(1); e.dbg_events()
H0, P = cfg['H0'], cfg['P']; press = {d} | {d + H0 - LEAD + P * k for k in range(60)}; act = []; s = seed; last = [x['hp'] for x in enemies(e)]; hpd = []
for f in range(d + H0 + P * 12):
    e.step(A if f in press else 0, 0, 0, 2)
    for c in e.dbg_events():
        mx = sval(c['a0']); s, v = rand_int(s, mx)
        if c['ra'] != STEP_RA: act.append((f, mx, hex(c['ra'])[-4:], v))
    hp = [x['hp'] for x in enemies(e)]
    if hp != last: hpd.append((f - d, last, hp))
    last = hp
    if f > d + H0 and bstate(e) not in (17, 18): break
coin = [x[0] for x in act if x[2] == '6d54']
for nc in range(49):
    tr = []; n = bounces(seed, nc, d, cfg, tr); a2 = [(x[0], x[1]) for x in act if x[0] <= (tr[-1][0] if tr else 0)]
    if tr[:len(a2)] == a2 or (coin and nc == coin[0]):
        i = next((i for i, (p, q) in enumerate(zip(tr, a2)) if p != q), None)
        print('nc', nc, 'model hits', n, 'first diff', i, tr[i - 2:i + 3] if i else None, a2[i - 2:i + 3] if i else None); break
print('hp', hpd)
print('acts after d', [x for x in act if x[0] >= d + H0 - 2 and x[2] != '6d54'][:40])
