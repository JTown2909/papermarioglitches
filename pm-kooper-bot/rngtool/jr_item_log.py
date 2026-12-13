"""Jr. Troopa partnerless: Mario's healing item as his turn's action (then Bombette's Do Nothing, Jr. Troopa's turn), every rand_int per frame.
SETUP-ONLY RAM writes right after the state load (documented): gRandSeed (both copies) = SEED; Mario's HP / FP; invItems[0] = ITEM.
v288 (charge_live/README.md v288; pmrng_core.js TURNS.item_*). usage (cwd = the emulator bot folder, M64P_DBG=1): python3 item_log.py STATE SEEDHEX ITEMHEX HP FP DELAY OUT.json"""
import sys, os, json
sys.path.insert(0, '/tmp/claude-0/pm/bot1')
from emu import *
from pm import *
from btl import *
from rngsim import SEED, SEED2, RAND_INT
st, seed, item, hp, fp, dly, OUT = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), sys.argv[7]

e = Emu('pm-jp.z64', '/dev/shm/pmbot/il%d' % os.getpid())
e.load(st); e.step(0, 0, 0, 2)
e.w32(SEED, seed); e.w32(SEED2, seed)                      # SETUP: chosen seed
e.w8(PLAYER_DATA + 2, hp); e.w8(PLAYER_DATA + 5, fp)        # SETUP: HP / FP
if os.environ.get("MAXFP"): e.w8(PLAYER_DATA + 6, int(os.environ["MAXFP"]))   # SETUP (ID check only): max FP
e.w16(PLAYER_DATA + 0x1B4, item)                           # SETUP: the item in slot 0
e.bp_add(RAND_INT); e.dbg_log(1); e.dbg_events()
log = []; ev = []
def step(b=0, x=0, y=0):
    s0 = e.u32(SEED); e.step(b, x, y, 2); calls = []
    for v in e.dbg_events():
        mx = v['a0'] if v['a0'] < 0x80000000 else v['a0'] - (1 << 32)
        if v['ra'] == 0x800269AC: continue
        calls.append(['%08x' % v['ra'], mx])
    log.append({'s0': '%08x' % s0, 'c': calls, 'bs': bstate(e), 'hp': e.s8(PLAYER_DATA + 2), 'fp': e.s8(PLAYER_DATA + 5)})
def w(n, b=0, x=0, y=0):
    for i in range(n): step(b if i == 0 else 0, x if i == 0 else 0, y if i == 0 else 0)
def until(states, cap=4000):
    for f in range(cap):
        if bstate(e) in states: return f
        step()
    raise RuntimeError('state %d' % bstate(e))
def mark(name, **kw): d = dict(f=len(log), name=name); d.update(kw); ev.append(d)
out = dict(seed='%08x' % seed, item='%x' % item, hp0=hp, fp0=fp)
try:
    until([13]); w(20); w(15, 0, 0, 70); w(25, A); w(25, A); until([17], cap=60); w(dly)
    mark('item'); step(A)
    for f in range(1200):                     # to Bombette's menu (not 13 for a while, then 13 again)
        step()
        if f > 20 and bstate(e) == 14: break
    mark('pmenu', hp=e.s8(PLAYER_DATA + 2), fp=e.s8(PLAYER_DATA + 5))
    w(10); w(15, 0, 0, 70); w(25, A); w(12, 0, 0, -70); w(dly); mark('nothing'); step(A)
    for f in range(3000):
        step()
        if bstate(e) == 13 or e.s8(PLAYER_DATA + 2) <= 0: break
    mark('end', hp=e.s8(PLAYER_DATA + 2), fp=e.s8(PLAYER_DATA + 5))
except Exception as ex: out['error'] = str(ex)
out.update(ev=ev, log=log)
json.dump(out, open(OUT, 'w'))
print('%08x %x hp%d fp%d: %d frames err %s %s' % (seed, item, hp, fp, len(log), out.get('error'), [(x['name'], x['f'], x.get('hp'), x.get('fp')) for x in ev]), flush=True)
