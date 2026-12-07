#!/usr/bin/env python3
"""Read the RNG seed off a console recording that shows an fp (practice ROM) memory watch of gRandSeed.

Set-up on the console: fp menu -> watches -> add a watch, address 800743F0 (JP gRandSeed), type u32, shown in hex.
Put it in a corner away from the coin box, the area around Mario, the battle menu and the sky.

The watch is 8 hex digits in fp's fixed-width font. This tool crops the box you give it from every video frame, splits it
into 8 equal cells, and classifies each cell against glyph templates. Templates come from a calibration frame whose seed
you read by eye (--calib FRAME=HEX: one is enough, the decoder then follows the RNG stream frame by frame and learns the glyphs), else from a generic monospace font
(rougher). Each read is then checked against the RNG: two reads are consistent when one is a whole number of RNG steps
(seed*0x5D588B65+1) after the other, within --maxsteps; inconsistent reads are flagged.

Usage:
  python3 -I seed_ocr.py VIDEO --box X,Y,W,H [--calib FRAME=HEX ...] [--fps 60] [--every 1] [--out seeds.csv]
  python3 -I seed_ocr.py --selftest          (synthetic watch overlay: renders known seeds, reads them back)

Output CSV: frame, time_s, seed (8 hex or ?), score (0..1 template match), steps_from_prev (RNG steps since the last good
read, or blank), ok (1 = on the stream from the previous good read).
Needs ffmpeg, numpy, Pillow. Untrusted videos: run with python3 -I and pass paths as arguments."""
import argparse, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HEX = '0123456789abcdef'
M32 = 0xFFFFFFFF
A = 0x5D588B65


def adv(s):
    return (s * A + 1) & M32


def steps_between(s0, s1, maxsteps):
    """RNG steps from s0 to s1 (0..maxsteps), or None"""
    s = s0
    for k in range(maxsteps + 1):
        if s == s1: return k
        s = adv(s)
    return None


def frames(video, box, fps, every):
    """yield (index, grey crop as float array) for every `every`-th frame, read through ffmpeg at `fps`"""
    x, y, w, h = box
    cmd = ['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=%g,crop=%d:%d:%d:%d,format=gray' % (fps, w, h, x, y),
           '-f', 'rawvideo', '-']
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = w * h; i = 0
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        if i % every == 0: yield i, np.frombuffer(b, np.uint8).reshape(h, w).astype(np.float32)
        i += 1
    p.wait()


def frame_at(video, box, fps, idx):
    for i, g in frames(video, box, fps, 1):
        if i == idx: return g
    raise SystemExit('frame %d not in the video' % idx)


CW, CH = 12, 16     # every cell is resampled to this size before matching


def cells(g):
    """the crop split into 8 equal-width digit cells, each normalised (text bright on dark, or the reverse: made bright)"""
    g = g - g.min(); g = g / (g.max() or 1)
    if g.mean() > 0.5: g = 1 - g                  # dark text on a light box
    h, w = g.shape; out = []
    for k in range(8):
        c = g[:, int(round(k * w / 8)):int(round((k + 1) * w / 8))]
        im = Image.fromarray((c * 255).astype(np.uint8)).resize((CW, CH), Image.BILINEAR)
        v = np.asarray(im, np.float32) / 255; v = v - v.mean(); n = np.linalg.norm(v)
        out.append(v / n if n else v)
    return out


def font_templates():
    path = next((p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
                             '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf') if os.path.exists(p)), None)
    f = ImageFont.truetype(path, 28) if path else ImageFont.load_default()
    T = {}
    for ch in HEX:
        im = Image.new('L', (24, 32), 0); ImageDraw.Draw(im).text((3, 0), ch, fill=255, font=f)
        T[ch] = cells_one(np.asarray(im, np.float32))
    return T


def cells_one(g):
    g = g - g.min(); g = g / (g.max() or 1)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((CW, CH), Image.BILINEAR)
    v = np.asarray(im, np.float32) / 255; v = v - v.mean(); n = np.linalg.norm(v)
    return v / n if n else v


def calib_templates(video, box, fps, calibs):
    """templates averaged from frames whose seed is known (FRAME=HEX)"""
    acc = {}
    for spec in calibs:
        fi, hx = spec.split('='); hx = hx.strip().lower().rjust(8, '0')
        cs = cells(frame_at(video, box, fps, int(fi)))
        for ch, c in zip(hx, cs): acc.setdefault(ch, []).append(c)
    T = {ch: np.mean(v, axis=0) for ch, v in acc.items()}
    missing = [ch for ch in HEX if ch not in T]
    if missing:
        F = font_templates()
        for ch in missing: T[ch] = F[ch]
        print('calibration lacks %s: generic font used for those digits' % ''.join(missing), file=sys.stderr)
    return T


def read(g, T):
    """the 8 digits and the weakest cell's match score"""
    s, worst = '', 1.0
    for c in cells(g):
        best = max(T, key=lambda ch: float((T[ch] * c).sum()))
        sc = float((T[best] * c).sum()); s += best; worst = min(worst, sc)
    return s, worst


def stream_tables(K):
    """A^k and C_k (mod 2^32) for k = 0..K: seed after k steps = A^k * s + C_k"""
    Ak = np.empty(K + 1, np.uint64); Ck = np.empty(K + 1, np.uint64); a, c = 1, 0
    for k in range(K + 1):
        Ak[k], Ck[k] = a, c; a = (a * A) & M32; c = (c * A + 1) & M32
    return Ak, Ck


