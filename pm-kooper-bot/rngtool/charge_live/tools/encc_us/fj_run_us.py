"""US kzn_03 Spike Top fight, First Strike (hammer B / jump A), Fright Jar on Mario's first turn (port of the JP fj_run.py).
DIAGNOSTIC setup writes: Mario teleported to TP, invItems[0] = Fright Jar (0x98), optional gRandSeed (after SETTLE frames).
Approach NPC TGT, strike within HD; B held while a text box is up. Battle: first menu (bstate 13) + W0: stick up (Items),
+15 A, +40 A (the jar), on target select (bstate 17) wait DLY then A. Logs every frame (seed, advances, draw sites with
M64P_DBG=1, mode, battle state, enemies, first strike pos).
usage: [M64P_DBG=1] python3 fj_run_us.py STATE OUT.json TGT MODE TPX TPY TPZ [SEEDHEX] [HD] [DLY] [W0]"""
import sys, os, json, math
from us import *
CAM_YAW = 0x800B1D80 + 0x6C
def stick_world(e, wyaw, mag=80):
    a = math.radians(wyaw - e.f32(CAM_YAW)); return int(round(mag * math.sin(a))), int(round(mag * math.cos(a)))
def world_yaw_to(p, x, z): return math.degrees(math.atan2(x - p['x'], -(z - p['z']))) % 360
ST, OUT, TGT, MODE = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
TP = [float(v) for v in sys.argv[5:8]]
SD = int(sys.argv[8], 16) if len(sys.argv) > 8 and sys.argv[8] != '-' else None
HD = float(sys.argv[9]) if len(sys.argv) > 9 else 60
DLY = int(sys.argv[10]) if len(sys.argv) > 10 else 0
W0 = int(sys.argv[11]) if len(sys.argv) > 11 else 20
STOP = float(os.environ.get('STOP', '90'))
MAXK = int(os.environ.get('MAXK', '3000'))
f = FF('fj'); e = f.e; f.load(ST)
for i, v in enumerate(TP): e.w32(PLAYER + PS_POS + 4 * i, fl(v))
e.w16(PLAYER_DATA + 0x1B4, 0x98)
for i in range(int(os.environ.get('SETTLE', '20'))): e.step(0, 0, 0, 2)
if SD is not None: e.w32(SEED, SD); e.w32(SEED2, SD)
if os.environ.get('M64P_DBG') == '1': e.dbg_events()
ev = {}; hit = None; plan = {}
def nact(): return sum(1 for i in range(24) if e.u32(BSTATUS + 0xE0 + 4 * i))
k = 0
while k < MAXK:
    gm = e.s16(GAME_MODE); bs = bstate(e); b = x = y = 0
    if gm == GM_WORLD and hit is None:
        p = player(e); t = next((n for n in npcs(e) if n['id'] == TGT), None)
        if t is not None:
            d = math.hypot(t['x'] - p['x'], t['z'] - p['z'])
            if d < HD and k >= int(os.environ.get('MINK', '0')): b = (B if MODE == 'hammer' else A); hit = k; ev['hit'] = k
            elif d > STOP: x, y = stick_world(e, world_yaw_to(p, t['x'], t['z']))
    elif gm == GM_WORLD and MODE == 'jump' and k - hit < 12:
        p = player(e); t = next((n for n in npcs(e) if n['id'] == TGT), None)
        if t is not None: x, y = stick_world(e, world_yaw_to(p, t['x'], t['z']))
    if wsn(e) != 0: b |= B
    if 'menu' not in ev and gm != GM_WORLD and bs == 13:
        ev['menu'] = k; m = k + W0
        plan = {m: (0, 0, 70), m + 15: (A, 0, 0), m + 40: (A, 0, 0)}
    if 'menu' in ev and 'confirm' not in ev:
        if k in plan: b, x, y = plan[k]
        if bs == 17 and 's17' not in ev: ev['s17'] = k
        CA = int(os.environ.get('CONFIRM_AT', '-1'))
        if 's17' in ev and ((CA < 0 and k == ev['s17'] + DLY) or k == CA): b = A; ev['confirm'] = k
    r = f.step(b, x, y)
    r.update(ne=nact(), fst=e.s8(CUR_ENCOUNTER + 4), hitType=e.s8(CUR_ENCOUNTER + 5), fsp=e.s32(FS_POS), ess=e.s32(ENC_SUBSTATE))
    if 'confirm' in ev and 'after' not in ev and k > ev['confirm'] + 30 and bstate(e) in (13, 14): ev['after'] = k
    if 'after' in ev and k >= ev['after'] + 10: break
    if 'confirm' in ev and k > ev['confirm'] + 900: break
    if 'confirm' in ev and k > ev['confirm'] + 130 and e.s16(GAME_MODE) == GM_WORLD: ev['world'] = k; break
    if os.environ.get('STOP_S17') and 's17' in ev: break
    k += 1
json.dump(dict(state=ST, seed=SD, mode=MODE, tgt=TGT, tp=TP, ev=ev, rows=f.rows), open(OUT, 'w'))
print('enemies', f.rows[-1]['ne'], 'events', ev, 'fst', f.rows[-1]['fst'], 'hitType', f.rows[-1]['hitType'], 'end bs', bstate(e), 'gm', e.s16(GAME_MODE))
