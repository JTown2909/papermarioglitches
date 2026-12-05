"""Turn a hammer_predict_capture.py log into a per-hit event template for hammer_predict.py.
Each general-heap malloc in the log gets an identity (hit, ordinal within that hit); each free is resolved to the
malloc it frees (by replaying the log on heapsim from the captured start heap), and stored relative to the hit it
happens in: ('f', dhit, ord) frees the block made by malloc #ord of hit (n - dhit).  Frees of blocks that existed
before the capture are kept as ('fpre', addr).  Callers are named from the decomp JP symbol file (passed as data).
usage: python3 -I hammer_predict_template.py CAPTURE.json SYMBOLS.txt OUT.json [TEMPLATE_HIT]
TEMPLATE_HIT (default: the second-to-last full hit) is the hit whose events become the repeating template."""
import json, os, re, sys, bisect
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heapsim import Heap, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL

cap = json.load(open(sys.argv[1]))
# env GROUP=k: treat k consecutive captured presses as one "hit" (mashing: one hammer swing spans several presses)
G = int(os.environ.get('GROUP', '1'))
if G > 1:
    for ev in cap['events']: ev['hit'] = (ev['hit'] - 1) // G + 1
    cap['rows'] = [dict(r, hit=r['hit'] // G) for r in cap['rows'] if r['hit'] % G == 0]
    cap['pattern'] += ' (%d presses per hit)' % G
syms = []
for l in open(sys.argv[2]):
    m = re.match(r'\s*(\w+)\s*=\s*0x([0-9A-Fa-f]+);.*type:func', l)
    if m: syms.append((int(m.group(2), 16), m.group(1)))
syms.sort(); SA = [a for a, n in syms]
def name(addr):
    if 0xE0000000 <= addr < 0xE1000000: return 'effect_overlay@%x' % addr
    i = bisect.bisect_right(SA, addr) - 1
    if i < 0 or addr - SA[i] > 0x4000: return hex(addr)
    return '%s+0x%x' % (syms[i][1], addr - SA[i])

full = [r['hit'] for r in cap['rows'] if r['polls'] > 0]
th = int(sys.argv[4]) if len(sys.argv) > 4 else (full[-2] if len(full) >= 2 else full[-1])
hit_start = {r['hit']: (cap['rows'][i - 1]['step'] if i else 0) for i, r in enumerate(cap['rows'])}
# time unit: game frames when the capture recorded them (frames[step]), else steps
FR = cap.get('frames')
def tick(step, ev=None):
    if FR is None: return step
    return ev['frame'] if ev is not None else FR[step]
end_step = hit_start[th + 1] if th + 1 in hit_start else cap['rows'][-1]['step']
T = tick(end_step) - tick(hit_start[th]) if FR is None or end_step < len(FR) else 2 * (end_step - hit_start[th])
# 1. replay the log to give every malloc an identity and find its free
nodes = {int(k, 16): v for k, v in cap['start_nodes'].items()}
h = Heap(nodes, HEAD_GENERAL, cap['start_next_id'])
owner, allm = {}, []          # allm: [step, seq, kind, gid, size, who, tag, free_step or None]
seq = 0
for ev in cap['events']:
    seq += 1
    if ev['pc'] in (MALLOC, MALLOC_TAIL):
        r = h.malloc(ev['a1']) if ev['pc'] == MALLOC else h.malloc_tail(ev['a1'])
        who = name(ev['caller']) if ev['caller'] else name(ev['ra'])
        m = [tick(ev['step'], ev), seq, 'm' if ev['pc'] == MALLOC else 'mt', len(allm), ev['a1'], who, ev['tag'], None, None, ev['hit']]
        allm.append(m)
        if r: owner[r] = m
    elif ev['pc'] == FREE:
        m = owner.pop(ev['a1'], None)
        if m: m[7], m[8] = tick(ev['step'], ev), seq
        h.free(ev['a1'])
    elif ev['pc'] == REALLOC:
        h.realloc(ev['a1'], ev['a2'])
# 2. hit-locked vs ambient: a (size, caller) key that occurs the same number of times in every full hit
#    (2..last-1) is hit-locked; anything else (an effect in the room on its own timer) is ambient
inner = [k for k in full if 1 < k < full[-1]] or full
# an effect instance (0x14) and an effect graphics load are keyed by the effect data malloc that follows them
def key(i):
    m = allm[i]
    if m[4] in (0x14, 0x20) or 'remove_effect' in m[5] or 'load_effect' in m[5]:
        for j in range(i + 1, min(i + 4, len(allm))):
            if 'effect_overlay' in allm[j][5]: return (m[4], m[5], allm[j][4], allm[j][5])
    return (m[4], m[5])
for i, m in enumerate(allm): m.append(key(i))
cnt = {}
for m in allm:
    cnt.setdefault(m[10], {}).setdefault(m[9], 0)
    cnt[m[10]][m[9]] += 1
locked = {k for k, v in cnt.items() if len({v.get(hh, 0) for hh in inner}) == 1 and v.get(inner[0], 0) > 0}
# env AMBIENT_DATA=0xdc: force the effect with that data size (and its instance/graphics) to be ambient, for patterns
# where it happens to occur once per hit (e.g. hit + pause)
if os.environ.get('AMBIENT_DATA'):
    ad = int(os.environ['AMBIENT_DATA'], 0)
    locked = {k for k in locked if not (k[0] == ad or (len(k) == 4 and k[2] == ad))}
# short-lived blocks (freed within 4 ticks, e.g. draw_msg's 0x400 text buffers) stay with the hit they occur in
for m in allm:
    if m[7] is not None and m[7] - m[0] <= 4: m[10] = ('transient',) + m[10]
    if m[10][0] == 'transient': locked.add(m[10])
def tl_of(ms, t0):
    out = []
    for i, m in enumerate(ms):
        out.append([m[0] - t0, m[1], m[2], i, m[4], m[5], m[6]])
        if m[7] is not None: out.append([m[7] - t0, m[8], 'f', i])
    out.sort(key=lambda x: (x[0], x[1]))
    return out
tl = tl_of([m for m in allm if m[9] == th and m[10] in locked], tick(hit_start[th]))
amb = [m for m in allm if m[10] not in locked]
ambient, aper, aphase = [], None, None
if amb:
    # occurrences = clusters of ambient mallocs (gap > 3 steps starts a new one); use the last fully freed cluster
    cl = [[amb[0]]]
    for m in amb[1:]:
        (cl[-1].append(m) if m[0] - cl[-1][-1][0] <= (6 if FR else 3) else cl.append([m]))
    starts = [c[0][0] for c in cl]
    if len(starts) > 1:
        d = sorted(b - a for a, b in zip(starts, starts[1:]))
        aper = d[len(d) // 2]
    use = [c for c in cl if all(m[7] is not None for m in c)] or cl
    c = use[-1]
    ambient = tl_of(c, c[0][0])
    t0 = tick(0)
    aphase = (starts[0] - t0) % aper if aper else starts[0] - t0
    print('ambient (not hit-locked) allocation groups at steps', starts, 'period', aper, 'phase', aphase,
          'sizes', [hex(m[4]) for m in c])
# prologue: everything the capture did before the template hit (hits 1..th-1, ambient included), times shifted so that
# the template hit starts at (th-1)*T; replayed as is when predicting from the capture's own start heap
sh = tick(hit_start[th]) - tick(0) - (th - 1) * T
pro = tl_of([m for m in allm if m[9] < th], tick(0) + sh)
freed = {x[3] for x in tl if x[2] == 'f'}
sizes = {}
for x in tl:
    if x[2] in ('m', 'mt'):
        key = '%s size 0x%x' % (x[5], x[4])
        sizes.setdefault(key, [0, 0]); sizes[key][0] += 1
        if x[3] not in freed: sizes[key][1] += 1
leak = sum(((x[4] + 15) & ~15) + 16 for x in tl if x[2] in ('m', 'mt') and x[3] not in freed)
print('template hit', th, 'period', T, 'steps; hit-locked mallocs', sum(1 for x in tl if x[2] != 'f'),
      'freed', len(freed), 'never freed in the capture:', leak, 'bytes per hit')
print('hit-locked mallocs in the template hit (count, never freed):')
for k, v in sorted(sizes.items(), key=lambda kv: -kv[1][0]): print('  %3d %3d  %s' % (v[0], v[1], k))
json.dump({'capture': sys.argv[1], 'pattern': cap['pattern'], 'template_hit': th, 'period': T, 'timeline': tl,
           'ambient': ambient, 'prologue': pro, 'prologue_hits': th - 1, 'ambient_period': aper, 'ambient_phase': aphase,
           'leak_per_hit': leak, 'unit': 'frames' if FR else 'steps', 'start_nodes': cap['start_nodes'], 'start_next_id': cap['start_next_id'],
           'rows': cap['rows']}, open(sys.argv[3], 'w'))
