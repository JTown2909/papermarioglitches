"""usage (cwd = bot copy): isk05_force.py OUT.json - RAM-forced speeds into isk_05's closed door and the slit (invisible
wall 8): from the reachable spots nearest each, Mario jumps (A) toward the wall (every 5 deg facing into it) and his
curSpeed is held at S (4..160) through the air. Same hit rule as isk05_slit_search.py (behind the back wall, onto the exit
floor, map change, y < -5 or > 90). Tells whether the collision there can be beaten at any speed."""
import sys, os, json, math
sys.path.insert(0, os.getcwd()); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import isk05_slit_search as S
from emu import Emu
from pm import player, where, PLAYER, PS_CURSPEED
e = Emu('pm-jp.z64', '/dev/shm/pmbot/i05f%d' % os.getpid())
S.CAL['ax'], S.CAL['ay'] = S.calib(e)
spots = [tuple(s) for s in json.load(open(os.environ.get('SPOTS', '/dev/shm/isk05_spots.json')))][:int(os.environ.get('NS', '60'))]
SPEEDS = [4, 6, 8, 10, 12, 15, 18, 22, 26, 30, 36, 42, 50, 60, 70, 80, 100, 120, 140, 160]
out = []; n = 0
sp = '/dev/shm/pmbot/i05force.st'
for (x0, z0, y0) in spots:
    S.setup(e); S.put(e, x0, z0, y0); e.save(sp)
    for deg in range(0, 360, int(os.environ.get('DSTEP', '5'))):
        ux, uz = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        if ux * 0.5 + uz * 0.866 <= 0 and not (ux * -0.29 + uz * 0.96 > 0 and x0 < 462): continue     # only toward the door / wall 8
        sx, sy = S.stick(deg, 80)
        for s in SPEEDS:
            e.load(sp); m0 = where(e); hit = None
            for f in range(30):
                e.step(0x80 if f < 6 else 0, sx, sy, 2)
                if f >= 1: e.wf32(PLAYER + PS_CURSPEED, float(s))
                p = player(e); n += 1
                if where(e) != m0: hit = ('map', where(e), f); break
                if S.behind(p['x'], p['z']) > 1: hit = ('behind', f); break
                if S.on_exit_floor(p['x'], p['z']) and S.behind(p['x'], p['z']) > -0.5: hit = ('exitfloor', f); break
                if p['y'] < -5 or p['y'] > 90: hit = ('y', f); break
            if hit: out.append({'spot': (x0, z0, y0), 'deg': deg, 'speed': s, 'hit': hit, 'p': (p['x'], p['y'], p['z'])})
json.dump(out, open(sys.argv[1], 'w')); print(len(spots), 'spots', n, 'frames', len(out), 'hits'); [print(r) for r in out[:30]]
