"""figures/isk05_door_slit.png: top view of isk_05's doorway corner - walls, the closed door, invisible wall 8 (the slit),
the exit floor, and where Mario can really stand (isk05_reach.py points, arg 1). PIL only."""
import json, sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'data', 'isk05_collision.json')))
R = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else None
X0, X1, Z0, Z1, K = 380, 540, -345, -205, 5
W, H = (X1 - X0) * K, (Z1 - Z0) * K
im = Image.new('RGB', (W, H + 150), 'white'); d = ImageDraw.Draw(im)
def P(x, z): return ((x - X0) * K, (z - Z0) * K)
col = [(10, (168, 218, 220), 'landing y25 (collider 10)'), (0, (42, 157, 143), 'exit floor (0): standing here loads isk_04'),
       (5, (85, 85, 85), 'room walls (5)'), (3, (38, 70, 83), 'passage walls (3)'), (1, (141, 153, 174), 'passage end (1)'),
       (2, (230, 57, 70), 'door (2): solid after the Stone Chomp ambush'), (8, (244, 162, 97), 'invisible wall 8: seals the slit')]
for t in D['colliders'][11]['tris']:          # room floor (y 0..50), light
    if t['n'][1] > 0.9: d.polygon([P(v[0], v[2]) for v in t['v']], fill=(235, 228, 214))
for t in D['colliders'][5]['tris']:
    if t['n'][1] > 0.9: d.polygon([P(v[0], v[2]) for v in t['v']], fill=(235, 228, 214))
for flat in (True, False):
    for cid, c, lab in col:
        for t in D['colliders'][cid]['tris']:
            pts = [P(v[0], v[2]) for v in t['v']]
            if t['n'][1] < -0.9: continue              # ceilings
            if flat and cid == 5: continue
            if flat and t['n'][1] > 0.9: d.polygon(pts, fill=tuple(int(0.55 * a + 0.45 * 255) for a in c))
            elif not flat and abs(t['n'][1]) <= 0.9: d.line(pts + [pts[0]], fill=c, width=5 if cid in (2, 8) else 2)
if R:
    for p in R['pts']:
        if p[1] > 20: x, y = P(p[0], p[2]); d.point((x, y), fill=(29, 53, 87))
for i, (cid, c, lab) in enumerate(col + [(None, (29, 53, 87), 'dots: Mario centre reached by walking / spinning (door shut)')]):
    y = H + 8 + 18 * i; d.rectangle([10, y, 30, y + 12], fill=c); d.text((38, y), lab, fill='black')
d.text((10, 4), 'isk_05 Pyramid Stone Room, doorway corner, top view (x right, z down)', fill='black')
im.save(os.path.join(HERE, 'figures', 'isk05_door_slit.png')); print('ok')
