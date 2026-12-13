"""Final Bowser phase 1 end to end with the text read from the capture only (B held or A mashed): print_watch.py gives the
printing / page advances, the shake read gives the seed at tick F0 and the gaps of the read frames; the lightning phases
and the coin are what fits those gaps (all candidates kept), each candidate is carried to the first menu.
usage: fb1_e2e_cap.py CAPDIR RENDERDIR SPEC.json F0 'SEED gaps g1 ..' LASTFRAME"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_fb1 import *
from print_watch import ink_series, events, to_inputs, refine
from quickprint import msg_bytes
C, D, spec, F0 = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3])), int(sys.argv[4])
line = sys.argv[5].split(); F1 = int(sys.argv[6])
s = int(line[0], 16); gaps = [int(g) for g in line[2:]]
tr = json.load(open(D + '/truth.json'))
ev = events(ink_series(C, 0, F1, [415, 52, 1165, 210])); P = to_inputs(ev)
from print_watch import scroll_seen
P = refine(P, ev, msg_bytes(open(os.environ.get('ROM', 'pm-jp.z64'), 'rb').read(), 0x130082), -1, scroll_seen(C, ev, [470, 100, 1110, 190]))
adv = [k for k, e in ev if e == 'advance']; A1, A2, A3 = adv[:3]
M = tr['menu']; TM = M + 2
sh, sp = printing(lambda t: P.get(t, (False, False, False)), A1, A2)
print('capture events', ev, 'A', A1, A2, A3, 'menu frame', M)
cands = []
for p5 in range(5):
    for p30 in range(p5, 30, 5):
        for nc0 in range(F0, F0 + 48):
            x, nc, ok = s, nc0, True
            for i, g in enumerate(gaps):
                t = F0 + i
                for k in range(sh.get(t, 0)): x = rint(x, 10000)[0]
                n = 1 + sp.get(t, 0)
                if t % 30 == p30: x = rint(x, 359)[0]; x = rint(x, 7)[0]; x = rint(x, 359)[0]; n += 3
                elif t % 5 == p5: x = rint(x, 359)[0]; n += 1
                for k in range(sp.get(t, 0)): x = rint(x, 15)[0]
                if t == nc: x, v = rint(x, 100); nc = t + (48 if v >= 70 else 24); n += 1
                x = rint(x, 1)[0]
                if n != g: ok = False; break
            if ok: cands.append((p5, p30, nc0))
S = [int(v, 16) for v in tr['seeds']]; truth = S[M - 1]
res = {}
for c in cands:
    x, ncm = carry(spec, s, c[2], c[0], c[1], A1, A2, A3, TM, shake=sh, speech=sp, t0=F0)
    res.setdefault((x, ncm), []).append(c)
print('phase/coin candidates', len(cands), '-> distinct menu states', len(res))
print('emulator seed before the menu %08x: %s' % (truth, 'among them' if any(k[0] == truth for k in res) else 'NOT FOUND'))
for k, v in sorted(res.items(), key=lambda kv: -len(kv[1]))[:5]: print('  %08x nc+%d from %d candidates %s' % (k[0], k[1], len(v), v[:3]))

by = {}
for (x, ncm) in res: by.setdefault(ncm, set()).add(x)
true_nc = [k[1] for k in res if k[0] == truth]
print('knowing the next coin tick at the menu (the status-bar coin icon restarts its spin on each draw): states per value',
      sorted((k, len(v)) for k, v in by.items())[:12], '... the true one (nc +%s) leaves %s' % (true_nc, [len(by[n]) for n in true_nc]))
