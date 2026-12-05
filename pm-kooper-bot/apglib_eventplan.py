"""Event-level planner (idealised, offline): random schedules of the effect events Mario can cause, applied to the
base heap with the apglib_model rules, jump at J; reports schedules that give a 3-part instance at menu+0x100.
It ignores movement constraints and Goompa, so a hit is a target to realise, not an input sequence; no hit over
many schedules says the base heap cannot do it with these effect types.
Elements: dust burst (walking dust at t, t+5, ... n of them), landing dust 0xCC at t, wall swing (0x168 + 0xD0 at t),
air swing (0x168 + 0x16C at t).
usage: apglib_eventplan.py INFO.json SEED N [TMAX]"""
import json, random, sys
from apglib_model import prepare, predict_from, describe, is_bombette
info = json.load(open(sys.argv[1])); seed, N = int(sys.argv[2]), int(sys.argv[3])
TMAX = int(sys.argv[4]) if len(sys.argv) > 4 else 120
nodes = {int(k, 16): v for k, v in info['nodes'].items()}
Rn = random.Random(seed)
prep = prepare(nodes, [], 0, info)
hits = 0; offs = {}
for n in range(N):
    ev = []; desc = []
    for k in range(Rn.randint(1, 6)):
        t = Rn.randrange(TMAX); kind = Rn.random()
        if kind < 0.4:
            m = Rn.randint(1, 6); ev += [(t + 5 * i, 'fx', 0x78) for i in range(m)]; desc.append(('dust', t, m))
        elif kind < 0.7: ev.append((t, 'fx', 0xCC)); desc.append(('land', t))
        elif kind < 0.85: ev += [(t, 'm168', None), (t, 'fx', 0xD0)]; desc.append(('wall', t))
        else: ev += [(t, 'm168', None), (t, 'fx', 0x16C)]; desc.append(('swing', t))
    last = max(e[0] for e in ev)
    J = last + Rn.randint(-5, 40)
    if J < 1: continue
    r = predict_from(prep, 0, J, sparkle_phase=info.get('sparkle'), extra=[e for e in ev if e[0] < J])
    for o in r.get('fx3_offs', []): offs[o] = offs.get(o, 0) + 1
    if is_bombette(r):
        hits += 1
        print('HIT J', J, sorted(desc, key=lambda d: d[1]), describe(r), flush=True)
print('done', N, 'schedules,', hits, 'hits; stale fx3 offsets:', ', '.join('%+X:%d' % kv for kv in sorted(offs.items())))
