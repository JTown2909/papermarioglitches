"""Turn emulator frames (glide64 640x480 grabs, 2 px per game px) into synthetic console-capture frames like the runner's:
1280x720, game picture 960x720 at x 310 (~3 capture px per game px), bicubic resample, a Gaussian blur (SIGMA capture px)
and Gaussian noise (NOISE grey levels). Every game frame becomes one capture frame (the 60 fps duplicates add nothing).
usage: synth_capture.py INDIR OUTDIR [SIGMA=0.9] [NOISE=4] [SEED=1]"""
import sys, os, glob
import numpy as np
from PIL import Image, ImageFilter
IN, OUT = sys.argv[1], sys.argv[2]
SIG = float(sys.argv[3]) if len(sys.argv) > 3 else 0.9
NOI = float(sys.argv[4]) if len(sys.argv) > 4 else 4.0
rng = np.random.default_rng(int(sys.argv[5]) if len(sys.argv) > 5 else 1)
os.makedirs(OUT, exist_ok=True)
for p in sorted(glob.glob(IN + '/f*.png')):
    im = Image.open(p).convert('RGB').resize((960, 720), Image.BICUBIC)
    if SIG > 0: im = im.filter(ImageFilter.GaussianBlur(SIG))
    cap = np.zeros((720, 1280, 3), float); cap[:, 310:1270] = np.asarray(im, float)
    cap += rng.normal(0, NOI, cap.shape)
    Image.fromarray(np.clip(cap, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'c' + os.path.basename(p)[1:]), compress_level=1)
print('frames', len(glob.glob(OUT + '/c*.png')))
