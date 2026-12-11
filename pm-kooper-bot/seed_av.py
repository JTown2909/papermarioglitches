"""Captioned video + game audio for the mac_02 seed tests.
Run with  DISPLAY=:93 M64P_GFX=.../mupen64plus-video-glide64mk2.so M64P_AUDIO=/dev/shm/pmbot/audcap.so
AUDCAP_FILE=/dev/shm/pmbot/aud.raw  (audcap.so: gcc -O2 -shared -fPIC -o audcap.so audcap.c -I../mupen64plus-core/src/api).
Without M64P_GFX nothing is captured (the scripts still print their RAM log).
Rec.step() steps one game frame, grabs the Glide window, and stores the RAM caption; finish() paces the frames by the
emulated COP0 clock at 30 fps (map loads hold a game frame for several VIs), draws a caption bar under the picture
with GF_MAC02_Gift_MagicalSeed1 in large type, and muxes the audio captured over the same span."""
import os, subprocess, wave, json
from PIL import Image, ImageDraw, ImageFont
from lzslib_seed import *

VI_COUNT = 811363
ACT = {0: 'IDLE', 1: 'WALK', 2: 'RUN', 3: 'JUMP', 5: 'HOP', 8: 'FALL', 9: 'STEP_DOWN', 10: 'LAND', 11: 'STEP_DOWN_LAND',
       12: 'TALK', 26: 'SPIN'}
MAPS = {(1, 3): 'mac_02', (1, 4): 'mac_03', (1, 2): 'mac_01'}
EXIT_TO = {0: 'mac_04', 1: 'mac_01', 2: 'mim_10', 3: 'mac_03'}   # mac_02 exit colliders deiliw/deilin/deilie/deilis
ENC = {0: 'neutral', 2: 'neutral', 4: 'TALK', 1: 'battle'}
FD = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'


class Rec:
    def __init__(self, e, raw):
        self.e, self.raw = e, raw
        self.on = bool(os.environ.get('M64P_GFX'))
        os.makedirs(raw, exist_ok=True)
        for fn in os.listdir(raw):
            if fn.endswith('.png') or fn.endswith('.wav') or fn.endswith('.mp4'): os.remove(os.path.join(raw, fn))
        self.log = []; self.note = ''; self.excol = 3
        self.af = os.environ.get('AUDCAP_FILE')

    def begin(self):
        """call right after the start state is loaded"""
        self.aoff = os.path.getsize(self.af) if self.af and os.path.exists(self.af) else 0
        self.last = self.e.count(); self.vis = 0.0

    def step(self, b, x, y, tag=None):
        e = self.e
        e.step(b, x, y, 2)
        c = e.count(); self.vis += ((c - self.last) & 0xFFFFFFFF) / VI_COUNT; self.last = c
        if tag is not None: self.note = tag
        s = lz_status(e); s['tag'] = self.note; s['t'] = self.vis / 60; s['i'] = len(self.log); s['b'] = b
        self.log.append(s)
        if self.on:
            subprocess.run(['import', '-window', 'root', os.path.join(self.raw, 's%05d.png' % s['i'])], check=True)
        return s

    def caption(self, s, title):
        W, GW, GH, BH = 592, 592, 400, 92
        im = Image.new('RGB', (W, GH + BH), (14, 14, 18))
        im.paste(Image.open(os.path.join(self.raw, 's%05d.png' % s['i'])).crop((104, 100, 104 + GW, 100 + GH)).convert('RGB'), (0, 0))
        dr = ImageDraw.Draw(im)
        big, mid, sm = ImageFont.truetype(FD % '-Bold', 22), ImageFont.truetype(FD % '-Bold', 15), ImageFont.truetype(FD % '', 13)
        dr.text((6, 6), title, fill=(255, 255, 255), font=sm, stroke_width=2, stroke_fill=(0, 0, 0))
        y0 = GH + 6
        fl = s['flag']
        dr.rounded_rectangle((6, y0, 300, y0 + 34), radius=6, fill=(150, 30, 30) if fl else (25, 110, 40))
        dr.text((14, y0 + 5), 'GF_Seed1 flag = %d' % fl, fill=(255, 255, 255), font=big)
        dr.text((312, y0 + 2), 'seeds held: %d' % s['seeds'], fill=(255, 220, 120), font=big)
        ex = s['exit']
        if ex: self.excol = ex['col']
        if s['changing'] or s['mode'] != 4: exs, col = 'FIRED', (255, 120, 120)
        elif ex is None: exs, col = 'none', (170, 170, 170)
        elif ex['paused']: exs, col = 'stored, PAUSED', (255, 200, 80)
        else: exs, col = 'stored', (120, 220, 255)
        m = MAPS.get(tuple(s['map'][:2]), str(s['map'][:2]))
        lab = '%s | %s | enc %s | exit->%s: ' % (m, ACT.get(s['act'], s['act']), ENC.get(s['enc'], s['enc']),
                                                       EXIT_TO.get(self.excol, self.excol))
        dr.text((6, y0 + 40), lab, fill=(230, 230, 230), font=mid)
        w = dr.textlength(lab, font=mid)
        dr.text((6 + w, y0 + 40), exs, fill=col, font=mid)
        boxes = ','.join(p[1].replace('0x400', '') for p in s['pr']) or '-'
        btn = ''.join(n for bit, n in ((A, 'A'), (Z, 'Z'), (B, 'B')) if s['b'] & bit) or '-'
        dr.text((6, y0 + 62), 'f%03d  in:%s  box:%s  %s' % (s['i'], btn, boxes, s['tag']), fill=(200, 200, 200), font=sm)
        return im

    def finish(self, out, title):
        if not self.on: return
        vf = 0
        for s in self.log:
            im = self.caption(s, title)
            target = round(s['t'] * 30)
            while vf <= target:
                im.save(os.path.join(self.raw, 'c%05d.png' % vf)); vf += 1
        vid = os.path.join(self.raw, 'v.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(self.raw, 'c%05d.png'),
                        '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', vid], check=True)
        if self.af and os.path.exists(self.af + '.rate'):
            rate = int(open(self.af + '.rate').read()); data = open(self.af, 'rb').read()[self.aoff:]
            lead = len(data) / 4 / rate - vf / 30          # sound is queued a little ahead of the picture
            if lead > 0: data = data[int(lead * rate) * 4:]
            wv = os.path.join(self.raw, 'a.wav'); w = wave.open(wv, 'wb'); w.setnchannels(2); w.setsampwidth(2)
            w.setframerate(rate); w.writeframes(data); w.close()
            print('audio rate %d lead %.3f s' % (rate, lead))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', wv, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k',
                            '-shortest', out], check=True)
        else:
            os.replace(vid, out)
        print('wrote', out, os.path.getsize(out))
