"""Write the Charge reader's data for the Blooper fight (Toad Town Tunnels, tik_01's Blooper; Mario's Charge badge 0x10A,
Normal Boots, Goombario out) into readouts/data/:
  charge_cams_mario_bl.json   per-frame gCameras[1] for frames 0..47 and the rays' centre (format of charge_cams_mario_route.json)
  charge_mario_ref_bl.json    Mario's patch at frame -1 (format of charge_live/mario_ref.json), EMULATOR render
  charge_bl_reader.json       centre, nuisance draws, burst brightness (this arena vs the emulator Hallway curve stored in
                              charge_dup_reader.json), the suggested CHG_BRIGHT for this arena
from ../../jr_charge/jc_probe.py logs with Glide64 screenshots of the Charge here (two seeds).
usage: python3 bl_reader_data.py LOG1 SHOTS1 LOG2 SHOTS2"""
import sys, os, json, base64, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RT = os.path.join(HERE, '..', '..'); DATA = os.path.join(RT, 'readouts', 'data')
sys.path.insert(0, os.path.join(RT, 'jr_charge'))
from jc_mario_ref import shift
l1, s1, l2, s2 = sys.argv[1:5]
def creation(L): return next(f for f, fr in enumerate(L) if any(x[0] == '0xe00d6160' for x in fr['calls']))
def cams(L):
    c = creation(L); cen = L[c]['fx'][min(L[c]['fx'], key=lambda a: int(a, 16))][0][1:4]
    return c, cen, [L[c + n]['cam'][:20] for n in range(48)]
def luma(fn):
    a = np.asarray(Image.open(fn).convert('RGB')).astype(np.int32)
    return ((77 * a[..., 0] + 150 * a[..., 1] + 29 * a[..., 2] + 128) >> 8).astype(np.uint8)
def bright(d, c):
    m = lambda n: luma('%s/%04d.png' % (d, c + n + 1))[79:441, 47:599].astype(float).mean()
    b = np.mean([m(n) for n in range(-6, 0)]); return [round(m(n) - b, 1) for n in range(46)]
L1, L2 = json.load(open(l1)), json.load(open(l2))
c1, cen, C1 = cams(L1); c2, cen2, C2 = cams(L2)
route = json.load(open(os.path.join(DATA, 'charge_cams_mario_route.json')))
maxdiff = lambda A, B: max(abs(a - b) for ra, rb in zip(A, B) for a, b in zip(ra, rb))
same = {'second_seed': C2 == C1 and cen2 == cen, 'route': route['cams'] == C1 and route['centre'] == cen}
print('camera identical:', same, 'route max abs', maxdiff(route['cams'], C1), 'centre', cen, route['centre'])
json.dump({'centre': cen, 'cams': C1}, open(os.path.join(DATA, 'charge_cams_mario_bl.json'), 'w'))
X0, Y0, W, H = 160, 236, 160, 120
F1, F2 = luma('%s/%04d.png' % (s1, c1)), luma('%s/%04d.png' % (s2, c2))
P = F1[Y0:Y0 + H, X0:X0 + W]
M = np.array(C1[0][:16]).reshape(4, 4); vw, vh, vx, vy = C1[0][16:20]
v = np.array(cen + [1.0]) @ M; sx = vx + (v[0] / v[3] + 1) / 2 * vw; sy = vy + (1 - v[1] / v[3]) / 2 * vh
hwref = json.load(open(os.path.join(RT, 'charge_live', 'mario_ref.json')))
HR = np.frombuffer(base64.b64decode(hwref['b64']), np.uint8).reshape(hwref['h'], hwref['w'])
xs = {'bl_patch_on_bl_seed2': shift(P, F2), 'hallway_capture_patch_on_bl': shift(HR, F1)}
print('Mario patch (dx, dy, ncc):', xs)
json.dump({'x0': X0, 'y0': Y0, 'w': W, 'h': H, 'b64': base64.b64encode(P.tobytes()).decode(),
           'centre_world': cen, 'centre_raster': [round(2 * sx, 1), round(2 * sy, 1)],
           'note': 'Mario before the Charge (frame -1, 640x480 game raster luma) in the Blooper arena (Toad Town Tunnels, Goombario out, '
                   'Normal Boots): EMULATOR render (Glide64), not a capture. Cross-scores (dx, dy, ncc): %s' % xs},
          open(os.path.join(DATA, 'charge_mario_ref_bl.json'), 'w'))
bb1, bb2 = bright(s1, c1), bright(s2, c2)
dup = json.load(open(os.path.join(DATA, 'charge_dup_reader.json')))
bh = dup['burst_brightness_emulator']['hallway_t1']
CHG_BRIGHT = [7.2, 12.5, 19.4, 28, 35.9, 42.1, 47.6, 49.2, 50.4, 53.9, 56.4, 56.9, 58.8, 61.2, 61.2, 61.7, 60.7, 62.1, 59.9, 57.1, 55.5, 50, 45.4,
              40.7, 29.8, 20.3, 14.7, 8.3, 3.4, 2.2, 4.2, 6.5, 7.3, 6.9, 6.8, 6.6, 6.5, 6.3, 6.2, 6, 6, 6, 5.9]   # page curve, frames 3..45
bm = [(a + b) / 2 for a, b in zip(bb1, bb2)]
sug = [round(CHG_BRIGHT[n - 3] + bm[n] - bh[n], 1) for n in range(3, 46)]
oth = {}
for L in (L1, L2):
    c = creation(L)
    for f in range(c, c + 49):
        for a, mx, val in L[f]['calls']:
            if not (a.startswith('0xe00d6') or a in ('0x80146d54', '0x800269ac')): oth[a] = oth.get(a, 0) + 1
hud = []
for L in (L1, L2):
    c = creation(L); conf = next(f for f in range(c - 1, -1, -1) if L[f]['in'][0]); hud.append(c - conf)
doc = {'fight': 'Blooper (Toad Town Tunnels, tik_01), Mario Charge (badge 0x10A, +2? see high_caps/README), Goombario out, Normal Boots, 10 HP',
       'frame0': 'first energy_in_out(6) creation; creation - confirm %s' % hud,
       'centre_world': cen, 'centre_raster_640x480': [round(2 * sx, 1), round(2 * sy, 1)],
       'camera': {'identical': same, 'route_max_abs': maxdiff(route['cams'], C1)},
       'nuisance_draws_during_rays': oth or 'none',
       'burst_brightness_emulator': {'bl_seed1': bb1, 'bl_seed2': bb2, 'hallway_t1': bh,
                                     'max_abs_bl_minus_hallway': round(max(abs(a - b) for a, b in zip(bm, bh)), 1)},
       'CHG_BRIGHT_bl_suggested': {'frames': '3..45', 'values': sug, 'how': 'page CHG_BRIGHT + (emulator Blooper - emulator Hallway); unverified on a capture'},
       'mario_patch_cross_scores': xs}
json.dump(doc, open(os.path.join(DATA, 'charge_bl_reader.json'), 'w'), indent=1, default=list)
print('nuisance', oth or 'none', '| creation - confirm', hud, '| max |bl - hallway|', doc['burst_brightness_emulator']['max_abs_bl_minus_hallway'])
print('suggested', sug)
