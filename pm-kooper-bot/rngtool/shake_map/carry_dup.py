"""Duplighosts (MSG_CH8_002B, kpa_53) with B held through the text: carry from the read to the first menu (nc_log.py logs,
TEXTB=1). Three anchors:
  - frames [0, H) from the read frame R (002B, 002C's scene);
  - frames [H, G) from H = the third hammer hit's B tap (visible as the swing; G = H + 150 is the game-mode change);
  - the battle load G .. M: M - G is 49-52 frames (the load's grid), about M - G + 2 ticks and 2 extra draws, but how the
    ticks and draws fall into frames depends on the grid and the core, so the spec keeps every load variant seen per M - G
    value (M from the capture) and the carry tries each (lv).
On top: the status-bar coin (24 / 48-tick schedule) and the Heart Block's sparkle (the "torches": entity_HeartBlockContent_anim_idle
calls fx_stars_shimmer, 12 draws, every 50 frames - but its timer only runs while gOverrideFlags == 0, i.e. while player input
is enabled (DisablePlayerInput sets GLOBAL_OVERRIDES_40). The flag changes after the entity update, so with B held the timer
runs on frames [R + 21, H + 5) and [H + 41, G + 2) (the frames after those whose gOverrideFlags reads 0). The
sparkle's phase is set by the room load (the time spent in the room before the read), so it is one more unknown: TP = how many
timer frames from R + 21 up to and including the first sparkle (1..50). On a shared frame the sparkle draws after the
coin.
usage: carry_dup.py fit OUT.json RUN.json [...]  |  carry_dup.py check SPEC.json RUN.json [...]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carry_fb1 import rint, adv
from carry_nc import coin_ticks


def ticks_of(r):
    """main-loop ticks of a logged frame; the frame where the counter resets (battle load) runs one tick per draw here (2 in
    kpa_53: the coin schedule across the load needs it)"""
    return max(1, r['n'] - r['coin']) if r['ticks'] > 8 else r['ticks']


def coin_ticks(rows):
    T = 0; ft = {}; cs = []
    for r in rows:
        ft[r['f']] = T
        if r['coin']: cs.append(T + max(ticks_of(r) - 1, 0))
        T += ticks_of(r)
    return ft, cs

TORCH, OV0, OV1, OV2, OV3 = 12, 21, 5, 41, 2


def anchors(run):
    R = run['rows']
    G = next(x['f'] for x in R if x['gm'] != 4)
    H = next(x['f'] for x in R if x['f'] > 10 and x['b'] & 0x40 and R[x['f'] - 1]['ws'] == 0)
    return H, G, run['menu']


def enabled(f, H, G):
    """the sparkle timer runs on frame f"""
    return OV0 <= f < H + OV1 or H + OV2 <= f < G + OV3


def torch_frames(TP, H, G):
    c = 0; out = []
    for f in range(G + OV3):
        if enabled(f, H, G):
            c += 1
            if c >= TP and (c - TP) % 50 == 0: out.append(f)
    return out


def run_torch(run):
    """the run's sparkle frames: the 13+ frames that are not in every run's template -> TP that explains them"""
    H, G, M = anchors(run); R = run['rows']
    for TP in range(1, 51):
        tf = torch_frames(TP, H, G)
        if all(R[f]['n'] - R[f]['coin'] >= TORCH + 1 for f in tf): return TP, tf
    raise SystemExit('no sparkle phase fits')


def norm(qs, ks):
    """a frame boundary that falls between a tick and its step draw (q < k: emulation jitter in the load) -> move the draw
    back from the next frame, so runs with the same draws per tick get the same template"""
    qs = list(qs)
    for i in range(len(qs) - 1):
        if qs[i] < ks[i]: m = min(ks[i] - qs[i], qs[i + 1]); qs[i] += m; qs[i + 1] -= m
    return qs


def fit(runs):
    info = [(anchors(r), run_torch(r)) for r in runs]
    Hmin = min(i[0][0] for i in info)
    q = lambda r, f, tf: r['rows'][f]['n'] - r['rows'][f]['coin'] - (TORCH if f in tf else 0)
    def one(vals, what):
        if len(vals) > 1: raise SystemExit('%s differs across runs: %s' % (what, vals))
        return vals.pop()
    rq, rk, hq, hk, loads = [], [], [], [], {}
    for f in range(Hmin):
        rq.append(one({q(r, f, i[1][1]) for r, i in zip(runs, info)}, 'R+%d' % f)); rk.append(one({ticks_of(r['rows'][f]) for r in runs}, 'R+%d ticks' % f))
    for o in range(min(i[0][1] - i[0][0] for i in info)):
        hq.append(one({q(r, i[0][0] + o, i[1][1]) for r, i in zip(runs, info)}, 'H+%d' % o)); hk.append(one({ticks_of(r['rows'][i[0][0] + o]) for r, i in zip(runs, info)}, 'H+%d ticks' % o))
    for r, i in zip(runs, info):
        (H, G, M), tf = i[0], i[1][1]
        for f in range(Hmin, H):            # between Hmin and a later hammer: idle frames, 1 draw 1 tick
            if q(r, f, tf) != 1 or ticks_of(r['rows'][f]) != 1: raise SystemExit('frame %d before H not idle' % f)
        ks = [ticks_of(r['rows'][f]) for f in range(G, M)]; qs = norm([q(r, f, tf) for f in range(G, M)], ks)
        v = loads.setdefault(str(M - G), [])
        if [qs, ks] not in v: v.append([qs, ks])
    GH = {i[0][1] - i[0][0] for i in info}; assert len(GH) == 1, GH
    return dict(Hmin=Hmin, GH=GH.pop(), r_q=rq, r_k=rk, h_q=hq, h_k=hk, loads=loads,
                fitted=[[os.path.basename(r.get('_p', '')), i[0], i[1][0]] for r, i in zip(runs, info)])


def frames(spec, H, M, lv=0):
    """(q, k, sparkle timer runs) for every frame from R to the menu frame M, with load variant lv of that M - G"""
    G = H + spec['GH']; out = []
    lq, lk = spec['loads'][str(M - G)][lv]
    for f in range(M):
        if f < spec['Hmin']: q, k = spec['r_q'][f], spec['r_k'][f]
        elif f < H: q, k = 1, 1
        elif f < G: q, k = spec['h_q'][f - H], spec['h_k'][f - H]
        else: q, k = lq[f - G], lk[f - G]
        out.append((q, k, enabled(f, H, G)))
    return out


def carry(spec, s, nc, H, M, TP, F0=0, c0=0, lv=0):
    """s: seed before frame F0's draws; nc: tick (from R) of the next coin draw; TP: sparkle phase; c0: input-enabled frames
    before F0 (counted from R + 20) -> seed before the menu frame M, next coin tick relative to M's first tick"""
    fr = frames(spec, H, M, lv); T = sum(k for q, k, e in fr[:F0]); c = c0
    for q, k, en in fr[F0:M]:
        torch = False
        if en:
            c += 1; torch = c >= TP and (c - TP) % 50 == 0
        for i in range(q - k): s = adv(s)
        for j in range(k):
            if T + j == nc: s, v = rint(s, 100); nc = T + j + (48 if v >= 70 else 24)
            if torch and j == 0:
                for i in range(TORCH): s = adv(s)
            if j < q: s = rint(s, 1)[0]
        if k == 0 and T == nc: s, v = rint(s, 100); nc = T + (48 if v >= 70 else 24)
        T += k
    return s, nc - T


