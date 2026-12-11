"""text storage scan near the mac_02 street sign (collider 12, x -110..-74, z -206..-158) and the Toad at (-26, -220):
walk to a grid point, push toward a direction for a few frames, press A, and look for the sign trigger and a
conversation starting on the same press (two message boxes, both scripts waiting on the shared closed flag)."""
import math, sys, json
from seedlib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/seed')
BASE = '/dev/shm/seedstates/street_front.st'
hits = []
for gx in range(-74, -30, 4):
    for gz in range(-236, -170, 4):
        e.load(BASE)
        if not walk_to(e, gx, gz, tol=2.5, mag=60, maxf=150):
            continue
        e.save('/dev/shm/pmbot/seed/g.st')
        for ang in range(0, 360, 20):
            for push in (1, 3):
                e.load('/dev/shm/pmbot/seed/g.st')
                sx, sy = int(70 * math.sin(math.radians(ang))), int(70 * math.cos(math.radians(ang)))
                for k in range(push): e.step(0, sx, sy, 2)
                e.step(A, 0, 0, 2)
                mx = 0; prs = 0
                for k in range(12):
                    e.step(0, 0, 0, 2)
                    mx = max(mx, e.s8(PS_INPUT_DISABLED_COUNT)); prs = max(prs, len(printers(e)))
                if mx >= 2 or prs >= 2:
                    s = status(e)
                    hits.append(dict(gx=gx, gz=gz, ang=ang, push=push, mx=mx, prs=prs, st=str(s)))
                    print(hits[-1], flush=True)
json.dump(hits, open('/dev/shm/seedstates/storage_hits.json', 'w'), indent=1)
print('done', len(hits))
