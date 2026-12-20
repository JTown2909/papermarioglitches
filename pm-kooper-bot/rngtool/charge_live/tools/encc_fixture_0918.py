"""ChargeTime v334 (Any% English, Crooked Cartridge): the fixtures of the runner's v330 run 12-20 09:18 (Kolorado and both kzn_03 fights,
the session log's reads: Kolorado 13a60050, fight 1 d92b6ef8 -> 835edaa9, fight 2 1c788b31 -> c4216694; no seed watch).
  FRAMES: xNNNNN.png (the run's 60 fps video pictures, NNNNN its index: Kolorado 1502-1532, fight 1 2276-2368, fight 2 4074-4170; the
  video's t = the page clock's t - 826.45 s)
  -> fixtures/encc_ban_h.json.gz (fight 1), encc_ban_i.json.gz (fight 2): the banner's region (PAD 16, 4-bit, every distinct picture) as
     encc_fixture_1829.py, the log's reads, L on the page clock (worked back from the logged plans), the coin spin starts and the plans;
     fixtures/encc_kol_h.json.gz: Kolorado's region at KOL.SW x KOL.SH. LOG (the session log): its settings and press record go in
     encc_ban_h's env (the page replays with them).
usage: python3 -I encc_fixture_0918.py OUTROOT FRAMES LOG"""
import sys, os, json, gzip, base64
import numpy as np
from PIL import Image
OUT, FD, LOG = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8-sig'))
ENV = dict(settings=LOG['settings'], presses=LOG.get('more', {}).get('presses', []))
def gray(v):
    im = np.asarray(Image.open('%s/x%05d.png' % (FD, v)).convert('RGB')).astype(np.int32)
    return ((im[..., 0] * 77 + im[..., 1] * 150 + im[..., 2] * 29) >> 8).astype(np.uint8)
def pack4(g): q = (g.astype(np.int32) >> 4).astype(np.uint8).ravel(); q = np.concatenate([q, np.zeros(len(q) & 1, np.uint8)]); return base64.b64encode(((q[0::2] << 4) | q[1::2]).astype(np.uint8).tobytes()).decode()
def pics(v0, v1, cut):
    out, last = [], None
    for v in range(v0, v1 + 1):
        g = cut(gray(v))
        if last is not None and np.abs(g.ravel()[::7].astype(np.int32) - last.ravel()[::7].astype(np.int32)).mean() < 0.6: continue     # shkChanged
        last = g; out.append(dict(v=v, t=round(v * 1000 / 60, 2), g4=pack4(g)))
    return out
def save(name, fx):
    p = os.path.join(OUT, 'fixtures', name)
    with gzip.open(p, 'wt') as fh: json.dump(fx, fh, separators=(',', ':'))
    print(name, len(fx['pics']), 'pictures', os.path.getsize(p), 'bytes')
x0, y0, w, h = 452, 222, 680, 52; PAD = 16
ban = lambda g: g[y0 - PAD:y0 + h + PAD, x0 - PAD:x0 + w + PAD]
# L on the page clock: tPress = tL - vlag 50 - rate + (A + D - 0.5 + off -4.5) * rate, rate 33.4375 (fight 1: 718 / 716 -> 865648.5; fight 2:
# 899 / 729 -> 895630); the coin spin starts are the log's coinPhaseDraws [t, draw 1 / 0 / -1 not read] after L
save('encc_ban_h.json.gz', dict(clip='0918-f1', W=w + 2 * PAD, H=h + 2 * PAD, env=ENV, pics=pics(2276, 2368, ban), truth=dict(
    fight=1, mode='jump', first='d92b6ef8', sF='835edaa9', F=38, pre=1, states=192, tL=865648.5, rate=33.4375, seen=864445, frames=865704, searchMs=5530,
    coin=[[868133, -1], [868935, -1], [869738, 1], [870544, 0], [871347, 1], [872149, 1], [872968, 1], [873770, 1], [874572, 0], [875375, 1],
          [876177, 0], [876971, 1], [877773, 0], [878584, 1], [879386, 1], [880189, 1]],
    plans=[dict(at=871274, A=718, tPress=889473), dict(at=872804, A=716, tPress=889389, starts=4), dict(at=875223, A=435, tPress=880004, starts=7)])))
save('encc_ban_i.json.gz', dict(clip='0918-f2', W=w + 2 * PAD, H=h + 2 * PAD, pics=pics(4074, 4170, ban), truth=dict(
    fight=2, mode='hammer', first='1c788b31', sF='c4216694', F=38, pre=1, states=528, tL=895630, rate=33.4375, seen=894405, frames=895766, searchMs=5205,
    coin=[[896916, -1], [897735, -1], [898537, 1], [899335, 1], [900137, 0], [900940, 1], [901750, 1], [902553, 1], [903355, 1], [904157, 1], [904951, 1],
          [905754, 0], [906556, 1], [907366, 0], [908169, 1], [908971, 1], [909773, 0], [910576, 1], [911378, 1]],
    plans=[dict(at=901034, A=899, tPress=925456), dict(at=901064, A=729, tPress=919782, starts=3), dict(at=909666, A=599, tPress=915453, starts=14)])))
KX, KY, KW, KH, SW, SH = 436, 20, 744, 210, 372, 210
kol = lambda g: np.asarray(Image.fromarray(g[KY:KY + KH, KX:KX + KW]).resize((SW, SH), Image.BILINEAR))
save('encc_kol_h.json.gz', dict(clip='0918-kol', W=SW, H=SH, region=[KX, KY, KW, KH], pics=pics(1502, 1532, kol), truth=dict(
    seed='13a60050', toBanner=600, banner1='d92b6ef8', seen=851503, frames=851835, searchMs=5146)))
