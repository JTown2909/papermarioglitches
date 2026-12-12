"""The runner's order, REAL text storage: Toad + Signpost text storage FIRST (as in their clip), then LZS, then Bub-ulb.
Setup = seed_ts_search.make_base (story -73, Toad_01 placed once next to the sign; see seed_ts_search.py).  Then real
inputs only:
  storage: stick right 1 frame (sprite faces the Toad), up 8 frames (into the sign), A: the Signpost ("Private",
           0x200187) and the Toad (MSG_MAC_Bridge_003D, 0x4003D, "Toad Town Station is just south of here...") both
           open.  A on frame 20 closes "Private"; its close sets D_802DB264, which also releases the Toad's
           SpeakToPlayer: the Toad's interact script ends, the conversation ends, input is back (count 0) and the
           Toad's 3-page box stays on screen = text storage.
  walk:    no buttons, via (-260,233), (-150,330), (-20,450) to (X0, 596) by the south exit.
  LZS:     beam search over the store jump and the LZS jumps (lzs.Lzs; stick, A hold) toward Bub-ulb, keeping the
           exit stored, preferring candidates where the stored box is still open (A during the box's scroll/print is
           ignored; A while it waits turns the page; the third such A closes it).  Then A to talk, A every 8 frames.
Writes data/seed_ts_lzs_<who>.json and /dev/shm/seedruns/ts_lzs_<who>.json.
usage: [HOP=3] seed_ts_lzs.py bombette|goombario"""
import sys, json, os, shutil, math
sys.argv += [] if len(sys.argv) > 1 else ['bombette']
from seed_ts_search import *          # e, who, make_base, toad
from lzs import Lzs

HOP = int(os.environ.get('HOP', '0'))      # HOP=n: hop in place (A held n frames) right before the store jump
TAG = ('_hop%d' % HOP) if HOP else ''
L = Lzs(e, '/dev/shm/pmbot/tslzs_%s%s' % (who, TAG))
T = L.tmp
TOAD_BOX = '0x4003d'
BASE = T + '/base.st'
STORAGE = [[0, 30, 0]] + [[0, 0, 80]] * 8 + [[A, 0, 0]] + [[0, 0, 0]] * 19 + [[A, 0, 0]]


def box_up(e):
    return any(p[1] == TOAD_BOX for p in printers(e))


def box_state(e):
    """window state of the stored Toad box (5 = waiting for A: the next A turns the page / closes it), or None"""
    st = [p[2] for p in printers(e) if p[1] == TOAD_BOX]
    return st[0] if st else None


def replay(seq):
    e.load(BASE)
    for b, x, y in seq: e.step(b, x, y, 2)


def build_prefix(x0):
    make_base(-340.0, 213.0, BASE)
    seq = list(STORAGE)
    replay(seq)
    for f in range(40):
        s = status(e)
        if s['dis'] == 0 and s['enc'] != 4: break
        e.step(0, 0, 0, 2); seq.append([0, 0, 0])
    s = status(e); print('storage', {k: s[k] for k in ('cnt', 'dis', 'enc', 'pr')}, flush=True)
    assert s['dis'] == 0 and box_up(e)
    for wp, tol in (((-260, 233), 3), ((-150, 330), 3), ((-20, 450), 3), ((x0, 596), 2)):
        for f in range(400):
            sx, sy, d = stick_to(e, *wp, 80)
            if d < tol: break
            m = 80 if d > 25 else max(20, int(80 * d / 25)); sx, sy, d = stick_to(e, *wp, m)
            e.step(0, sx, sy, 2); seq.append([0, sx, sy])
    for f in range(8): e.step(0, 0, 0, 2); seq.append([0, 0, 0])
    if HOP:
        # hop in place first: its A turns the stored box to page 2, so the store jump's A (on the frame after this
        # hop lands) comes while page 2 is still printing and is ignored by the box
        for f in range(40):
            e.step(A if f < HOP else 0, 0, 0, 2); seq.append([A if f < HOP else 0, 0, 0])
            if f > 0 and player(e)['action'] in (10, 11): break
    s = status(e); print('walked', x0, (s['x'], s['z']), 'box', box_up(e), flush=True)
    return seq


def jump_inputs(start_seq, sx, sy, ah):
    replay(start_seq); land = None
    for f in range(120):
        e.step(A if f < ah else 0, sx, sy, 2)
        if f > 0 and player(e)['action'] not in (3, 4, 5, 8, 9): land = f; break
    return [[A if f < ah else 0, sx, sy] for f in range(land)] + [[0, 0, 0]]


