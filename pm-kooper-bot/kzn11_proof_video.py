"""side-by-side proof: the same Lava Bubble state (bubble 1's first wander leg fixed), the same inputs and timing,
only the lane differs (left: the runner's mid-island lane, right: sliding on the bottom wall). Optional third panel:
a clip of the runner at the same room frame. Each panel has a top-down inset with bubble 1's alert circle (90) and
contact circle (20). Run on Xvfb with a video plugin (see kzn11_video.py).
usage: [PROOF_SEED=n] kzn11_proof_video.py YAW DUR LANE_A LANE_B OUT.mp4 [CLIPDIR CLIP_OFFSET]   (clip frame = room frame + offset)
internal: kzn11_proof_video.py capture YAW DUR LANE OUTDIR F0 F1"""
import os, sys, json, math, subprocess, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
P = json.load(open(os.path.join(HERE, 'data', 'kzn11_copy_params.json')))
F0, F1 = 200, 330

def set_b1(e, yaw, dur):
    """bubble 1's first wander leg: heading YAW, DUR frames (both drawn from the RNG at room load)"""
    from kzn11_copy import npcs
    for n in npcs(e):
        if n['id'] != 100: continue
        a = n['addr']; d = math.hypot(n['x'] + 150.0, n['z'] - 10.0); k = max(1, round(d / 0.8))
        e.wf32(a + 0xC, float(yaw)); e.w16(a + 0x8E, dur - (k - 1))
        e.wf32(a + 0x38, -150.0 + 0.8 * k * math.sin(math.radians(yaw))); e.wf32(a + 0x40, 10.0 - 0.8 * k * math.cos(math.radians(yaw)))
    if os.environ.get('PROOF_SEED'):                  # the RNG seed for every later draw (the chase), as in the fit
        from kzn11_copy import SEED; e.w32(SEED, int(os.environ['PROOF_SEED']))

def capture(yaw, dur, lane, out, f0, f1):
    from kzn11_copy import make_emu, copy_route, npcs, STATE, GAME_MODE, GM_WORLD
    os.makedirs(out, exist_ok=True); tag = 'pv%d' % os.getpid(); os.makedirs('/dev/shm/kzn11/' + tag, exist_ok=True)
    shutil.copy('/usr/share/games/mupen64plus/Glide64mk2.ini', '/dev/shm/kzn11/' + tag + '/')
    e = make_emu(tag); e.load(STATE); log = []
    class Stop(Exception): pass
    # record after each step: hook runs before the step, so capture the previous frame's result here
    state = {'last': None}
    def hook(e, f, p, b):
        if state['last'] is not None and f0 <= state['last'] <= f1:
            fr = state['last']; subprocess.run(['import', '-window', 'root', os.path.join(out, 'f%04d.png' % fr)], check=True)
            b1 = [n for n in npcs(e) if n['id'] == 100]
            log.append({'f': fr, 'x': p['x'], 'z': p['z'], 'mode': e.s16(GAME_MODE),
                        'bx': b1[0]['x'] if b1 else None, 'bz': b1[0]['z'] if b1 else None, 'bs': b1[0]['speed'] if b1 else 0})
        state['last'] = f
        if f > f1: raise Stop()
    try: r = copy_route(e, dict(P, lane=lane), on_land=lambda e, f: set_b1(e, yaw, dur), on_frame=hook); res = r['result']
    except Stop: res = 'running'
    # a battle freezes the world: keep grabbing until f1 so both panels have the same length
    while log and log[-1]['f'] < f1 and e.s16(GAME_MODE) != GM_WORLD:
        e.step(0, 0, 0, 2); fr = log[-1]['f'] + 1
        subprocess.run(['import', '-window', 'root', os.path.join(out, 'f%04d.png' % fr)], check=True)
        log.append(dict(log[-1], f=fr, mode=e.s16(GAME_MODE)))
    json.dump({'result': res, 'log': log}, open(os.path.join(out, 'log.json'), 'w'))

