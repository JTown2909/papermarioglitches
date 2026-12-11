"""Record the runner's clip mechanism in the emulator, with a RAM caption on every frame.
The stored sign box is stood in for by its only effect on the conversation: when it finishes closing it writes
true to the shared closed flag D_802DB264.  We write that flag on the frame Bub-ulb's last message (0087) opens
(the same thing a stored box closing at that moment does).  SpeakToPlayer(0087) returns, Set(GF_MAC02_Gift_MagicalSeed1)
runs, the conversation ends, and Mario walks with the 0087 box still on screen - with the flag ALREADY set.
He walks into the south exit (mac_03), comes back, and Bub-ulb is popped up; talking gives no second seed.
Run: DISPLAY=:93 M64P_GFX=.../mupen64plus-video-glide64mk2.so python3 seed_demo_video.py OUTDIR
(emulator data dir needs Glide64mk2.ini).  Without M64P_GFX it runs headless and only prints the log."""
import os, sys, json, subprocess
from seedlib import *
OUT = sys.argv[1] if len(sys.argv) > 1 else None
if OUT: os.makedirs(OUT, exist_ok=True)
e = Emu('pm-jp.z64', '/dev/shm/pmbot/vid')
for i in range(5): e.step(0, 0, 0, 2)
e.load('/dev/shm/seedstates/bubulb_front.st')
log = []
def frame(b, sx, sy, tag):
    e.step(b, sx, sy, 2)
    s = status(e); s['tag'] = tag; s['i'] = len(log)
    log.append(s)
    if OUT and os.environ.get('M64P_GFX'):
        subprocess.run(['import', '-window', 'root', os.path.join(OUT, 'f%04d.png' % s['i'])], check=True)
    return s
injected = False
s = frame(A, 0, 0, 'talk to Bub-ulb')
for f in range(400):
    pr = [p[1] for p in s['pr']]
    if not injected and '0x40087' in pr:
        e.w32(MSG_CLOSED, 1); injected = True; tag = '0087 opens; stored box closes (closed flag=1)'
    else:
        tag = 'conversation' if s['enc'] == 4 else 'Mario free'
    b = A if (f % 8 == 0 and not injected) else 0
    sx, sy = (stick_to(e, 0, 700, 80)[:2] if (injected and s['dis'] == 0) else (0, 0))
    s = frame(b, sx, sy, tag)
    if s['mode'] != GM_WORLD: break
print('left at', s['i'], s)
for f in range(260):
    s = frame(0, 0, 0, 'map change')
    if s['mode'] == GM_WORLD and s['map'][1] == MAP_MAC_03 and f > 30: break
for f in range(40): s = frame(0, 0, 0, 'in mac_03')
for f in range(400):
    s = frame(0, 0, 80, 'back to mac_02')
    if s['map'][1] == MAP_MAC_02 and s['mode'] == GM_WORLD and f > 60: break
for f in range(60): s = frame(0, 0, 0, 'back in mac_02')
bub = [n for n in npcs(e) if n['id'] == 2]
print('back', s, 'bubulb', bub)
# talk again: jump into the planter and talk
for f in range(200):
    sx, sy, d = stick_to(e, 35, 500, 60)
    if d < 3: break
    s = frame(0, sx, sy, 'walk to Bub-ulb')
for k in range(25): s = frame(A if k < 8 else 0, 70, 0, 'jump into planter')
for k in range(40):
    sx, sy, d = stick_to(e, 150, 500, 40)
    if d < 50: break
    s = frame(0, sx, sy, 'approach')
s = frame(A, 0, 0, 'talk again')
for f in range(200):
    s = frame(A if f % 8 == 0 else 0, 0, 0, 'talk again')
    if f > 20 and s['enc'] == 2 and not s['pr']: break
print('end', s, key_items(e))
json.dump(log, open(os.path.join(OUT, 'log.json') if OUT else '/dev/shm/seedruns/demo_log.json', 'w'), default=str)
