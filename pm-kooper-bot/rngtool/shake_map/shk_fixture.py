"""ChargeTime v275-v277 tests: a shaking line's synthetic capture (shake_map renders -> synth_capture.py, 1280x720) cut down to what the
page samples: the line's region (charge_live/shake_data.js region + shared/shake_core.js PAD 16, gray, 4 bits a pixel) for the frames the
line is up, and for Final Bowser the bubble's ink box (print_watch.py's 415,52 .. 1165,210 at half resolution, 2 bits a pixel: dark < 110,
mid, bright > 180, which is all the page's ink count and "open" test look at) up to the third page advance.
usage: shk_fixture.py LINE CAPDIR F0 F1 OUT.json.gz [INKTO] [TRUTH.json]"""
import sys, json, gzip, base64, os
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__))
line, C, F0, F1, OUT = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
INKTO = int(sys.argv[6]) if len(sys.argv) > 6 else -1
src = open(os.path.join(H, '..', 'charge_live', 'shake_data.js')).read()
D = json.loads(src[src.index('const D = ') + 10:src.index(';\n  if (typeof module')])
x, y, w, h = D['lines'][line]['region']; P = 16
gray = lambda k: (lambda im: ((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8))(np.asarray(Image.open('%s/c%03d.png' % (C, k)).convert('RGB')).astype(int))
out = dict(line=line, W=w + 2 * P, H=h + 2 * P, frames=[], ink=[])
for k in range(F0, F1 + 1):
    r = (gray(k)[y - P:y + h + P, x - P:x + w + P] >> 4).astype(np.uint8).ravel()
    if len(r) % 2: r = np.append(r, 0)
    out['frames'].append(dict(f=k, g4=base64.b64encode((r[0::2] << 4 | r[1::2]).astype(np.uint8).tobytes()).decode()))
for k in range(0, INKTO + 1):
    b = gray(k)[52:210:2, 415:1165:2]; q = np.where(b < 110, 0, np.where(b > 180, 2, 1)).astype(np.uint8).ravel()
    q = np.append(q, np.zeros((-len(q)) % 4, np.uint8))
    out['ink'].append(dict(f=k, q=base64.b64encode((q[0::4] << 6 | q[1::4] << 4 | q[2::4] << 2 | q[3::4]).astype(np.uint8).tobytes()).decode()))
if len(sys.argv) > 7: out['truth'] = json.load(open(sys.argv[7]))
json.dump(out, gzip.open(OUT, 'wt', compresslevel=9)); print(OUT, len(out['frames']), len(out['ink']), os.path.getsize(OUT))
