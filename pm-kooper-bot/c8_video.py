"""Render a c8 route to a small mp4 with the real video plugin on Xvfb (one PNG per game frame, frame counter and
input caption drawn on top, then ffmpeg).  Run from /tmp/claude-0/pm/bot1:
  Xvfb :97 -screen 0 800x600x24 &
  DISPLAY=:97 M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so M64P_DATA=/usr/share/games/mupen64plus \
  M64P_DBG=1 python3 .../c8_video.py state 'prog-json' seed pre out.mp4 'title'"""
import os, sys, json, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c8_sim import *
from PIL import ImageGrab, ImageDraw
st, prog, seed, pre, out, title = sys.argv[1], json.loads(sys.argv[2]), int(sys.argv[3], 0), int(sys.argv[4]), sys.argv[5], sys.argv[6]
tmp = '/dev/shm/c8/vid%d' % os.getpid(); os.makedirs(tmp, exist_ok=True)
e = Emu('pm-jp.z64', tmp + '/data'); e.load(st); e.w32(SEED, seed); e.w32(SEED2, seed)
m0 = where(e)[1]; f = 0; res = None
def cap(b, x, y):
    s = []
    if b & Z: s.append('Z')
    if b & A: s.append('A')
    if x or y: s.append('stick(%d,%d)' % (x, y))
    return ' '.join(s) or '-'
for b, x, y, n in [(0, 0, 0, pre)] + prog + [(0, 0, 0, 60)]:
    for i in range(n):
        bb = b if i == 0 else b & ~Z
        e.step(bb, x, y, 2); f += 1
        im = ImageGrab.grab(bbox=(80, 60, 720, 540), xdisplay=os.environ.get('DISPLAY')).resize((480, 360))
        d = ImageDraw.Draw(im); d.rectangle((0, 0, 480, 30), fill=(0, 0, 0))
        d.text((6, 3), '%s   frame %d' % (title, f), fill=(255, 255, 255)); d.text((6, 16), 'input: ' + cap(bb, x, y), fill=(255, 255, 0))
        im.save('%s/f%04d.png' % (tmp, f))
        gm = e.s16(GAME_MODE)
        if gm == 8: res = 'enc'
        if gm in (5, 7) or where(e)[1] != m0: res = 'exit'
        if res: break
    if res: break
for k in range(15): shutil.copy('%s/f%04d.png' % (tmp, f), '%s/f%04d.png' % (tmp, f + 1 + k))   # hold the last frame
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', tmp + '/f%04d.png', '-c:v', 'libx264', '-crf', '30',
                '-pix_fmt', 'yuv420p', out], check=True)
shutil.rmtree(tmp)
print(res, f, os.path.getsize(out))
