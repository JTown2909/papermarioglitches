"""video of the kzn_11 route (route json of per-frame inputs from the entry state). Run on Xvfb with a video plugin:
Xvfb :61 -screen 0 800x600x24 & DISPLAY=:61 M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so
usage: kzn11_video.py ROUTE.json OUT.mp4"""
import os, sys, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kzn11_lib import *
from PIL import Image, ImageDraw, ImageFont
route, outp = json.load(open(sys.argv[1])), sys.argv[2]
raw = '/dev/shm/kzn11/vraw'; os.makedirs(raw, exist_ok=True)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
font, big = ImageFont.truetype(F % '', 14), ImageFont.truetype(F % '-Bold', 18)
LABELS = [(0, '1. walk in, stand back from the edge'), (55, '2. run + jump onto the left platform as it comes in'),
          (83, '3. wait on its left end'), (193, '4. run + jump onto the island when the gap closes'),
          (235, '5. chain Speedy Spins right, hugging the bottom wall'), (363, '6. stop on the island\'s right tip, C-down'),
          (375, '7. ride Lakilester through the bottom-right lava to the exit')]
e = make_emu('vid'); e.load(STATE); area0 = where(e)[:2]; frames = []
for f, (b, x, y) in enumerate(route):
    e.step(b, x, y, 2)
    path = os.path.join(raw, 'f%04d.png' % f); subprocess.run(['import', '-window', 'root', path], check=True)
    p = player(e); bs = bubbles(e)
    d = {i: math.hypot(bn['x'] - p['x'], bn['z'] - p['z']) for i, bn in bs.items()}
    frames.append((path, f + 1, b, x, y, p, d))
    m = e.s16(GAME_MODE)
    if m == GM_CHANGE_MAP or where(e)[:2] != area0 or m != GM_WORLD or p['action'] in (0x15, 0x17): break
res = 'exit' if (e.s16(GAME_MODE) == GM_CHANGE_MAP or where(e)[:2] != area0) else 'mode %d action %d' % (e.s16(GAME_MODE), player(e)['action'])
print('replay with video:', res, len(frames), flush=True)
tmp = '/dev/shm/kzn11/vfr'; os.makedirs(tmp, exist_ok=True)
for n, (path, fr, b, sx, sy, p, d) in enumerate(frames):
    im = Image.new('RGB', (593, 430), (20, 20, 20))
    im.paste(Image.open(path).crop((103, 96, 696, 460)).convert('RGB'), (0, 0))
    dr = ImageDraw.Draw(im)
    lab = [l for f0, l in LABELS if fr - 1 >= f0][-1]
    dr.text((6, 4), lab, fill=(255, 220, 120), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    btn = ('A ' if b & A_BTN else '') + ('Z ' if b & Z_BTN else '') + ('C-DOWN' if b & CD_BTN else '')
    dr.text((8, 370), 'frame %3d  Mario (%.0f, %.0f)  stick (%d, %d) %s' % (fr, p['x'], p['z'], sx, sy, btn), fill=(255, 255, 255), font=big)
    dr.text((8, 398), 'Lava Bubble distance: 1 = %s   2 = %s   (contact < 20)' % tuple(
        ('%.0f' % d[i]) if i in d else '-' for i in (100, 101)), fill=(255, 160, 120), font=font)
    im.save(os.path.join(tmp, 'c%04d.png' % n))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(tmp, 'c%04d.png'), '-pix_fmt', 'yuv420p',
                '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '26', outp], check=True)
sel = [i for i, fr in enumerate(frames) if 225 <= fr[1] <= 380]
for j, i in enumerate(sel): os.link(os.path.join(tmp, 'c%04d.png' % i), os.path.join(tmp, 's%04d.png' % j))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '10', '-i', os.path.join(tmp, 's%04d.png'), '-pix_fmt', 'yuv420p',
                '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '26', outp.replace('.mp4', '_island_slow.mp4')], check=True)
print('wrote', outp)
