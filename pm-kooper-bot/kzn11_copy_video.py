"""side-by-side video: the no-stall copy route (left, emulator, frame = room frame from the entry state) next to the
runner's clip 1 (right, cropped from extracted video frames; clip frame = room frame + 9). Run on Xvfb with a video plugin
(see kzn11_video.py). usage: kzn11_copy_video.py '<json params>' CLIPDIR OUT.mp4   (CLIPDIR holds %04d.png, '' = no clip)"""
import os, sys, json, subprocess, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kzn11_copy import *
from PIL import Image, ImageDraw, ImageFont
P, clip, outp = json.loads(sys.argv[1]), sys.argv[2], sys.argv[3]
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
font, big = ImageFont.truetype(F % '', 13), ImageFont.truetype(F % '-Bold', 15)
raw, tmp = '/dev/shm/kzn11/cvraw', '/dev/shm/kzn11/cvfr'
for d in (raw, tmp): shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
os.makedirs('/dev/shm/kzn11/vid', exist_ok=True); shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', '/dev/shm/kzn11/vid/')
e = make_emu("vid")
inputs = []; e.load(STATE); r = copy_route(e, P, inputs=inputs)
print('route:', r['result'], r['f'], 'land', r['land'], 'mount', r['mount'], flush=True)
Q = default_params(); Q.update(P)
jumps = [f for f in range(r['land'], r['mount'][0]) if inputs[f][0] & A_BTN and not inputs[f - 1][0] & A_BTN]   # bar jumps actually pressed
LAB = [(0, 'run in, jump onto the ledge (A by frame 7-10)'), (14, 'Speedy Spin in place at the ledge edge'),
       (Q['jB'], 'jump onto the platform as it arrives'), (Q['jB'] + 12, 'spin in place on its right end'),
       ] + ([(next(f for f in range(Q['jB'] + 12, Q['jC'] - Q['run_lead']) if inputs[f][1] == Q['fill']), 'no time for another spin')]
            if Q['fill'] and any(inputs[f][1] == Q['fill'] for f in range(Q['jB'] + 12, Q['jC'] - Q['run_lead'])) else []) + [
       (Q['jC'] - Q['run_lead'], 'run right, jump off its end to the island'),
       (r['land'], 'stick down-right + mash Z: slide on the wall'),
       (jumps[0] - 2, 'jump fire bar 1 just before it reaches you'), (jumps[0] + 14, 'spin chain'), (jumps[1] - 2, 'full jump over fire bar 2'),
       (jumps[1] + 14, 'spin chain'), (jumps[2] - 2, 'full jump over fire bar 3'), (jumps[2] + 14, 'C-down once bar 3 points right'),
       (r['mount'][0], 'ride: tip, down into the lava, along the bottom to the exit')]
e.load(STATE); frames = []
for f, (b, x, y) in enumerate(inputs):
    e.step(b, x, y, 2)
    path = os.path.join(raw, 'f%04d.png' % f); subprocess.run(['import', '-window', 'root', path], check=True)
    p = player(e); bs = bubbles(e); d = {i: math.hypot(bn['x'] - p['x'], bn['z'] - p['z']) for i, bn in bs.items()}
    frames.append((path, f + 1, b, p, d))
W, H = 484, 360
for n, (path, fr, b, p, d) in enumerate(frames):
    im = Image.new('RGB', (2 * W if clip else W, H + 54), (20, 20, 20))
    im.paste(Image.open(path).crop((104, 100, 696, 500)).convert('RGB').resize((W, H)), (0, 0))
    cf = os.path.join(clip, '%04d.png' % (fr + 9)) if clip else ''
    if cf and os.path.exists(cf): im.paste(Image.open(cf).convert('RGB').crop((0, 16, 484, 348)).resize((W, H)), (W, 0))
    dr = ImageDraw.Draw(im)
    dr.text((6, 4), [l for f0, l in LAB if fr - 1 >= f0][-1], fill=(255, 220, 120), font=big, stroke_width=2, stroke_fill=(0, 0, 0))
    if clip: dr.text((W + 6, 4), 'runner clip 1 (same room frame)', fill=(200, 220, 255), font=big, stroke_width=2, stroke_fill=(0, 0, 0))
    btn = ('A ' if b & A_BTN else '') + ('Z ' if b & Z_BTN else '') + ('C-DOWN' if b & CD_BTN else '')
    dr.text((8, H + 6), 'room frame %3d   Mario x %.0f z %.0f   %s' % (fr, p['x'], p['z'], btn), fill=(255, 255, 255), font=big)
    dr.text((8, H + 30), 'Lava Bubble distance  1: %s   2: %s' % tuple(('%.0f' % d[i]) if i in d else '-' for i in (100, 101)), fill=(255, 160, 120), font=font)
    im.save(os.path.join(tmp, 'c%04d.png' % n))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(tmp, 'c%04d.png'), '-pix_fmt', 'yuv420p',
                '-vf', 'scale=iw*3/4:-2', '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', outp], check=True)
for d in (raw, tmp): shutil.rmtree(d)
print('wrote', outp, os.path.getsize(outp))
