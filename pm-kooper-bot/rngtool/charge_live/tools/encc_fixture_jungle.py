"""ChargeTime v337 (Any% English, Crooked Cartridge): the fixture of Kolorado's jungle shout (US MSG 0x1000BC) from the runner's two console
clips 12-20 09:16:00 (page 1 "Yaaaaaaargh!!") and 09:16:28 (page 2 "Yeeeeek! / H---E---L---P... HELP!!"): ECM.JUN's region (console px, 1:1,
4-bit) of every distinct picture (shkChanged's rule), t = the clip's start on the 09:18 log's page clock + the picture's time. The clip names
are their start times on the same clock as the 09:18 run video (09:17:15, page t - 826.45 s = the video's t): page t = 826450 + (start -
09:17:15) s. Truth: v333's fits (fixtures/encc_jungle_fit.json) and the 09:18 log's Kolorado seed 13a60050.
usage: python3 -I encc_fixture_jungle.py OUTROOT PAGE1.mkv PAGE2.mkv   -> OUTROOT/fixtures/encc_jun_0916.json.gz"""
import sys, os, json, gzip, base64, subprocess, tempfile
import numpy as np
from PIL import Image
OUT, C1, C2 = sys.argv[1], sys.argv[2], sys.argv[3]
X0, Y0, W, H = 420, 30, 745, 130


def pack4(g):
    q = (g.astype(np.int32) >> 4).astype(np.uint8).ravel(); q = np.concatenate([q, np.zeros(len(q) & 1, np.uint8)])
    return base64.b64encode(((q[0::2] << 4) | q[1::2]).astype(np.uint8).tobytes()).decode()


def pics(clip, t0):
    out, last = [], None
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, os.path.join(td, '%04d.png')], check=True)
        for i, f in enumerate(sorted(os.listdir(td))):
            im = np.asarray(Image.open(os.path.join(td, f)).convert('RGB')).astype(np.int32)
            g = (((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8)[Y0:Y0 + H, X0:X0 + W]).astype(np.uint8)
            if last is not None and np.abs(g.ravel()[::7].astype(np.int32) - last.ravel()[::7].astype(np.int32)).mean() < 0.6: continue
            last = g; out.append(dict(v=i, t=round(t0 + i * 1000 / 60, 2), g4=pack4(g)))
    return out


T0 = 826450 - 75000          # 09:16:00 on the page clock (09:17:15 = 826450)
fx = dict(clip='0916-jungle', W=W, H=H, region=[X0, Y0, W, H],
          pages=[dict(page=1, start='09:16:00', pics=pics(C1, T0)), dict(page=2, start='09:16:28', pics=pics(C2, T0 + 28000))],
          truth=dict(p1=dict(seed0='3407d42e', end='4213e738', frames=54), p2=dict(seed0='ff973594', end='47784c73', frames=57),
                     p1to2=24836, p2toKol=2739, kol='13a60050', kolSeen=851503))
p = os.path.join(OUT, 'fixtures', 'encc_jun_0916.json.gz')
with gzip.open(p, 'wt') as fh: json.dump(fx, fh, separators=(',', ':'))
print(p, [len(x['pics']) for x in fx['pages']], 'pictures', os.path.getsize(p), 'bytes')
