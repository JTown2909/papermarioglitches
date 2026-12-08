"""fixtures/lk_charge_turns.json for test_high_caps_lkcharge.js, from lc_turn.py logs (T1 Super Charge -> partner Do Nothing ->
Lakilester's turn -> T2 menu) and lc_log.py logs (the rays with the flowers):
  turns: per turn the state at the start of rays frame 48 (s48), the next coin frame then (nc48), turn 2's flower spawns
         [rays frame, x, seed at the start of that frame] and coin draws [rays frame, value] from Mario's T2 menu on
  rays:  per logged Super Charge [a (state after effect A's base draw), f1 (first spawn frame >= 0), q (first coin), seed at the
         start of frame 48, next coin, next flower] for kernel.c lkend
usage: python3 lc_fixture.py OUT.json TURN.json... -- RAYLOG.json..."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lc_model import ri, r100, sim
args = sys.argv[2:]; k = args.index('--'); turns, rays = args[:k], args[k + 1:]
T = []
for fn in turns:
    d = json.load(open(fn)); L = d['log']; m = d['marks']; c = m['charge'] + 13
    co = [(f - c, v) for f in range(c, len(L)) for a, mx, v in L[f]['c'] if a == '0x80146d54']
    nc48 = next(f for f, v in co if f >= 48)
    fl = [[f - c, v, L[f]['s0']] for f in range(m['menu2'], len(L)) for a, mx, v in L[f]['c'] if a == '0x802d46e0' and mx == 250]
    T.append({'name': os.path.basename(fn), 's48': L[c + 48]['s0'], 'nc48': nc48, 'menu2': m['menu2'] - c, 'flowers': fl,
              'coins': [[f, v] for f, v in co if f >= m['menu2'] - c]})
Rr = []
for fn in rays:
    for R in json.load(open(fn)):
        L = R['L']; c = next(i for i, f in enumerate(L) if any(x[0] == '0xe00d6160' for x in f['c']))
        nf = nc = None
        for i in range(c):
            for a_, mx, v in L[i]['c']:
                if a_ == '0x802d46e0' and mx == 20: nf = i + 20 + v - c
                if a_ == '0x80146d54': nc = i + (48 if v >= 70 else 24) - c
        s = L[c]['s0']
        for a_, mx, v in L[c]['c']:
            s, _ = r100(s) if mx == 100 else ri(s, 1000) if mx == 1 else ri(s, mx)
            if a_ == '0xe00d6160': break
        out, nf48, nc48 = sim(L[c]['s0'], nf, nc, 48)
        assert all(out[n] == L[c + n]['s1'] for n in range(48))
        Rr.append([s, nf, nc, out[47], nc48, nf48])
json.dump({'note': 'emulator (JP, debug core), battle 0x1905, Mario Super Charge (badge 0x10C), Sushie out; high_caps/laki_charge', 'turns': T, 'rays': Rr}, open(sys.argv[1], 'w'))
print(len(T), 'turns,', len(Rr), 'rays')
