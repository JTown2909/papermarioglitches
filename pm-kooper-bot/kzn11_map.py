"""top-down kzn_11 map (PIL): floors coloured by height (lava red), walls black, NPC homes, optional paths.
usage: kzn11_map.py COLL.json OUT.png [paths.json]"""
import json, sys
from PIL import Image, ImageDraw
cols = json.load(open(sys.argv[1])); out = sys.argv[2]
paths = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else []
X0, X1, Z0, Z1, S = -960, 960, -280, 160, 1.0
W, H = int((X1 - X0) * S), int((Z1 - Z0) * S)
im = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(im)
P = lambda x, z: ((x - X0) * S, (z - Z0) * S)
LAVA = {32, 33, 34, 35, 36, 37, 38, 39, 62, 63}
for c in cols:
    for t in c['tris']:
        if t['n'][1] > 0.5:
            y = sum(v[1] for v in t['v']) / 3
            col = (240, 120, 100) if y < 5 else (150, 200, 150) if y < 15 else (120, 160, 220)
            if c['id'] in (25, 26, 29, 30): col = (230, 200, 80)
            d.polygon([P(v[0], v[2]) for v in t['v']], fill=col)
for c in cols:
    for t in c['tris']:
        if t['n'][1] <= 0.5 and max(v[1] for v in t['v']) > 21:
            pts = [P(v[0], v[2]) for v in t['v']]; d.line(pts + pts[:1], fill=(0, 0, 0), width=1)
for x in range(-900, 901, 100):
    d.line([P(x, Z0), P(x, Z0 + 8)], fill=(80, 80, 80)); d.text(P(x + 2, Z0 + 8), str(x), fill=(0, 0, 0))
for z in range(-250, 151, 50):
    d.text(P(X0 + 2, z), str(z), fill=(0, 0, 0))
for (cx, cz, r, col) in [(-150, 10, 90, (255, 0, 0)), (150, 10, 90, (255, 0, 0)), (-150, 10, 120, (255, 150, 0))]:
    d.ellipse([P(cx - r, cz - r), P(cx + r, cz + r)], outline=col, width=2)
for (cx, cz) in [(-300, 15), (0, 15), (325, 15)]:
    r = 60
    d.ellipse([P(cx - r, cz - r), P(cx + r, cz + r)], outline=(160, 0, 160), width=2)
for pth in paths:
    pts = [P(x, z) for x, z in pth['pts']]
    d.line(pts, fill=tuple(pth.get('col', (0, 0, 255))), width=2)
im.save(out)
