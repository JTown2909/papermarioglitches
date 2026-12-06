"""kpa_111 cue strategy test: spin route to the statue face, let go of the stick (the push script aborts and its 20-frame
count resets), wait for Dry Bones #2 (the right one) to throw, wait R frames (human reaction), then hold right through
the push and mash Z+up when control returns.  Projectile spawns stand in for "you see the throw" (the arm swing).
c8_cue111.py state nseeds R-list [pre]"""
import os, sys, random
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ST, N = sys.argv[1], int(sys.argv[2]); RS = [int(x) for x in sys.argv[3].split(',')]; PRE = int(sys.argv[4]) if len(sys.argv) > 4 else 11
APPROACH = [[0x20, 78, 17, 22], [0x80, 75, 27, 1], [0, 75, 27, 25]]
def one(e, seed, R):
    from c8_sim import SEED, SEED2
    from pm import player, npcs, GAME_MODE
    e.load(ST); e.w32(SEED, seed); e.w32(SEED2, seed); f = 0
    def tick(b, x, y):
        nonlocal f
        e.step(b, x, y, 2); f += 1; gm = e.s16(GAME_MODE)
        return 'enc' if gm == 8 else 'exit' if gm in (5, 7) else None
    def proj():   # DB2 bones in flight: NPCs other than the two Dry Bones, spawned right of x=100
        return {q['id'] for q in npcs(e) if q['id'] not in (0, 4) and q['id'] >= 0 and q['y'] > -500 and q['x'] > 100}
    for b, x, y, n in [(0, 0, 0, PRE)] + APPROACH:
        for i in range(n):
            r = tick(b if i == 0 else b & ~0x20, x, y)
            if r: return r, f, 0
    while e.s8(0x8010F188 + 0xB4) != 20:              # hold right to the face
        r = tick(0, 80, 0)
        if r or f > 200: return r or 'nocontact', f, 0
    arrive = f; seen = proj(); wait = 0
    while True:                                        # stand still against the face until a new DB2 bone appears
        r = tick(0, 0, 0)
        if r: return r, f, f - arrive
        now = proj()
        if now - seen: break
        seen = now
        if f - arrive > 120: return 'nothrow', f, f - arrive
    for i in range(R):
        r = tick(0, 0, 0)
        if r: return r, f, f - arrive
    waited = f - arrive
    for i in range(200):                               # hold right through the push and the lerp
        r = tick(0, 80, 0)
        if r: return r, f, waited
        if player(e)['x'] > 315 and e.s8(0x8010F188 + 0xB4) != 20: break
    for i in range(40):                                # mash Z + up
        r = tick(0x20 if i % 2 == 0 else 0, 0, 80)
        if r: return r, f, waited
    return 'time', f, waited
def work(args):
    seeds, R = args
    global _R
    from c8_sim import Room
    if '_R' not in globals(): _R = Room(ST)
    return [(s, R) + one(_R.e, s, R) for s in seeds]
if __name__ == '__main__':
    rnd = random.Random(12345); seeds = [rnd.getrandbits(32) for _ in range(N)]
    jobs = [(seeds[k::4], R) for R in RS for k in range(4)]
    with Pool(4) as p: res = sum(p.map(work, jobs), [])
    for R in RS:
        sub = [r for r in res if r[1] == R]; ok = [r for r in sub if r[2] == 'exit']
        fr = sorted(r[3] for r in ok); wt = sorted(r[4] for r in ok)
        print('R=%d: %d/%d exit; exit frame median %s max %s; wait at face median %s max %s; fails %s' % (R, len(ok), len(sub),
              fr[len(fr) // 2] if fr else '-', fr[-1] if fr else '-', wt[len(wt) // 2] if wt else '-', wt[-1] if wt else '-',
              [(hex(r[0]), r[2], r[3]) for r in sub if r[2] != 'exit'][:6]))
