"""Blooper message shake: turn console clip frames (1280x720 PNGs, game picture at x 310.. with 3.031 x 3.0 capture px per game px)
into what the High Caps page samples: the text region (game x 44..252, y 14..68) at S = 3 samples per game pixel, gray.
  shake_fixture.py FRAMEDIR OUTDIR [first last]  -> OUTDIR/g%03d.u8 (624x162 gray bytes) per capture frame, OUTDIR/index.json
  shake_fixture.py --template FRAME.png          -> the detection template (208x54 at 1 sample per game px) as base64 on stdout
Local test input only: the clips are not committed."""
import sys, os, json, base64
import numpy as np
from PIL import Image
GX0, GY0, GW, GH, S = 44, 14, 208, 54, 3
CX0, SX, SY = 310.0, 3.031, 3.0
def region(im, s):
    box = (CX0 + GX0 * SX, GY0 * SY, CX0 + (GX0 + GW) * SX, (GY0 + GH) * SY)
    return np.asarray(im.convert('L').resize((GW * s, GH * s), Image.BILINEAR, box=box), dtype=np.uint8)
if sys.argv[1] == '--template':
    a = region(Image.open(sys.argv[2]), 1); print(base64.b64encode(a.tobytes()).decode())
else:
    d, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
    fs = sorted(f for f in os.listdir(d) if f.endswith('.png'))
    a0, a1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, len(fs))
    idx = []
    for i in range(a0, a1 + 1):
        a = region(Image.open(os.path.join(d, 'c%03d.png' % i)), S); a.tofile(os.path.join(out, 'g%03d.u8' % i)); idx.append(i)
    json.dump(dict(w=GW * S, h=GH * S, frames=idx), open(os.path.join(out, 'index.json'), 'w'))
    print(len(idx), 'frames')
