"""v209: Goombario's Charge as a second seed read. Renders one Normal Boots turn: Mario's Super Charge (frame 0 = its confirm),
then Goombario's Charge (confirm on step G); logs per step the seed before it, gCameras[1] and the energy_in_out effects (part 0
position) for both charges, and keeps every screenshot (OUT/s%04d.png = after step i), for the camera table and the reader.
DIAGNOSTIC: gRandSeed written after the load (setup only).
Run from /tmp/claude-0/pm/bot1 with DISPLAY / M64P_GFX / M64P_DATA / PYTHONPATH=.:
  python3 gch_render.py STATE SEEDHEX OUT   (env PRE 40, K 90, GD 30, BOX -1)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from route import *
from fb14_e2e import Seg
from t6_render import cam, eio_scan, fl

st, seed, OUT = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]
env = lambda k, d: int(os.environ.get(k, d))
PRE, K, GD, BOX = env('PRE', 40), env('K', 90), env('GD', 30), env('BOX', -1)
r = Run('gch', log=False); r.load(st); r.seed(seed)                                   # DIAGNOSTIC (setup only)
X = OUT + '/x.st'; os.makedirs(OUT, exist_ok=True); r.e.save(X)
s = Seg(r, OUT); s.load(X)
rows = {}; known = []
def rec(i):
    global known
    e = r.e; fx = None
    if not known or i % 3 == 0: known = eio_scan(e)
    fx = ['%08x:%.2f,%.2f,%.2f' % (a, fl(e, a + 4), fl(e, a + 8), fl(e, a + 12)) for a in known if e.s32(a) == 6]
    rows[i] = dict(cam=cam(e), fx=fx, seed='%08x' % e.u32(SEED))
def st_(b=0, y=0):
    s.step(b, y); rec(s.n - 1)
s.idle(PRE)
s.seq(r.moves(env('WHEEL', -2)) + [(A, 0, 20)] + r.moves(2) + [(A, 0, 15)]); M = s.n; st_(A)
while bstate(r.e) != 14 and s.n - M < 600: st_(A if s.n - M == K else 0)
s.idle(10)
s.seq([(A, 0, 25), (0, DOWN, 25), (0, DOWN, 25), (A, 0, 10)])
for i in range(60):
    if bstate(r.e) == 17: break
    s.step(0)
s.idle(GD); G = s.n; st_(A)
for i in range(1, 200):
    st_(A if BOX >= 0 and i == BOX else 0)
# Mario / Goombario actor positions (actor + 0x144 pos? logged raw for reference)
pa, ma = r.e.u32(BSTATUS + 0xDC), r.e.u32(BSTATUS + 0xD8)
json.dump(dict(seed='%08x' % seed, M=M, G=G, n=s.n, s0=['%08x' % x for x in s.s0], bs=s.bs, rows=rows), open(OUT + '/log.json', 'w'))
print(json.dumps(dict(M=M, G=G, n=s.n, fxM=rows.get(M + 13, {}).get('fx'), fxG=rows.get(G + 14, {}).get('fx'))))
