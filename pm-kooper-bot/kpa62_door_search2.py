"""kpa_62 door corner: two-segment programs. From each start spot, hold direction d1 (pinning toward the back wall /
the right wall / the corner) for k1 frames, then hold d2 (every 10 deg) for NF2 frames, plain, spinning (Z), or jumping
(A) on the switch frame; also the Laki ride (C-down at the switch, ride 50 frames). Hit test as search.py."""
import sys, os, json, math, multiprocessing as mp
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(HERE)
from kpa62_door_search import inside, stick
A, B, Z, CD = 0x80, 0x40, 0x20, 0x400
def work(spots):
    from emu import Emu
    from pm import player, where, PLAYER_DATA
    from kpa62_place import place
    global EMU
    if 'EMU' not in globals(): EMU = Emu('pm-jp.z64', '/dev/shm/pmbot/k62v%d' % os.getpid())
    e = EMU; out = []
    sp = '/dev/shm/pmbot/k62door2_%d.st' % os.getpid(); sp2 = sp + '2'
    for (x0, z0) in spots:
        e.load('states/kpa62_e1.st'); e.w16(PLAYER_DATA + 0x208, 0x11F); e.step(0, 0, 0, 2)
        place(e, x0, z0, y=0.0); m0 = where(e); e.save(sp)
        for d1 in (-90, -45, 0, -135):
            for k1 in (4, 8, 14, 24):
                e.load(sp)
                for f in range(k1): e.step(0, *stick(d1, 80), 2)
                e.save(sp2)
                for act in ('walk', 'spin', 'jump', 'laki'):
                    for d2 in range(0, 360, 10):
                        e.load(sp2); hit = None; prev = None
                        for f in range(60 if act == 'laki' else 30):
                            b = {'walk': 0, 'spin': Z, 'jump': A, 'laki': CD}[act] if f == 0 else 0
                            if act == 'jump' and f < 10: b = A
                            e.step(b, *stick(d2, 80), 2)
                            p = player(e)
                            if where(e) != m0:
                                if not (prev and 250 <= prev[0] <= 302 and -372 <= prev[2] <= -300): hit = ('map', where(e), prev)
                                break
                            prev = (p['x'], p['y'], p['z'])
                            if p['y'] < -5 or not inside(p['x'], p['z']): hit = ('oob', f); break
                        if hit: out.append({'x0': x0, 'z0': z0, 'd1': d1, 'k1': k1, 'act': act, 'd2': d2, 'hit': hit, 'p': prev})
    return out
if __name__ == '__main__':
    spots = [(x, z) for x in range(288, 316, 3) for z in range(-307, -285, 4)] + [(x, -319) for x in range(270, 298, 3)]
    NP = int(os.environ.get('NP', '3'))
    with mp.get_context('spawn').Pool(NP) as pool:
        res = [r for rr in pool.map(work, [spots[i::NP * 3] for i in range(NP * 3)]) for r in rr]
    json.dump(res, open(sys.argv[1], 'w')); print(len(spots), 'spots', len(res), 'hits')
    for r in res[:40]: print(r)
