"""ChargeTime v312: a held line's fixture for test_v312_glitchless_pb.js: the line's region (+ PAD 16 capture px) cut from synthetic captures
(shake_map/synth_capture.py over glpb scene_log.py HOLD renders), 4-bit grey (as fixtures/gl_hold_*.json.gz), and the emulator's truth: the
seed at the block start of each picture's frame (the render's log: rows[k].s0 plus the frame's draws before its first shake draw).
usage: glpb_line_fixture.py OUT.json.gz LINES.js ID CAPDIR FIRST N RENDERLOG K0   (K0: the render frame of capture frame 0)"""
import sys, json, gzip, base64, re
import numpy as np
from PIL import Image
OUT, LJ, ID, CAP, F0, N, LOG, K0 = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6]), sys.argv[7], int(sys.argv[8])
D = json.loads(re.search(r'const D = (\{.*?\});\n', open(LJ).read(), re.S).group(1))[ID]
x, y, w, h = D['region']; P = 16
frames = []
for i in range(F0, F0 + N):
    im = np.asarray(Image.open('%s/c%03d.png' % (CAP, i)).convert('RGB')).astype(int)
    g = ((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8)[y - P:y + h + P, x - P:x + w + P]
    q = np.clip(g // 16, 0, 15).astype(np.uint8).ravel()
    if len(q) % 2: q = np.append(q, 0)
    frames.append(dict(f=i - F0, g4=base64.b64encode(((q[0::2] << 4) | q[1::2]).astype(np.uint8).tobytes()).decode()))
L = json.load(open(LOG)); rows = {r['k']: r for r in L['rows']}
truth = dict(clean=L['clean'], k0=K0, s0=['%08x' % rows[K0 + i]['s0'] for i in range(N + 2)], nsh=[rows[K0 + i]['nsh'] for i in range(N + 2)], other=[rows[K0 + i]['c'] for i in range(N + 2)])
json.dump(dict(id=ID, W=w + 2 * P, H=h + 2 * P, frames=frames, truth=truth), gzip.open(OUT, 'wt'))
print('frames', len(frames), 'bytes', len(gzip.compress(json.dumps(frames).encode())))
