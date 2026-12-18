"""gl_end: Final Bowser kill-turn arithmetic for the 10 HP / P-Up D-Down / Damage Dodge phase 2 plan. Power Bounce hits: the cap chances
c0 = 2v, c_k = floor(c_(k-1) v / 100), roll 0..100 must be <= c_k; the hit after a failed roll lands; damage max(1, B - k).
Shell Shot (Parakarry Super): 6 - defense 2 = 4 per turn (emulator: always hit Bowser). usage: killmath.py"""
import itertools
def dist(v, B, maxn=12):
    c = 2 * v; p = []
    for k in range(maxn): p.append(min(1.0, (c + 1) / 101)); c = c * v // 100
    out = {}; reach = 1.0
    for n in range(2, maxn):                    # n hits: rolls 0..n-3 pass, roll n-2 fails
        pn = reach * (1 - p[n - 2]); out[n] = pn; reach *= p[n - 2]
    out[maxn] = reach
    return {sum(max(1, B - k) for k in range(n)): 0 for n in out} and {n: (q, sum(max(1, B - k) for k in range(n))) for n, q in out.items()}
def dmgdist(v, B):
    d = {}
    for n, (q, dm) in dist(v, B).items(): d[dm] = d.get(dm, 0) + q
    return d
def conv(a, b):
    o = {}
    for x, p in a.items():
        for y, q in b.items(): o[x + y] = o.get(x + y, 0) + p * q
    return o
P1 = dmgdist(50, 6)                     # phase 1 turns: Ultra 3 + Mega Rush 4 + P-Up D-Down 1 - defense 2
HP2 = {99 - k: p for k, p in conv(P1, P1).items()}
P2 = dmgdist(60, 6)                     # phase 2 bounces at 1 HP (no charge, no Turbo Charge)
print('phase 1 turn damage', {k: round(v, 3) for k, v in sorted(P1.items())})
print('phase 2 HP', {k: round(v, 3) for k, v in sorted(HP2.items())}, 'mean', round(sum(k * v for k, v in HP2.items()), 1))
print('phase 2 turn damage (B 6, v 60)', {k: round(v, 4) for k, v in sorted(P2.items())})
def p_kill(hp, turns, shots, fixed=None):
    """P(the bounces of `turns` turns + `shots` Shell Shots >= hp); fixed: a list of per-turn minimum hit counts (manipulated: exactly that count's damage)"""
    if fixed:
        dm = 4 * shots + sum(sum(max(1, 6 - k) for k in range(n)) for n in fixed); return 1.0 if dm >= hp else 0.0
    d = {0: 1.0}
    for i in range(turns): d = conv(d, P2)
    return sum(p for x, p in d.items() if x + 4 * shots >= hp)
for label, turns, shots in (('by T3 (bounces T2, T3; shots T1-T3)', 2, 3), ('by T4 Mario (bounces T2-T4; shots T1-T3)', 3, 3), ('by T4 Parakarry (+ the T4 shot)', 3, 4)):
    blind = sum(p * p_kill(h, turns, shots) for h, p in HP2.items())
    print(label, 'blind', round(blind, 3))
print('damage per manipulated count (B 6): ', {n: sum(max(1, 6 - k) for k in range(n)) for n in range(3, 9)})
for hp in (57, 60, 63, 65, 67, 69):
    need = []
    for combo in itertools.product(range(3, 9), repeat=3):
        if 16 + sum(sum(max(1, 6 - k) for k in range(n)) for n in combo) >= hp: need.append(combo)
    best = min(need, key=lambda c: (max(c), sum(c))) if need else None
    need3 = [c for c in itertools.product(range(3, 12), repeat=2) if 12 + sum(sum(max(1, 6 - k) for k in range(n)) for n in c) >= hp]
    print('HP', hp, ': by T4 (with the T4 shot) easiest counts', best, '| by T3 possible:', bool(need3))
