"""Emulator end-to-end check of the Lakilester (flowers) Charge read with the page's code: lc_render.py frames (optional blur +
noise as a stand-in for S-Video) -> game-frame rasters -> charge_live's maps (jr_charge/jc_jsmaps.js with this fight's camera
table, the route's, and Mario patch) -> the kernel natively (charge_live/tools/harness_laki.c: stage 1, the joint stage with B's
offsets 24/25/28/29, lkfull over every first-spawn frame x first coin). Checks the found seed (the state before A's base draw:
the frame-0 seed, or 4 steps on when a flower spawned on frame 0) and the found hypothesis' seed after 48 frames against the
emulator's.
usage: python3 lc_e2e.py RENDERDIR HARNESS [BLUR NOISE DX]"""
import sys, os, json, subprocess, re, numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RT = os.path.join(HERE, '..', '..')
d, harness = sys.argv[1:3]
blur = float(sys.argv[3]) if len(sys.argv) > 3 else 0; noise = float(sys.argv[4]) if len(sys.argv) > 4 else 0
DX = int(sys.argv[5]) if len(sys.argv) > 5 else 0
T = json.load(open(d + '/truth.json')); c = T['c']; S = T['seeds']
rng = np.random.default_rng(1)
def raster(i):
    a = np.asarray(Image.open('%s/s%04d.png' % (d, i)).convert('RGB')).astype(np.float32)
    Y = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    if DX: Y = np.roll(Y, DX, axis=1)
    if blur: Y = cv2.GaussianBlur(Y, (0, 0), blur)
    if noise: Y = Y + rng.normal(0, noise, Y.shape).astype(np.float32)
    return np.clip(np.round(Y), 0, 255).astype(np.uint8)
OFF = int(os.environ.get('OFF', '0'))     # (diagnostic: the pictures placed OFF game frames late)
G = np.stack([raster(c + n + 1 + OFF) for n in range(50)] + [raster(c - 1), raster(c)])
os.makedirs('/dev/shm/lc', exist_ok=True)
u8 = '/dev/shm/lc/e2e_%d.u8' % os.getpid(); mb = u8 + '.bin'; G.tofile(u8)
env = dict(os.environ, CAMS=os.environ.get('CAMS', 'charge_cams_mario_route.json'), MARIO=os.environ.get('MARIO', os.path.join(RT, 'readouts', 'data', 'charge_mario_ref_lk.json')))
r1 = subprocess.run(['node', os.path.join(RT, 'jr_charge', 'jc_jsmaps.js'), u8, mb], capture_output=True, text=True, env=env); print(r1.stdout.strip(), r1.stderr.strip()[:300])
adv = lambda s: (s * 0x5D588B65 + 1) & 0xFFFFFFFF
s0 = S[c]; s4 = adv(adv(adv(adv(s0))))
r2 = subprocess.run([harness, mb, os.environ.get('K', '16384'), os.environ.get('TRUE4') and '%08x' % s4 or '%08x' % s0, os.environ.get('M2', '300')], capture_output=True, text=True); out = r2.stdout.strip()
m = re.search(r'\| ([0-9a-f]{8}) f1 (\d+) q(\d+)', out); e48 = re.search(r'end48 ([0-9a-f]{8})', out)
found = int(m.group(1), 16) if m else None
ok = found in (s0, s4) and e48 and int(e48.group(1), 16) == S[c + 48]
print(out); print('RESULT %s truth %08x (or %08x) seed48 %08x | blur %.2f noise %.1f dx %d' % ('LOCK' if ok else 'MISS', s0, s4, S[c + 48], blur, noise, DX))
os.remove(u8); os.remove(mb)