def sims(g, T):
    """8 x 16 match of every cell against every glyph"""
    cs = cells(g)
    return np.array([[float((T[ch] * c).sum()) for ch in HEX] for c in cs], np.float32)


def run(video, box, fps, every, calibs, out, minscore, maxsteps):
    """free reads (best glyph per cell), or with a calibration the stream decoder: from the last good seed, the seed k
    = 0..maxsteps RNG steps on whose 8 digits best match the cells (so one known seed is enough), with the glyph
    templates refined from every confident frame"""
    T = calib_templates(video, box, fps, calibs) if calibs else font_templates()
    prev = int(calibs[0].split('=')[1], 16) if calibs else None
    Ak, Ck = stream_tables(maxsteps); sh = np.array([28, 24, 20, 16, 12, 8, 4, 0], np.uint64)
    acc = {ch: [T[ch] * 4, 4] for ch in HEX}
    rows = []; bad = 0
    for i, g in frames(video, box, fps, every):
        S = sims(g, T)
        free = ''.join(HEX[j] for j in S.argmax(1)); fsc = float(S.max(1).min())
        k = None
        if prev is not None:
            cand = (Ak * np.uint64(prev) + Ck) & np.uint64(M32)
            dig = ((cand[:, None] >> sh[None, :]) & np.uint64(15)).astype(np.int64)
            tot = S[np.arange(8)[None, :], dig].min(1)          # the weakest cell decides
            kb = int(tot.argmax()); sc = float(tot[kb])
            if sc >= minscore:
                k = kb; s = '%08x' % int(cand[kb])
            elif fsc >= minscore + 0.2:                          # off the stream (a reset): re-anchor on a confident free read
                s, sc = free, fsc
            else:
                rows.append((i, i / fps, '?', max(sc, fsc), '', 0)); continue
        else:
            s, sc = free, fsc
            if sc < minscore: rows.append((i, i / fps, '?', sc, '', 0)); continue
        ok = int(k is not None or prev is None)
        if not ok: bad += 1
        prev = int(s, 16)
        if sc > 0.8:                                             # refine the templates on confident frames
            for ch, c in zip(s, cells(g)):
                a = acc[ch]; a[0] = a[0] + c; a[1] += 1; v = a[0] / a[1]; T[ch] = v / (np.linalg.norm(v) or 1)
        rows.append((i, i / fps, s, sc, '' if k is None else k, ok))
    with open(out, 'w') as f:
        f.write('frame,time_s,seed,score,steps_from_prev,ok\n')
        for r in rows: f.write('%d,%.3f,%s,%.3f,%s,%d\n' % r)
    good = sum(1 for r in rows if r[2] != '?' and r[5])
    print('%d frames: %d on the stream, %d re-anchored, %d unreadable -> %s' % (len(rows), good, bad, sum(1 for r in rows if r[2] == '?'), out))


def selftest():
    """render a watch-like overlay (8 hex digits, a few fonts sizes / positions) over noise, then read it back"""
    import random, tempfile
    rnd = random.Random(7); s = 0x1234abcd; seq = []
    d = tempfile.mkdtemp(dir='/dev/shm' if os.path.isdir('/dev/shm') else None)
    path = next((p for p in ('/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',
                             '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf') if os.path.exists(p)), None)
    f = ImageFont.truetype(path, 18)
    for n in range(120):
        for _ in range(rnd.randint(0, 3)): s = adv(s)
        seq.append(s)
        im = Image.fromarray((np.random.RandomState(n).rand(240, 320) * 90).astype(np.uint8)).convert('RGB')
        dr = ImageDraw.Draw(im); dr.rectangle((8, 8, 8 + 8 * 11 + 4, 8 + 24), fill=(0, 0, 0))
        for k, ch in enumerate('%08x' % s): dr.text((10 + 11 * k, 10), ch, fill=(255, 255, 255), font=f)
        im.save(os.path.join(d, 'f%04d.png' % n))
    vid = os.path.join(d, 'v.mkv')
    subprocess.run(['ffmpeg', '-v', 'error', '-framerate', '60', '-i', os.path.join(d, 'f%04d.png'), '-c:v', 'libx264', '-crf', '12',
                    '-pix_fmt', 'yuv420p', vid], check=True)
    box = (10, 9, 88, 22); out = os.path.join(d, 'seeds.csv')
    calib = ['0=%08x' % seq[0]]
    run(vid, box, 60, 1, calib, out, 0.5, 16)
    got = [l.split(',') for l in open(out).read().split('\n')[1:] if l]
    right = sum(1 for r in got if r[2] == '%08x' % seq[int(r[0])])
    print('selftest: %d / %d frames read exactly' % (right, len(seq)))
    for fn in os.listdir(d): os.remove(os.path.join(d, fn))
    os.rmdir(d)
    return right == len(seq)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video', nargs='?'); ap.add_argument('--box', help='X,Y,W,H of the 8 digits in video pixels')
    ap.add_argument('--calib', action='append', default=[], help='FRAME=HEX: a frame whose seed you read by eye')
    ap.add_argument('--fps', type=float, default=60); ap.add_argument('--every', type=int, default=1)
    ap.add_argument('--out', default='seeds.csv'); ap.add_argument('--minscore', type=float, default=0.5)
    ap.add_argument('--maxsteps', type=int, default=4000, help='RNG steps allowed between two good reads')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest: sys.exit(0 if selftest() else 1)
    if not a.video or not a.box: ap.error('VIDEO and --box are needed (or --selftest)')
    run(a.video, tuple(int(v) for v in a.box.split(',')), a.fps, a.every, a.calib, a.out, a.minscore, a.maxsteps)
