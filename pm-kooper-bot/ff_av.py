"""Captioned video + game audio of the Forever Forest (mim_04) seed dupe (ff_dupe.run with real inputs).
Same capture as seed_av.Rec (Glide window grab per game frame, frames paced by the emulated COP0 clock, game audio from
audcap.so), with a caption bar for this room: GF_MIM04_Gift_MagicalSeed3 and Magical Seed 3 count in large type,
then map / action / encounter state / PlayerStatus.inputDisabledCount (+ the 0x2000 input-off flag) / partner.
Run: PM_TMP=/dev/shm/pmbot/ffvid DISPLAY=:93 M64P_DATA=/usr/share/games/mupen64plus
  M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so M64P_AUDIO=/dev/shm/pmbot/audcap.so
  AUDCAP_FILE=/dev/shm/pmbot/aud.raw python3 ff_av.py OUT.mp4 [--mac02]
--mac02 records ff_mac02_check.run instead (Toad Town Bub-ulb with inputDisabledCount -1 written in RAM).
--spring records ff_spring.run (kzn_03 spring B -1, then the pause-gap talk with Kolorado).
Without M64P_GFX nothing is captured (the RAM log still runs)."""
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageGrab
import seed_av
from seed_av import FD
import ff_dupe
from fflib import *

ENC = {0: 'none', 1: 'create', 2: 'neutral', 3: 'pre-battle', 4: 'TALK', 5: 'post-battle'}
MAPN = {(12, 3): 'mim_04', (12, 4): 'mim_05', (1, 3): 'mac_02', (1, 4): 'mac_03', (18, 2): 'kzn_03'}
ACTS = {**ACT_NAMES, 6: 'LAUNCH', 38: 'USE_SPRING', 7: 'LAND_SWITCH'}


class FFRec(seed_av.Rec):
    mac = False   # True: caption the Toad Town seed (GF_MAC02_Gift_MagicalSeed1, item 0x2B) instead
    spring = False  # True: caption for the kzn_03 spring run (input count in large type instead of the seed flag)

    def step(self, b, x, y, tag=None):
        e = self.e
        e.step(b, x, y, 2)
        c = e.count(); self.vis += ((c - self.last) & 0xFFFFFFFF) / seed_av.VI_COUNT; self.last = c
        if tag is not None: self.note = tag
        s = ff_status(e)
        if self.mac: s['flag'], s['seeds'] = seed_flag(e), n_seeds(e)
        s['tag'] = self.note; s['t'] = self.vis / 60; s['i'] = len(self.log); s['b'] = b
        self.log.append(s)
        if self.on:   # PIL's XCB grab of the Xvfb root window (same picture as `import -window root`, ~25x faster)
            ImageGrab.grab(xdisplay=os.environ['DISPLAY']).save(os.path.join(self.raw, 's%05d.png' % s['i']), compress_level=1)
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
        if self.spring:
            off = int(s['psf'], 16) & 0x2000
            dr.rounded_rectangle((6, y0, 300, y0 + 34), radius=6, fill=(150, 30, 30) if s['cnt'] < 0 else (40, 60, 110))
            dr.text((14, y0 + 5), 'input count = %d' % s['cnt'], fill=(255, 255, 255), font=big)
            dr.text((312, y0 + 2), 'input %s%s' % ('OFF' if off else 'on', '  PAUSED' if int(s['psf'], 16) & 0x20 else ''),
                    fill=(255, 220, 120), font=big)
        else:
            dr.rounded_rectangle((6, y0, 300, y0 + 34), radius=6, fill=(150, 30, 30) if fl else (25, 110, 40))
            dr.text((14, y0 + 5), 'GF_Seed%d flag = %d' % (1 if self.mac else 3, fl), fill=(255, 255, 255), font=big)
            dr.text((312, y0 + 2), 'seeds held: %d' % s['seeds'], fill=(255, 220, 120), font=big)
        m = MAPN.get(tuple(s['map']), str(tuple(s['map'])))
        if s['mode'] == 8: m += ' BATTLE'
        cnt = s['cnt']
        lab = '%s | %s | enc %s | ' % (m, ACTS.get(s['act'], s['act']), ENC.get(s['enc'], s['enc']))
        dr.text((6, y0 + 40), lab, fill=(230, 230, 230), font=mid)
        w = dr.textlength(lab, font=mid)
        inp = 'input count %d %s' % (cnt, 'OFF' if int(s['psf'], 16) & 0x2000 else 'on')
        dr.text((6 + w, y0 + 40), inp, fill=(255, 120, 120) if cnt < 0 else (120, 220, 255), font=mid)
        w += dr.textlength(inp + '  ', font=mid)
        dr.text((6 + w, y0 + 40), '%s%s' % (PARTNERS.get(s['partner'], s['partner']), ' (USE)' if s['pact'] else ''),
                fill=(200, 200, 200), font=mid)
        btn = ''.join(n for bit, n in ((A, 'A'), (START, 'S'), (Z, 'Z'), (B, 'B')) if s['b'] & bit) or '-'
        boxes = ','.join(p[1].replace('0xe00', '') for p in s['pr']) or '-'
        dr.text((6, y0 + 62), 'f%04d in:%s box:%s  %s' % (s['i'], btn, boxes, s['tag']), fill=(200, 200, 200), font=sm)
        return im


if __name__ == '__main__':
    mac = '--mac02' in sys.argv
    spring = '--spring' in sys.argv
    out = [a for a in sys.argv[1:] if not a.startswith('--')][0]
    e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/ffvid'))
    if spring:
        import ff_spring as mod
        e.load(mod.START_STATE)
    elif mac:
        import ff_mac02_check as mod
        e.load(mod.START_STATE); e.step(0, 0, 0, 2)
    else:
        mod = ff_dupe
        e.load(ff_dupe.START_STATE)
    rec = FFRec(e, os.path.join(os.environ.get('PM_TMP', '/dev/shm/pmbot/ffvid'), 'raw')); rec.mac = mac; rec.spring = spring; rec.begin()
    res = mod.run(e, lambda b, x, y: rec.step(b, x, y), note=lambda t: setattr(rec, 'note', t))
    print({k: (short(v) if isinstance(v, dict) and 'y' in v else v) for k, v in res.items()})
    os.makedirs('/dev/shm/seedruns', exist_ok=True)
    json.dump(dict(log=rec.log), open('/dev/shm/seedruns/' + os.path.basename(out) + '.log.json', 'w'), default=str)
    rec.finish(out, 'Mt. Lavalava kzn_03: fall onto spring B -> input count -1 (JP, real inputs)' if spring else
               'Toad Town Bub-ulb, input count -1 FORCED in RAM (diagnostic)' if mac else
               'Forever Forest Bub-ulb seed dupe (JP, real inputs after setup)')
