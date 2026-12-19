"""ChargeTime v321 (Any% English, Crooked Cartridge): fixtures of the runner's v320 runs 12-19 08:35 (no seed watch) and 08:39 (fp seed watch,
tools/seed_ocr.py --box 925,693,210,26, 7 --calib frames: 5213 / 5241 on the stream), with their session logs.
  DIR35 / DIR39: f/fNNNN.jpg (the clip's 60 fps pictures, NNNN its index), DIR39/seeds.csv
  -> fixtures/encc_ban_e.json.gz (08:35 fight 1: the fail), encc_ban_f.json.gz (08:39 fight 1: the make), encc_ban_g.json.gz (08:39 fight 2:
     the fail): the banner region at its console px (PAD 16, 4-bit, every distinct picture), the truth, the log's coin spin starts and plans
usage: python3 -I encc_fixture_0835_0839.py OUTROOT DIR35 DIR39"""
import sys, os, json, csv, gzip, base64
import numpy as np
from PIL import Image
OUT, D35, D39 = sys.argv[1], sys.argv[2], sys.argv[3]
S39 = {int(r['frame']): r['seed'] for r in csv.DictReader(open(os.path.join(D39, 'seeds.csv')))}
x0, y0, w, h = 452, 222, 680, 52; PAD = 16
def gray(d, v):
    im = np.asarray(Image.open('%s/f/f%04d.jpg' % (d, v)).convert('RGB')).astype(np.int32)
    return ((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8).astype(np.uint8)[y0 - PAD:y0 + h + PAD, x0 - PAD:x0 + w + PAD]
def pack4(g): q = (g.astype(np.int32) >> 4).astype(np.uint8).ravel(); q = np.concatenate([q, np.zeros(len(q) & 1, np.uint8)]); return base64.b64encode(((q[0::2] << 4) | q[1::2]).astype(np.uint8).tobytes()).decode()
def pics(d, v0, v1, S):
    out, last = [], None
    for v in range(v0, v1 + 1):
        g = gray(d, v)
        if last is not None and np.abs(g.ravel()[::7].astype(np.int32) - last.ravel()[::7].astype(np.int32)).mean() < 0.6: continue
        last = g; out.append(dict(v=v, t=round(v * 1000 / 60, 2), g4=pack4(g), seed=S.get(v, '?')))
    return out
def save(name, fx):
    p = os.path.join(OUT, 'fixtures', name)
    with gzip.open(p, 'wt') as fh: json.dump(fx, fh, separators=(',', ':'))
    print(name, len(fx['pics']), 'pictures', os.path.getsize(p), 'bytes')
W, H = w + 2 * PAD, h + 2 * PAD
# the page clock's L (tL) is worked back from the logged plans: tPress = tL - vlag 50 - rate + (A + D - 0.5 + off -4.5) * rate, rate 33.4375
# (two plans a fight: 2140 ms / 64 ticks); the coin spin starts are the log's coinPhaseDraws [t, draw 1 / 0 / -1 not read]
save('encc_ban_e.json.gz', dict(clip='0835-f1', W=W, H=H, pics=pics(D35, 2570, 2660, {}), truth=dict(
    fight=1, mode='jump', s39='9355a9c6', F=39, pre=0, nc=44, ex=0, tL=103520.8, rate=33.4375,
    coin=[[106032, -1], [106834, -1], [107637, 1], [108439, 1], [109237, 1], [110039, 0]],
    plans=[dict(at=108192, A=290, p=0.92, tPress=113034), dict(at=109085, A=226, p=0.925, tPress=110894, why='coin', starts=2)],
    beepsVideo=[50.74, 51.25, 51.74], boxCloseVideo=3654, L_video=2652, pressA=[494, 496], outcome='the Spike Top stayed, the Lava Bubble fled')))
save('encc_ban_f.json.gz', dict(clip='0839-f1', W=W, H=H, pics=pics(D39, 2490, 2580, S39), truth=dict(
    fight=1, mode='jump', s38='b2aef3f7', F=38, pre=1, alts=[dict(nc=21, ex=1)], tL=342618, rate=33.4375, A=354, rolls=[9, 29],
    coin=[[345152, -1], [345954, -1], [346761, 1], [347555, 1], [348357, 0], [349159, 1], [349953, 1], [350755, 0], [351566, 1], [352368, 1], [353171, 1], [353973, 1]],
    plans=[dict(at=347076, A=355), dict(at=347419, A=288, starts=1), dict(at=349795, A=354, starts=4)], beepVideo=54.64, boxCloseVideo=3289, outcome='all fled')))
save('encc_ban_g.json.gz', dict(clip='0839-f2', W=W, H=H, pics=pics(D39, 4118, 4215, S39), truth=dict(
    fight=2, mode='hammer', s38='1cc27606', F=38, pre=1, alts=[dict(nc=16, ex=9), dict(nc=40, ex=9)], tL=369918.7, rate=33.4375, A=[259, 260], rolls=[61, 22],
    coins=[15, 63, 87, 111, 159, 183, 207],
    coin=[[370550, -1], [371369, -1], [372154, 1], [372953, 1], [373755, 1], [374565, 0], [375368, 1], [376170, 1]],
    plans=[dict(at=374378, A=512), dict(at=374386, A=511, starts=2), dict(at=374397, A=525, starts=3), dict(at=375216, A=351, starts=4), dict(at=376814, A=256, starts=6, tPress=378329)],
    beepVideo=78.69, boxCloseVideo=4727, outcome='the first Spike Top stayed (61), the second fled')))