def compose(yaw, dur, la, lb, outp, clip=None, off=0):
    from PIL import Image, ImageDraw, ImageFont
    Fn = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
    font, big = ImageFont.truetype(Fn % '', 12), ImageFont.truetype(Fn % '-Bold', 14)
    base = '/dev/shm/kzn11/proof'; dirs = []
    for i, lane in enumerate((la, lb)):
        d = os.path.join(base, 'p%d' % i); shutil.rmtree(d, ignore_errors=True)
        subprocess.run([sys.executable, os.path.abspath(__file__), 'capture', str(yaw), str(dur), str(lane), d, str(F0), str(F1)], check=True)
        dirs.append(d)
    logs = [json.load(open(os.path.join(d, 'log.json'))) for d in dirs]
    W, H = 400, 300; npan = 3 if clip else 2; tmp = os.path.join(base, 'c'); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    title = ['the runner\'s lane (z %.0f)' % la, 'same inputs, sliding on the bottom wall (z 65)']
    caught = [None, None]; battle = [None, None]
    for n in range(F1 - F0 + 1):
        fr = F0 + n; im = Image.new('RGB', (W * npan, H + 128), (18, 18, 18)); dr = ImageDraw.Draw(im)
        for i in range(2):
            ent = [x for x in logs[i]['log'] if x['f'] == fr]
            path = os.path.join(dirs[i], 'f%04d.png' % fr)
            if not ent or not os.path.exists(path): continue
            ent = ent[0]; im.paste(Image.open(path).crop((104, 100, 696, 500)).convert('RGB').resize((W, H)), (i * W, 0))
            d = math.hypot(ent['bx'] - ent['x'], ent['bz'] - ent['z']) if ent['bx'] is not None else None
            if caught[i] is None and (ent['mode'] != 4 or (d is not None and d < 20)): caught[i] = fr
            if battle[i] is None and ent['mode'] != 4: battle[i] = fr
            dr.text((i * W + 6, 4), title[i], fill=(255, 220, 120), font=big, stroke_width=2, stroke_fill=(0, 0, 0))
            col = (255, 90, 90) if caught[i] else (255, 255, 255)
            dr.text((i * W + 6, H + 4), 'room frame %d   Mario z %.0f' % (fr, ent['z']), fill=(255, 255, 255), font=big)
            dr.text((i * W + 6, H + 22), 'bubble 1 distance %s%s' % ('%.0f' % d if d is not None else '-',
                    ('   CHASING' if ent['bs'] > 1.5 else '   wandering')), fill=(255, 170, 120), font=font)
            if caught[i]: dr.text((i * W + 6, H + 38), 'TOUCHED at %d -> encounter%s' % (caught[i], ' (battle loads %d)' % battle[i] if battle[i] else ''), fill=col, font=big)
            # top-down inset: island strip x -480..420, z -20..85 (camera looks from +z: down = toward the camera)
            ox, oy, sc = i * W + 10, H + 58, 0.42
            X = lambda x: ox + (x + 480) * sc; Z = lambda z: oy + (z + 20) * sc * 0.6
            dr.rectangle((X(-480), Z(-20), X(420), Z(85)), outline=(90, 90, 90))
            dr.line((X(-480), Z(65), X(420), Z(65)), fill=(70, 70, 140))
            if ent['bx'] is not None:
                bx, bz = X(ent['bx']), Z(ent['bz'])
                for r, c in ((90, (255, 200, 0)), (20, (255, 60, 60))):
                    dr.ellipse((bx - r * sc, bz - r * sc * 0.6, bx + r * sc, bz + r * sc * 0.6), outline=c)
                dr.ellipse((bx - 3, bz - 3, bx + 3, bz + 3), fill=(255, 120, 0))
            mx, mz = X(ent['x']), Z(ent['z']); dr.ellipse((mx - 3, mz - 3, mx + 3, mz + 3), fill=(255, 40, 40))
        if clip:
            cf = os.path.join(clip, '%04d.png' % (fr + off))
            if os.path.exists(cf): im.paste(Image.open(cf).convert('RGB').crop((0, 16, 484, 348)).resize((W, H)), (2 * W, 0))
            dr.text((2 * W + 6, 4), 'runner\'s clip 2, same room frame', fill=(200, 220, 255), font=big, stroke_width=2, stroke_fill=(0, 0, 0))
        lx, ly = (2 * W + 6, H + 6) if clip else (6, H + 112)
        for j, t in enumerate(['same bubble state in both emulator panels:', 'bubble 1 first leg heading %d, RNG seed fixed' % yaw,
                               '(fitted to clip 2: same alert and battle frames)', 'top views: red dot = Mario, orange = bubble 1,',
                               'yellow ring = alert radius 90, red ring = contact 20,', 'blue line = bottom-wall lane (z 65)']):
            dr.text((lx, ly + 16 * j), t, fill=(200, 200, 200), font=font)
        im.save(os.path.join(tmp, 'c%04d.png' % n))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '15', '-i', os.path.join(tmp, 'c%04d.png'), '-pix_fmt', 'yuv420p',
                    '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', outp], check=True)
    shutil.rmtree(base)
    print('contact', caught, 'battle', battle, [l['result'] for l in logs], 'wrote', outp, os.path.getsize(outp))

if __name__ == '__main__':
    if sys.argv[1] == 'capture':
        capture(int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5], int(sys.argv[6]), int(sys.argv[7]))
    else:
        compose(int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5],
                sys.argv[6] if len(sys.argv) > 6 else None, int(sys.argv[7]) if len(sys.argv) > 7 else 0)
