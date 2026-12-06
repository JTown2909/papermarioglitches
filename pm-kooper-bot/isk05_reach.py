"""usage (cwd = bot copy): isk05_reach.py OUT.json - where Mario can really stand near isk_05's doorway: from the landing
centre and from the floor by the landing, walk / spin with Speedy Spin into every world direction (5 deg) for 70 frames
and log every position on the way (door closed: env DOOR)."""
import sys, os, json
sys.path.insert(0, os.getcwd()); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import isk05_slit_search as S
from emu import Emu
from pm import player, where
e = Emu('pm-jp.z64', '/dev/shm/pmbot/i05r%d' % os.getpid())
S.CAL['ax'], S.CAL['ay'] = S.calib(e)
pts = []
STARTS = [tuple(float(v) for v in t.split(',')) for t in os.environ['STARTS'].split()] if os.environ.get('STARTS') else \
    [(462, -285, 25.0), (440, -300, 25.0), (420, -320, 0.0), (440, -340, 0.0)]
for (x0, z0, y0) in STARTS:
    S.setup(e); S.put(e, x0, z0, y0); sp = '/dev/shm/pmbot/i05reach.st'; e.save(sp)
    for b in (0, S.Z):
        for deg in range(0, 360, 5):
            sx, sy = S.stick(deg, 80); e.load(sp); m0 = where(e)
            for f in range(70):
                e.step(b if f % 20 == 0 else 0, sx, sy, 2); p = player(e)
                if where(e) != m0: break
                pts.append((round(p['x'], 2), round(p['y'], 2), round(p['z'], 2)))
json.dump({'cal': S.CAL, 'pts': pts}, open(sys.argv[1], 'w'))
print(len(pts), S.CAL, 'max behind', max(S.behind(x, z) for x, y, z in pts))
