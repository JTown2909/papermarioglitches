"""v303: sample a console clip's Mario entry region at every 60 fps picture, as the page samples it (shared/entry_anim.js references
from console clips: build_clip_refs.js). The capture is 1280x720 with the game picture at x 310, 3 capture px a game px; gray as the page
makes it: (77 R + 150 G + 29 B) >> 8 of an area-scaled crop. Clips are untrusted uploads: copy them read-only first, run with python3 -I.
usage: python3 -I clip_samp.py CLIP T0 DUR 'x,y,w,h' SW SH OUT.json   (T0: a second or more before the battle's fade)"""
import sys, subprocess, json, base64
import numpy as np
V, T0, DUR, reg, SW, SH, OUT = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), [int(v) for v in sys.argv[4].split(',')], int(sys.argv[5]), int(sys.argv[6]), sys.argv[7]
x, y, w, h = reg
vf = 'crop=%d:%d:%d:%d,scale=%d:%d:flags=area' % (3 * w, 3 * h, 310 + 3 * x, 3 * y, SW, SH)
p = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-ss', '%.3f' % T0, '-t', '%.3f' % DUR, '-i', V, '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True)
a = np.frombuffer(p.stdout, np.uint8).reshape(-1, SH, SW, 3).astype(int); g = ((a[..., 0] * 77 + a[..., 1] * 150 + a[..., 2] * 29) >> 8).astype(np.uint8)
fr = [[round(i * 1000 / 60, 2), base64.b64encode(g[i].tobytes()).decode()] for i in range(len(g))]
json.dump(dict(clip=V, t0=T0, region=reg, sw=SW, sh=SH, frames=fr), open(OUT, 'w')); print(OUT, len(fr))
