"""Duplighosts (MSG_CH8_002B, kpa_53) end to end with B held, from the capture: "いやぁ〜ん! / やめて〜〜っ!! / クッパさまぁ〜〜〜っ!!!"
(27 shaking glyphs, 3 lines) read with a learnt layout (layout_read.py, CLIP=draw: the closing bubble hides glyphs but they
are still drawn), the 2^32 search, then carry_dup.carry for every next-coin tick, Heart Block sparkle phase and load variant
of every template given (dup_spec.json = normal core without video, dup_spec_v.json = glide64; the console's load packing is
not known, so both are carried).
Here the shake block is the first thing in its emulator frame: capture frame k shows the block that starts frame k, so the
found seed is the seed before frame F0 (frame 2 shows 26 glyphs, 3 all 27, 4 the bubble closing).
H (the third hammer swing's B tap) and M (the first menu) come from the run's log here; on the console both are on screen.
usage: dup_e2e_cap.py CAPDIR LOG.json LAYOUT.json LAYOUTCAPDIR LAYOUTREF F0 F1 SPEC.json [SPEC.json ...]"""
import sys, json, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_dup import carry, anchors, coin_ticks, run_torch
C, LOG, LJ, LD, LREF, F0, F1 = sys.argv[1:6] + [int(v) for v in sys.argv[6:8]]
here = os.path.dirname(os.path.abspath(__file__))
cons = subprocess.run([sys.executable, here + '/layout_read.py', C, str(F0), str(F1), LJ, LD, LREF], capture_output=True, text=True,
                      check=True, env=dict(os.environ, CLIP='draw'))
SS = os.environ.get('SS', './shake_search2')
out = subprocess.run([SS, '27', '1', '40', cons.stdout.strip()], capture_output=True, text=True, check=True).stdout.split('\n')
seeds = [l.split() for l in out if l.strip()]
print('search:', [' '.join(l) for l in seeds])
run = json.load(open(LOG)); R = run['rows']; H, G, M = anchors(run); ft, cs = coin_ticks(R)
truth = R[M]['s0']; tnc = next((c - ft[M] for c in cs if c >= ft[M]), None)
print('H %d M %d (M - G %d); emulator seed before frame %d: %08x; true sparkle phase %d, first coin tick %s' % (
    H, M, M - G, F0, R[F0]['s0'], run_torch(run)[0], next(c for c in cs if c >= F0)))
res = {}
for l in seeds:
    s = int(l[0], 16)
    for sp in sys.argv[8:]:
        spec = json.load(open(sp))
        for lv in range(len(spec['loads'].get(str(M - G), []))):
            for TP in range(1, 51):
                for nc in range(F0, F0 + 48):
                    res.setdefault(carry(spec, s, nc, H, M, TP, F0=F0, lv=lv), []).append((os.path.basename(sp), lv, TP, nc))
print('-> %d menu states, %d distinct seeds' % (len(res), len({k[0] for k in res})))
hit = [(('%08x' % k[0], k[1]), v[:4]) for k, v in res.items() if k[0] == truth and (tnc is None or k[1] == tnc)]
print('emulator before the menu %08x next coin +%s: %s' % (truth, tnc, 'FOUND ' + str(hit) if hit else 'NOT FOUND'))
by = {}
for (x, ncm) in res: by.setdefault(ncm, set()).add(x)
print('states per next-coin value:', sorted((k, len(v)) for k, v in by.items()))
