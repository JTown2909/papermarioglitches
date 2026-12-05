"""Offline planner: sequences of primitive actions from the base state (ub.st: Mario under the Super Block),
each modelled as the heap events it causes (apglib_model rules, measured in data/omo11/apglib_actions*.json),
simulated with heapsim; predicts the APG menu address and the owner of its id word (menu+0x108) for every wait W
before the jump.  Prints/logs sequences that put a 3-part effect instance exactly at menu+0x100 (id 3).
No emulator.  usage: apglib_plan.py SEED N OUT.jsonl     env INFO (apglib_baseinfo.py json with 'nodes'),
WMAX (default 60), MAXA (default 5), START=x,z (Mario's start; -216.5,-108.1 for ah22.st with
apglib_ah22_info.json)
Model of each action (t = its first step; dust = walking dust 0x78 at +0,+5,... while moving at full stick):
  goto x,z : n = ceil(dist/4.55) steps, dust          walk yaw n mag : n steps, dust if mag >= 80
  jog yaw n mag : n steps, dust if mag >= 80           hop k w : k+w steps, nothing
  njump w / mjump yaw w : 5+w steps, landing dust 0xCC (3 parts) at +13 (not under the block)
  hammer face w : 2+2+w steps ('none': 2+w), at +4 (+2): 0x168 (5 steps) + swing effect 0x16C, or 0xD0 (3 parts)
                  when facing the back wall at z <= -130
  wait n
then the walk back under the block (goto), wait W, jump."""
import json, math, os, random, sys
from apglib_model import prepare, predict_from, describe, is_bombette, LIFE

TX, TZ = -115.0, -112.0
SPEED = 4.55
X0, X1, Z0, Z1 = -225.0, -95.0, -137.0, -86.0
SPOTS_X = list(range(-205, -95, 10)); SPOTS_Z = [-140, -125, -112, -100, -88]
YAWV = {0: (0, -1), 90: (1, 0), 180: (0, 1), 270: (-1, 0)}   # world yaw -> (dx, dz)


def clamp(x, z):
    return min(max(x, X0), X1), min(max(z, Z0), Z1)


def model(seq, start=(-116.6, -111.5)):
    """-> (extra events [(t, kind, dsz)], T = step when Mario is back under the block, ok)"""
    t, (x, z) = 0, start
    ev = []
    def dust(t0, n):
        for k in range(0, n, 5): ev.append((t0 + k, 'fx', 0x78))
    for a in list(seq) + [('goto', TX, TZ)]:
        k = a[0]
        if k == 'goto':
            tx, tz = clamp(a[1], a[2]); d = math.hypot(tx - x, tz - z); n = int(math.ceil(d / SPEED)) if d > 1.5 else 0
            dust(t, n); t += n; x, z = tx, tz
        elif k in ('walk', 'jog'):
            n, mag = a[2], (a[3] if len(a) > 3 else 80)
            if mag >= 80: dust(t, n)
            if k == 'walk':
                sp = SPEED if mag >= 80 else 1.8 * mag / 30
                dx, dz = YAWV[a[1] % 360]; x, z = clamp(x + dx * sp * n, z + dz * sp * n)
            t += n
        elif k == 'hop':
            t += a[1] + (a[2] if len(a) > 2 else 25)
        elif k in ('njump', 'mjump'):
            if abs(x - TX) < 25 and abs(z - TZ) < 25: return ev, t, False   # would hit the block
            w = a[-1] if len(a) > 1 else 30
            ev.append((t + 13, 'fx', 0xCC)); t += 5 + w
            if w < 10: return ev, t, False
        elif k == 'hammer':
            w = a[2] if len(a) > 2 else 20
            off = 2 if a[1] == 'none' else 4
            if a[1] == 'back': z = max(z - 4, Z0)
            wall = a[1] == 'back' and z <= -130
            ev.append((t + off, 'm168', None)); ev.append((t + off, 'fx', 0xD0 if wall else 0x16C))
            t += off + w
        elif k == 'wait':
            t += a[1]
    return ev, t, True


def rand_seq(Rn, maxa):
    def act():
        k = Rn.random()
        if k < 0.3: return ('goto', Rn.choice(SPOTS_X), Rn.choice(SPOTS_Z))
        if k < 0.38: return ('walk', Rn.choice([0, 90, 180, 270]), Rn.choice([2, 4, 6, 10]), Rn.choice([30, 80]))
        if k < 0.55: return ('hammer', Rn.choice(['back', 'front', 'left', 'right', 'none']), Rn.choice([5, 12, 20]))
        if k < 0.6: return ('hop', Rn.choice([1, 2, 3]), Rn.choice([10, 25]))
        if k < 0.8: return ('njump', Rn.choice([10, 20, 30]))
        return ('wait', Rn.choice([2, 5, 10, 20, 35]))
    return [act() for i in range(Rn.randint(1, maxa))]


START = tuple(float(v) for v in os.environ.get('START', '-116.6,-111.5').split(','))

def evaluate(nodes, info, seq, wmax):
    ev, T, ok = model(seq, START)
    if not ok: return None
    prep = prepare(nodes, [], 0, info)
    out = []
    for W in range(wmax):
        r = predict_from(prep, 0, T + W, sparkle_phase=info.get('sparkle'), extra=ev)
        out.append((W, r))
    return T, out


if __name__ == '__main__':
    seed, N, outp = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    info = json.load(open(os.environ.get('INFO', '/home/user/papermarioglitches/pm-kooper-bot/data/omo11/apglib_ub_info.json')))
    nodes = {int(k, 16): v for k, v in info['nodes'].items()}
    WMAX = int(os.environ.get('WMAX', '60')); MAXA = int(os.environ.get('MAXA', '5'))
    Rn = random.Random(seed)
    fo = open(outp, 'a'); nh = 0; hist = {}; menus = {}
    for n in range(N):
        seq = rand_seq(Rn, MAXA)
        res = evaluate(nodes, info, seq, WMAX)
        if res is None: continue
        T, out = res
        hits = [W for W, r in out if is_bombette(r)]
        for W, r in out:
            for off in r.get('fx3_offs', []): hist[off] = hist.get(off, 0) + 1
            menus[r['menu']] = menus.get(r['menu'], 0) + 1
        if hits:
            nh += 1
            r = dict(out[hits[0]][1])
            fo.write(json.dumps({'seq': seq, 'T': T, 'hits': hits, 'pred': describe(r)}) + '\n'); fo.flush()
            print('HIT', seq, 'T', T, 'W', hits, describe(r), flush=True)
    print('done', N, 'sequences,', nh, 'with predicted id 3', flush=True)
    print('menu addresses (count over sequence x W):', ', '.join('%X:%d' % kv for kv in sorted(menus.items(), key=lambda kv: -kv[1])[:12]))
    print('stale 3-part instance offsets from the menu (count):', ', '.join('%+X:%d' % kv for kv in sorted(hist.items())))
