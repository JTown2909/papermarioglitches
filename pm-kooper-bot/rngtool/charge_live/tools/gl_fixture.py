"""ChargeTime v302 (Glitchless) test fixtures: one emulator run of jan_15 (the Putrid Piranha laugh with B held, the walk, the battle to the
menu; charge_live/README.md v302 "End to end") cut down to what the page samples, plus its truth:
  - the laugh: pictures 0..5 (picture k = the grab after step k = frame k-1) as synthetic 1280x720 captures (shake_map/synth_capture.py's
    resample, blur 0.9, noise 4, seed 1), the line 'put' region + PAD 16, gray, 4 bits a pixel (shk_fixture.py's format);
  - Mario's entry: pictures E-40 .. E+45, the jan15 entry region (shared/entry_anim_data.js) at its sample size, gray bytes;
  - truth: the menu frame M, E, the entry roll, the seed before frame 0's shake block, the seed / next coin before M, every coin draw from
    the battle load on [frame, roll], and, from the pass-2 run at the planned frame (PASS2.json), A, the four Spook rolls and the actors left.
v309: a held laugh (log.pressed, gl_hold_render.py): the laugh pictures to its A + 4, the truth R, the shake counts, the chomp and coin frames.
usage: gl_fixture.py RENDERDIR PASS2.json|- OUT.json.gz"""
import sys, os, json, gzip, base64
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..')
sys.path.insert(0, os.path.join(R, 'shared', 'entry_anim'))
from build_refs import samp
D, P2, OUT = sys.argv[1:4]
MUL = 0x5D588B65
def rint(s, mx):
    m = 1000 if mx == 1 else 1009 if mx == 100 else mx; d = 0xFFFFFFFF // (m + 1)
    while True:
        s = (s * MUL + 1) & 0xFFFFFFFF; v = s // d
        if v <= m: return s, (1 if v >= 501 else 0) if mx == 1 else v // 10 if mx == 100 else v
src = open(os.path.join(R, 'charge_live', 'shake_data.js')).read(); SD = json.loads(src[src.index('const D = ') + 10:src.index(';\n  if (typeof module')])
ea = open(os.path.join(R, 'shared', 'entry_anim_data.js')).read(); EAD = json.loads(ea[ea.index('const D = ') + 10:ea.index(';\n  if (typeof module')])['jan15']
x, y, w, h = SD['lines']['put']['region']; PAD = 16
rng = np.random.default_rng(1)
def cap(g):
    im = Image.open('%s/g%04d.png' % (D, g)).convert('RGB').resize((960, 720), Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.9))
    c = np.zeros((720, 1280, 3), float); c[:, 310:1270] = np.asarray(im, float); c += rng.normal(0, 4.0, c.shape)
    c = np.clip(c, 0, 255).astype(int); return (c[..., 0] * 77 + c[..., 1] * 150 + c[..., 2] * 29) >> 8
log = json.load(open(D + '/log.json')); Rw = {r['f']: r for r in log['rows']}; M = log['menu']
E = next(r['f'] for r in log['rows'] if any(c[0] == 'evt_RandInt' and c[1] == 100 for c in r['d']))
G = next(f for f in sorted(Rw) if f >= 0 and Rw[f]['gm'] != 4)
def draws(r):
    s = r['s0']; o = []
    for nm, mx in r['d']:
        if nm == 'step': s = rint(s, 1)[0]; continue
        s2, v = rint(s, mx); o.append((nm, mx, s, v)); s = s2
    return o
entry = next(v for nm, mx, s, v in draws(Rw[E]) if nm == 'evt_RandInt' and mx == 100)
s0 = next(s for nm, mx, s, v in draws(Rw[0]) if nm.startswith('8012'))
coins = [[f, v] for f in sorted(Rw) if f >= G for nm, mx, s, v in draws(Rw[f]) if nm == 'coin']
ncM = next((f - M for f in range(M, M + 60) if f in Rw and any(c[0] == 'coin' for c in Rw[f]['d'])), None)
out = dict(W=w + 2 * PAD, H=h + 2 * PAD, frames=[], entry=dict(sw=EAD['sw'], sh=EAD['sh'], first=E - 40, g=[]),
           truth=dict(seed=log['seed'], M=M, E=E, G=G, entry=entry, s0='%08x' % s0, s_menu='%08x' % Rw[M]['s0'], nc_menu=ncM, coins=coins))
LAST = log['pressed'] + 4 if log.get('pressed') is not None else 5     # v309: a held laugh (gl_hold_render.py) to its A + 4
if log.get('pressed') is not None:
    SH = ('8012ffd0', '8012fff0')
    out['truth'].update(R=log['pressed'] - 1, closed=log['closed'], shk=[sum(1 for c in Rw[f]['d'] if c[0] in SH) // 2 for f in range(0, log['closed'] + 1)],
                        chomps=[f for f in sorted(Rw) if 0 <= f < G and any(c[0] == 'evt_RandInt' and c[1] == 5 for c in Rw[f]['d'])],
                        field_coins=[f for f in sorted(Rw) if 0 <= f < G and any(c[0] == 'coin' for c in Rw[f]['d'])])
for g in range(0, LAST + 1):
    r = (cap(g)[y - PAD:y + h + PAD, x - PAD:x + w + PAD] >> 4).astype(np.uint8).ravel()
    if len(r) % 2: r = np.append(r, 0)
    out['frames'].append(dict(f=g, g4=base64.b64encode((r[0::2] << 4 | r[1::2]).astype(np.uint8).tobytes()).decode()))
for g in range(E - 40, E + 46):
    out['entry']['g'].append(base64.b64encode(samp('%s/g%04d.png' % (D, g), EAD['region'], EAD['sw'], EAD['sh']).tobytes()).decode())
if P2 != '-':
    p2 = json.load(open(P2)); rolls = [v for r in p2['rows'] for nm, mx, s, v in draws(r) if nm == '8027f2dc']
    assert '%08x' % {r['f']: r for r in p2['rows']}[M]['s0'] == out['truth']['s_menu'], 'pass 2 is not the same run up to the menu'
    out['truth'].update(spookA=p2['spookA'], rolls=rolls, acts=[a[0] for a in p2['acts']], mash='period 3 (q 52-53)')
json.dump(out, gzip.open(OUT, 'wt', compresslevel=9)); print(OUT, os.path.getsize(OUT), out['truth'])
