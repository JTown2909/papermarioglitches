"""First Strike banner ("せんせいこうげき せいこう!!" / "せんせいこうげきを うけた!", MSG_Menus_*FirstStrike, [Shake][DropShadow]):
log every frame's rand_int calls from the touch to the battle. nok_13 Koopa encounter (states/nok13_e0_laki2.st, from
boss_battle_start.py's setup); MODE walk = walk into the Koopa (he strikes first: enemy first strike), jump = jump on him
(Mario's first strike), hammer = hammer him.
usage: M64P_DBG=1 PYTHONPATH=. fs_probe.py OUT.json MODE [SEEDHEX]"""
import sys, os, json, math
sys.path.insert(0, os.getcwd())
from fflib import *
from nav import stick_world
OUT, MODE = sys.argv[1], sys.argv[2]
SD = int(sys.argv[3], 16) if len(sys.argv) > 3 else 0x12345678
SHAKE = {'8012ffd0', '8012fff0'}
ENC = 0x800B0EF0
f = FF('fsp'); f.load('states/nok13_e0_laki2.st', SD); e = f.e
tx, tz = -650, -150
t0 = None; k = 0
while k < 600 and e.s16(GAME_MODE) == GM_WORLD:
    p = player(e); d = math.hypot(tx - p['x'], tz - p['z'])
    yaw = math.degrees(math.atan2(tx - p['x'], -(tz - p['z']))) % 360
    b = 0
    if MODE == 'jump' and d < 75 and k % 30 == 0: b = A
    if MODE == 'hammer' and d < 45 and k % 30 == 0: b = B
    sx, sy = stick_world(e, yaw) if not (MODE != 'walk' and d < 30) else (0, 0)
    r = f.step(b, sx, sy); k += 1
    if t0 is None and e.u8(0x800A0BB8) != 0: pass
for i in range(200): f.step()
fr = []
for r in f.rows:
    sh = [c for c in r['c'] if c[0] in SHAKE]
    fr.append(dict(f=r['f'], n=r['n'], gm=r['gm'], shake=len(sh), sites=[c[0] + '(%d)' % c[1] for c in r['c']]))
fst = e.s8(ENC + 4)
json.dump(dict(seed='%08x' % SD, mode=MODE, first_strike_type=fst, frames=fr), open(OUT, 'w'), indent=1)
on = [x for x in fr if x['shake']]
print('first strike type', fst, 'banner frames', len(on), 'shake draws', [x['shake'] for x in on])
if on:
    a = on[0]['f']
    for x in fr[a - 2:a + 3] + fr[on[-1]['f'] - 1:on[-1]['f'] + 3]: print(x['f'], x['gm'], x['n'], x['sites'][:6], '...', x['sites'][-2:])
