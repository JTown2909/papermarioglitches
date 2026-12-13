"""Jr. Troopa (MSG_CH8_005A) end to end with B held, from the capture only: the page-2 line "マリオっ 見つけたゼーーーーーっっっ"
read with a learnt layout (layout_read.py) over capture frames F0..F1, the 2^32 search (shake_search2, per-frame glyph ranges),
then the carry to the first menu (carry_nc.py) for every next-coin tick and every template given (the cores pack the battle
load's ticks into frames differently: jr_spec.json = normal core without video, jr_spec_v.json = with glide64; the console's
packing is not known, so both are carried and the battle coin / first shine pick).
Frame numbering: capture frame k shows the shake block drawn at the end of emulator frame k-1, R = frame 0 = the frame 005A
starts printing (frame 1 shows page 1's first glyphs); page 2 is complete in frame 7 (glyphs 0..8 in 6, the closing bubble
clips glyph 0 in 8). The block shown in frame F1 ends at the seed before emulator frame F1's draws.
usage: jr_e2e_cap.py CAPDIR RENDERDIR LAYOUT.json LAYOUTCAPDIR LAYOUTREF F0 F1 SPEC.json [SPEC.json ...]"""
import sys, json, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_nc import carry
from carry_fb1 import adv
C, D, LJ, LD, LREF, F0, F1 = sys.argv[1:6] + [int(v) for v in sys.argv[6:8]]
here = os.path.dirname(os.path.abspath(__file__))
cons = subprocess.run([sys.executable, here + '/layout_read.py', C, str(F0), str(F1), LJ, LD, LREF], capture_output=True, text=True, check=True)
print(cons.stderr.strip())
SS = os.environ.get('SS', './shake_search2')
out = subprocess.run([SS, '17', '1', '40', cons.stdout.strip()], capture_output=True, text=True, check=True).stdout.split('\n')
seeds = [l.split() for l in out if l.strip()]
print('search:', [' '.join(l) for l in seeds])
blocks = {}
for c in cons.stdout.strip().split('; '):
    if c.startswith('F'): j, k0, n = map(int, c.split()[1:]); blocks[j] = n
tr = json.load(open(D + '/truth.json')); S = [int(v, 16) for v in tr['seeds']]; M = tr['menu']
truth = S[M - 1]; tnc = next((c - M for c in tr.get('coins', []) if c >= M), None)
res = {}
for l in seeds:
    s = int(l[0], 16); gaps = [int(g) for g in l[2:]]
    n = sum(2 * blocks[j] for j in blocks) + sum(gaps)       # through the last read block: the seed before emulator frame F1
    for i in range(n): s = adv(s)
    print('seed %s -> before frame %d: %08x (emulator %08x)' % (l[0], F1, s, S[F1 - 1]))
    for sp in sys.argv[8:]:
        spec = json.load(open(sp))
        for nc in range(F1, F1 + 48): res.setdefault(carry(spec, s, nc, M, F1), []).append((os.path.basename(sp), nc))
print('menu frame', M, '-> %d menu states, %d distinct seeds' % (len(res), len({k[0] for k in res})))
hit = [(k, v) for k, v in res.items() if k[0] == truth and (tnc is None or k[1] == tnc)]
print('emulator before the menu %08x next coin +%s: %s' % (truth, tnc, 'FOUND ' + str(hit) if hit else 'NOT FOUND'))
by = {}
for (x, ncm) in res: by.setdefault(ncm, set()).add(x)
print('states per next-coin value (the battle coin icon restarts its spin on each draw):', sorted((k, len(v)) for k, v in by.items()))