if __name__ == '__main__':
    if sys.argv[1] == 'fit':
        runs = []
        for p in sys.argv[3:]:
            r = json.load(open(p)); r['_p'] = p; runs.append(r)
        json.dump(fit(runs), open(sys.argv[2], 'w')); print('fitted on', len(runs))
    else:
        spec = json.load(open(sys.argv[2])); ok = 0; n = 0
        for p in sys.argv[3:]:
            run = json.load(open(p)); R = run['rows']; ft, cs = coin_ticks(R); n += 1
            H, G, M = anchors(run); TP, tf = run_torch(run)
            if str(M - G) not in spec['loads']: print(p, 'no load template for M - G =', M - G); continue
            truth = R[M]['s0']; tnc = next((c - ft[M] for c in cs if c >= ft[M]), None); out = []
            for lv in range(len(spec['loads'][str(M - G)])):
                s, ncm = carry(spec, R[0]['s0'], cs[0], H, M, TP, lv=lv); out.append((s, ncm))
            good = [lv for lv, (s, ncm) in enumerate(out) if s == truth and (tnc is None or ncm == tnc)]; ok += bool(good)
            print(p, 'H %d M %d (M-G %d) TP %d sparkles %s: carried %s truth %08x nc+%s %s' % (H, M, M - G, TP, tf, ' '.join('%08x+%d' % o for o in out), truth, tnc,
                  'OK (load variant %s)' % good if good else 'MISMATCH'))
        print('exact', ok, 'of', n)
