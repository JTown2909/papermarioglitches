"""Two spot checks: (1) the pause menu (tik_01): draws per frame while paused (START, 300 frames, START);
(2) tik_01's map load: warp nok_14's west exit to tik_01 (setup write, as ff_mkstate.py) and log the draws from the exit to
90 frames after arrival. usage: M64P_DBG=1 ff_pause_load.py OUT.json"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
f = FF('ffp'); res = {}
for sd in (0x12345678, 0x9ABCDEF0):
    f.load('states/ff_tik01.st', sd); f.idle(10); a = len(f.rows); f.tap(START, 300); b = len(f.rows); f.tap(START, 60)
    paused = f.rows[a + 20:b - 10]
    res.setdefault('pause', []).append(dict(seed='%08x' % sd, frames=len(paused), adv=sum(r['n'] for r in paused),
                                            sites=summarize(paused)['by_site']))
    print('pause', '%08x' % sd, len(paused), 'frames', sum(r['n'] for r in paused), 'adv', summarize(paused)['by_site'], flush=True)
for sd in (0x12345678, 0x9ABCDEF0):
    f.load('states/nok14_start_goombario.st'); e = f.e
    assert warp_patch(e, 'tik_01', 0)                      # DIAGNOSTIC setup: warp
    e.w32(SEED, sd); e.w32(SEED2, sd)                      # DIAGNOSTIC: gRandSeed
    w0 = where(e); arr = None
    for i in range(600):
        f.step(0, -80, 0)
        if arr is None and where(e) != w0 and e.s16(GAME_MODE) == GM_WORLD: arr = len(f.rows)
        if arr is not None and len(f.rows) > arr + 90: break
    s = summarize(f.rows)['by_site']
    res.setdefault('load_tik01', []).append(dict(seed='%08x' % sd, frames=len(f.rows), arrive=arr, sites=s))
    print('load tik_01', '%08x' % sd, 'frames', len(f.rows), 'arrive', arr, s, flush=True)
json.dump(res, open(sys.argv[1], 'w'), indent=1)
