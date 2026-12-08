"""Write the Charge reader's data for the Lakilester fight (battle 0x1905, flo_01; Mario's Super Charge, badge 0x10C; Sushie out,
Normal Boots) into readouts/data/:
  charge_mario_ref_lk.json   Mario's patch at frame -1 (format of charge_live/mario_ref.json), EMULATOR render
  charge_lk_reader.json      camera check (vs charge_cams_mario_route.json), centre, burst brightness of each render vs the
                             emulator Hallway Super Charge curve (charge_dup_reader.json), the suggested page curve
from jc_probe.py logs (camera, centre; no shots) and lc_render.py render dirs (s%04d.png, truth.json).
usage: python3 lc_reader_data.py PROBE1.json PROBE2.json RENDER1 RENDER2 [RENDER...]"""
import sys, os, json, base64, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RT = os.path.join(HERE, '..', '..'); DATA = os.path.join(RT, 'readouts', 'data')
sys.path.insert(0, os.path.join(RT, 'jr_charge'))
from jc_mario_ref import shift
p1, p2 = sys.argv[1:3]; RD = sys.argv[3:]
def creation(L): return next(f for f, fr in enumerate(L) if any(x[0] == '0xe00d6160' for x in fr['calls']))
def cams(L):
    c = creation(L); cen = L[c]['fx'][min(L[c]['fx'], key=lambda a: int(a, 16))][0][1:4]
    return cen, [L[c + n]['cam'][:20] for n in range(48)]
def luma(fn):
    a = np.asarray(Image.open(fn).convert('RGB')).astype(np.int32)
    return ((77 * a[..., 0] + 150 * a[..., 1] + 29 * a[..., 2] + 128) >> 8).astype(np.uint8)
cen, C1 = cams(json.load(open(p1))); cen2, C2 = cams(json.load(open(p2)))
route = json.load(open(os.path.join(DATA, 'charge_cams_mario_route.json')))
maxdiff = lambda A, B: max(abs(a - b) for ra, rb in zip(A, B) for a, b in zip(ra, rb))
cam = {'second_seed_max_abs': maxdiff(C1, C2), 'route_max_abs': maxdiff(route['cams'], C1), 'centre': cen, 'centre2': cen2, 'route_centre': route['centre']}
print('camera', cam)
T = [json.load(open(d + '/truth.json')) for d in RD]
def bright(d, c):
    m = lambda n: luma('%s/s%04d.png' % (d, c + n + 1))[79:441, 47:599].astype(float).mean()
    b = np.mean([m(n) for n in range(-6, 0)]); return [round(m(n) - b, 1) for n in range(46)]
X0, Y0, W, H = 160, 236, 160, 120
F = [luma('%s/s%04d.png' % (d, t['c'])) for d, t in zip(RD, T)]
P = F[0][Y0:Y0 + H, X0:X0 + W]
hwref = json.load(open(os.path.join(RT, 'charge_live', 'mario_ref.json')))
HR = np.frombuffer(base64.b64decode(hwref['b64']), np.uint8).reshape(hwref['h'], hwref['w'])
xs = {'lk_patch_on_render_%d' % i: shift(P, F[i]) for i in range(1, len(F))}
xs['hallway_capture_patch_on_lk'] = shift(HR, F[0])
print('Mario patch (dx, dy, ncc):', xs)
M = np.array(C1[0][:16]).reshape(4, 4); vw, vh, vx, vy = C1[0][16:20]
v = np.array(cen + [1.0]) @ M; sx = vx + (v[0] / v[3] + 1) / 2 * vw; sy = vy + (1 - v[1] / v[3]) / 2 * vh
json.dump({'x0': X0, 'y0': Y0, 'w': W, 'h': H, 'b64': base64.b64encode(P.tobytes()).decode(),
           'centre_world': cen, 'centre_raster': [round(2 * sx, 1), round(2 * sy, 1)],
           'note': 'Mario before the Charge (frame -1, 640x480 game raster luma) in the Lakilester arena (Flower Fields flo_01, Sushie out, '
                   'Normal Boots): EMULATOR render (Glide64), not a capture. Cross-scores (dx, dy, ncc): %s' % xs},
          open(os.path.join(DATA, 'charge_mario_ref_lk.json'), 'w'))
BB = [bright(d, t['c']) for d, t in zip(RD, T)]
dup = json.load(open(os.path.join(DATA, 'charge_dup_reader.json')))
bh = dup['burst_brightness_emulator']['hallway_t1']
CHG_BRIGHT_DUP_PAGE = None
bm = [float(np.mean([b[n] for b in BB])) for n in range(46)]
doc = {'fight': 'Lakilester (Flower Fields, battle 0x1905, stage flo_01), Mario Super Charge (badge 0x10C, +3), Sushie out, Normal Boots',
       'frame0': 'first energy_in_out(6) creation = Super Charge confirm + 13 (all logged runs); second on frame 3',
       'camera': cam, 'centre_world': cen, 'centre_raster_640x480': [round(2 * sx, 1), round(2 * sy, 1)],
       'nuisance_draws_during_rays': 'background flowers: 4 draws per spawn (x 250, z 40, life 30, wait 20), first on their frame; next spawn 20 + wait (lc_model.py, 80 of 80 runs exact)',
       'burst_brightness_emulator': {'renders': {t['truth']: b for t, b in zip(T, BB)}, 'mean': [round(x, 1) for x in bm], 'hallway_t1': bh,
                                     'mean_minus_hallway': [round(a - b, 1) for a, b in zip(bm, bh)]},
       'mario_patch_cross_scores': xs}
json.dump(doc, open(os.path.join(DATA, 'charge_lk_reader.json'), 'w'), indent=1, default=list)
print('mean - hallway (frames 0..45):', doc['burst_brightness_emulator']['mean_minus_hallway'])
