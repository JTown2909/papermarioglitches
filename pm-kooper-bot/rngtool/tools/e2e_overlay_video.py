#!/usr/bin/env python3
"""A short video of an emulator end-to-end turn with the game's true RNG seed and the page's reading drawn on it.

Input: a fight directory written by fb2_route/fb14_e2e.py with KEEP=1 KEEPJ=1 TRUTH=1 LIVE=1 (TURNS=1 is enough): the
emulator screenshots of the turn (a1t1a/s%04d.png, one per game step), truth.json (the seed before every game step) and
live_res.json (the page's events). Each frame shows, on top, the true seed and the game step; below, what the page knew at
that moment: reading the Charge, its lock (and whether that seed is on the true stream, and where), its plan (target frame,
window, chance, whether the true state is among the plan's states), and the press.

Usage: python3 e2e_overlay_video.py FIGHT_DIR OUT.mp4 [SEGMENT=a1t1a]"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

A, M32 = 0x5D588B65, 0xFFFFFFFF

def on_stream(truth, seed, maxk=600):
    """the game step whose seed reaches `seed` within maxk draws, latest such step (the draw count from it)"""
    best = None
    for i, s in enumerate(truth):
        x = int(s, 16)
        for k in range(maxk):
            if x == seed: best = (i, k); break
            x = (x * A + 1) & M32
    return best

def main(d, out, seg='a1t1a'):
    T = json.load(open(os.path.join(d, 'truth.json'))); truth, GM1 = T['s0'], T['GM1']
    L = json.load(open(os.path.join(d, 'live_res.json'))); t0 = L['t0']; ev = L['events']
    rep = json.load(open(os.path.join(d, 'report.json')))
    g_of = lambda t: (t - t0) * 60 / 1000 * 29.97 / 60          # page time -> game step (the capture fed at 60 fps)
    marks = []                                                  # (game step, text)
    for e in ev:
        k = e.get('ev'); g = g_of(e['t'])
        if k == 'chargeTrigger': marks.append((g, 'page: Charge seen, reading the rays'))
        elif k == 'fb14Lock':
            st = on_stream(truth, int(e['a'], 16)); where = ('true stream: step %d +%d draws' % st) if st else 'NOT on the true stream'
            marks.append((g, 'page: locked %s (%s), %d states - %s' % (e['a'], e.get('how'), e.get('states', 0), where)))
        elif k == 'fb14Plan':
            w = e.get('w') or {}
            marks.append((g, 'page: plan clock %d (window %s-%s), %.0f%% with the spread' % (e['target'], w.get('start'), w.get('end'), 100 * e.get('p', 0))))
        elif k == 'fb14TruthPlan':
            marks.append((g, 'truth: the game\'s own state is %s the plan\'s states (%d of %d)' % ('AMONG' if e.get('nS') else 'NOT among', e.get('nS', 0), e.get('n', 0))))
    t1 = rep['turns'][0]; sk = t1.get('skip') or {}; press = sk.get('global_')
    if press is not None: marks.append((press, 'press: confirm on game step %d (clock %d) -> %s' % (press, press - GM1, 'Bowser missed' if t1.get('miss') else 'Bowser hit')))
    marks.sort()
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 13)
    big = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', 18)
    src = os.path.join(d, seg); shots = sorted(f for f in os.listdir(src) if f.endswith('.png'))
    tmp = tempfile.mkdtemp(dir='/dev/shm' if os.path.isdir('/dev/shm') else None)
    for i, f in enumerate(shots):
        im = Image.open(os.path.join(src, f)).convert('RGB'); W, H = im.size
        can = Image.new('RGB', (W, H + 110), (0, 0, 0)); can.paste(im, (0, 34)); dr = ImageDraw.Draw(can)
        s = truth[i] if i < len(truth) else '--------'
        dr.text((8, 7), 'TRUE SEED %s   game step %d   clock %d' % (s, i, i - GM1), fill=(255, 230, 80), font=big)
        lines = [txt for g, txt in marks if g <= i][-5:]
        for j, txt in enumerate(lines): dr.text((8, H + 38 + 14 * j), txt[:96], fill=(160, 255, 160) if txt.startswith('page') else (255, 255, 255), font=font)
        can.save(os.path.join(tmp, 'o%04d.png' % i))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '29.97', '-i', os.path.join(tmp, 'o%04d.png'), '-c:v', 'libx264', '-crf', '30',
                    '-preset', 'slow', '-pix_fmt', 'yuv420p', out], check=True)
    for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)
    print('wrote', out, os.path.getsize(out) // 1024, 'KB')

if __name__ == '__main__': main(*sys.argv[1:])