def can_talk(path):
    e.load(path); e.step(A, 0, 0, 2); e.step(0, 0, 0, 2)
    return status(e)['enc'] == 4


TARGET = (129.0, 480.0)
if __name__ == '__main__':
    results = []
    for x0 in ((0, 30) if HOP else (0, 30, 55)):
        pre = build_prefix(float(x0))
        replay(pre); e.save(T + '/walked.st')
        beam = []
        for sy in (-80, -60):
            for sx in (0, 20, 40):
                for ah in (3, 6, 12):
                    r, s = L.jump(T + '/walked.st', T + '/s.st', sx, sy, ah)
                    if r == 'ready' and stored_exit(e):
                        p = T + '/b0_%d.st' % len(beam); shutil.copy(T + '/s.st', p)
                        beam.append(dict(path=p, jumps=[(sx, sy, ah)], box=box_up(e), d=math.hypot(s['x'] - TARGET[0], s['z'] - TARGET[1])))
        print('x0', x0, 'store candidates', len(beam), 'with box', sum(b['box'] for b in beam), flush=True)
        done = []
        W = 12
        for depth in range(1, 7):
            nxt = []; n_c = n_alive = 0; k = 0
            for bi, b in enumerate(beam):
                e.load(b['path']); p = player(e)
                base = math.atan2(TARGET[0] - p['x'], TARGET[1] - p['z'])
                for da in range(-40, 41, 10):
                    a = base + math.radians(da)
                    for mag in (30, 50, 80):
                        sx, sy = int(round(mag * math.sin(a))), int(round(-mag * math.cos(a)))
                        for ah in (3, 6, 12):
                            r, s = L.jump(b['path'], T + '/s.st', sx, sy, ah)
                            if r != 'ready' or not stored_exit(e): continue
                            d = math.hypot(s['x'] - TARGET[0], s['z'] - TARGET[1])
                            if d > b['d'] - 5: continue
                            bx = box_up(e); n_c += 1; n_alive += bx
                            c = dict(jumps=b['jumps'] + [(sx, sy, ah)], box=bx, d=d, bst=box_state(e))
                            if d < 45:
                                shutil.copy(T + '/s.st', T + '/t.st')
                                if can_talk(T + '/t.st'):
                                    done.append(c)
                            key = (not bx, c['bst'] == 5, d)     # prefer: box up, box not waiting (A ignored), closer
                            if len(nxt) < W or key < max((not x['box'], x['bst'] == 5, x['d']) for x in nxt):
                                c['path'] = T + '/b%d_%d.st' % (depth, k); k += 1; shutil.copy(T + '/s.st', c['path'])
                                nxt.append(c); nxt.sort(key=lambda x: (not x['box'], x['bst'] == 5, x['d']))
                                while len(nxt) > W:
                                    os.remove(nxt.pop()['path'])
            print('x0', x0, 'depth', depth, 'cands', n_c, 'box alive', n_alive, 'talk-ready', len(done),
                  'talk-ready with box', sum(c['box'] for c in done), flush=True)
            for b in beam:
                if os.path.exists(b['path']) and b['path'] not in [c['path'] for c in nxt]: os.remove(b['path'])
            print('   talk-ready box states', sorted(set(c['bst'] for c in done), key=str), flush=True)
            if any(c['box'] and c['bst'] != 5 for c in done) or not nxt: break
            beam = nxt
        best = sorted(done, key=lambda c: (not c['box'], c['bst'] == 5, len(c['jumps'])))[:1]
        results.append(dict(x0=x0, done=len(done), done_box=sum(c['box'] for c in done),
                            best=best[0]['jumps'] if best else None, best_box=best[0]['box'] if best else None, best_bst=best[0]['bst'] if best else None))
        if best:
            seq = list(pre)
            for j in best[0]['jumps']: seq += jump_inputs(seq, *j)
            json.dump(dict(who=who, hop=HOP, x0=x0, storage_frames=len(STORAGE), inputs=seq, jumps=best[0]['jumps'], box_at_talk=best[0]['box'], box_state_at_talk=best[0]['bst']),
                      open('data/seed_ts_lzs_%s%s_x%d.json' % (who, TAG, x0), 'w'))
    print(json.dumps(results))
    json.dump(results, open('/dev/shm/seedruns/ts_lzs_%s%s.json' % (who, TAG), 'w'))
