"""fixtures/bl_charge_turns.json for test_high_caps_blcharge.js from bl_turn.py logs (emulator: Charge -> partner -> Blooper's turn ->
turn 2's menu): per run the seed at the rays' frame 0, turn 2's menu frame (menu2, from frame 0) and turn 2's coin draws [frame from frame 0, value, seed before the draw].
usage: python3 bl_fixture.py OUT.json LOG.json [...]"""
import sys, json
MUL = 0x5D588B65
def adv(s): return (s * MUL + 1) & 0xFFFFFFFF
def internal(s, mx):
    d = 0xFFFFFFFF // (mx + 1) or 1
    while True:
        s = adv(s); v = s // d
        if v <= mx: return s, v
def rand_int(s, mx):
    mx = abs(mx)
    if mx == 0: return s, 0
    if mx == 1: s, v = internal(s, 1000); return s, int(v >= 501)
    if mx == 100: s, v = internal(s, 1009); return s, v // 10
    return internal(s, mx)
runs = []
for fn in sys.argv[2:]:
    d = json.load(open(fn)); L, m = d['log'], d['marks']
    if 'menu2' not in m: continue
    c = m['charge'] + 13; coins = []
    for f in range(m['menu2'], len(L)):
        s = L[f]['s0']
        for ra, mx, val in L[f]['c']:
            if ra == '0x80146d54': coins.append([f - c, val, s])
            s, _ = rand_int(s, mx)
    runs.append({'name': '%08x' % d['seed'], 'seed0': L[c]['s0'], 'menu2': m['menu2'] - c, 'coins': coins})
json.dump(runs, open(sys.argv[1], 'w'))
print(len(runs), 'runs;', [(r['name'], len(r['coins']), sum(1 for x in r['coins'] if x[1] >= 70)) for r in runs])
