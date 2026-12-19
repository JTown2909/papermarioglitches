"""ChargeTime v320 (Any% English, Crooked Cartridge): the fixtures of the runner's console attempt 12-18 18:29 (both kzn_03 fights and
Kolorado's line, the fp seed watch of gRandSeed 0x80074410 under the game picture: tools/seed_ocr.py --box 925,693,210,26 with 7 --calib
frames, 5326 / 5351 pictures on the RNG stream).
  CLIPDIR: bf/aNNNN.png (fight 1, video frames 2700-2900), bf/bNNNN.png (fight 2, 4250-4450), bf/kNNNN.png (Kolorado, 1510-1545), seeds.csv
  -> fixtures/encc_ban_c.json.gz (fight 1), encc_ban_d.json.gz (fight 2): the banner's region (ECD.ban.region, PAD 16) at the console px the
     capture has it (the page's ecBox at the default map), 4-bit, every distinct picture, with the watch's truth;
     fixtures/encc_kol_c.json.gz: Kolorado's region (ECM.KOL.region) sampled at KOL.SW x KOL.SH as the page samples it, every distinct picture.
usage: python3 -I encc_fixture_1829.py OUTROOT CLIPDIR"""
import sys, os, json, csv, gzip, base64
import numpy as np
from PIL import Image
OUT, CD = sys.argv[1], sys.argv[2]
S = {int(r['frame']): r['seed'] for r in csv.DictReader(open(os.path.join(CD, 'seeds.csv')))}
def gray(c, v):
    im = np.asarray(Image.open('%s/bf/%s%04d.png' % (CD, c, v)).convert('RGB')).astype(np.int32)
    return ((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8).astype(np.uint8)
def pack4(g): q = (g.astype(np.int32) >> 4).astype(np.uint8).ravel(); q = np.concatenate([q, np.zeros(len(q) & 1, np.uint8)]); return base64.b64encode(((q[0::2] << 4) | q[1::2]).astype(np.uint8).tobytes()).decode()
def pics(c, v0, v1, cut):
    out, last = [], None
    for v in range(v0, v1 + 1):
        g = cut(gray(c, v))
        if last is not None and np.abs(g.ravel()[::7].astype(np.int32) - last.ravel()[::7].astype(np.int32)).mean() < 0.6: continue     # shkChanged
        last = g; out.append(dict(v=v, t=round(v * 1000 / 60, 2), g4=pack4(g), seed=S.get(v, '?')))
    return out
def save(name, fx):
    p = os.path.join(OUT, 'fixtures', name)
    with gzip.open(p, 'wt') as fh: json.dump(fx, fh, separators=(',', ':'))
    print(name, len(fx['pics']), 'pictures', os.path.getsize(p), 'bytes')
x0, y0, w, h = 452, 222, 680, 52; PAD = 16
ban = lambda g: g[y0 - PAD:y0 + h + PAD, x0 - PAD:x0 + w + PAD]
# fight 1 (jump): f0 2758 (13 glyphs), frame 4 2768, frame 38 on 2841, frame 39's seed on 2843 (48 draws: 1 world draw), the rolls' tick 424 after L
# (the watch's first 3-draw jump, 3697; every watched seed a tick end with the coin on 19, 67, 115, ...): the runner's A 302, rolls 25 3 (both fled)
save('encc_ban_c.json.gz', dict(clip='1829-f1', W=w + 2 * PAD, H=h + 2 * PAD, pics=pics('a', 2754, 2851, ban), truth=dict(
    fight=1, mode='jump', f0=2758, L=2843, s38='11cb5053', sL=S[2843], nc=20, ex=1, ncL=19, TR=424, A=302, rolls=[25, 3], coins=[19, 67, 115, 163, 187, 211], D=3, outcome='all fled')))
# fight 2 (hammer, after fight 1's make): world draws on every frame (gaps 5-12), frame 22 never seen; frame 38 on 4365, frame 39 on 4367 (57 draws);
# the rolls on 5004: two readings fit every watched seed (coin 23 ticks after L: TR 317, A 195, ex 10; or the coin in frame 39: TR 318, A 196, ex 9),
# rolls 3 63 either way (one Spike Top stayed)
save('encc_ban_d.json.gz', dict(clip='1829-f2', W=w + 2 * PAD, H=h + 2 * PAD, pics=pics('b', 4283, 4375, ban), truth=dict(
    fight=2, mode='hammer', f0=4279, L=4367, s38='17acfc90', sL=S[4367], alts=[dict(nc=24, ex=10, A=195), dict(nc=1, ex=9, A=196)], rolls=[3, 63], outcome='one Spike Top stayed')))
KX, KY, KW, KH, SW, SH = 436, 20, 744, 210, 372, 210
kol = lambda g: np.asarray(Image.fromarray(g[KY:KY + KH, KX:KX + KW]).resize((SW, SH), Image.BILINEAR))
# Kolorado: the line on 1520 (print), 1522, 1524 (whole, level), 1526, 1528 (28 19 19 19 19 draws); the seed after it a826873d; fight 1's banner
# frame 4 block starts 888 draws on
save('encc_kol_c.json.gz', dict(clip='1829-kol', W=SW, H=SH, region=[KX, KY, KW, KH], pics=pics('k', 1514, 1545, kol), truth=dict(
    seed=S[1528], frames=[1520, 1522, 1524, 1526, 1528], toBanner=888, banner1='b1802965')))
