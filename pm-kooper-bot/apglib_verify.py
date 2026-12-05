"""Verify a candidate in the emulator, inputs only: replay the recorded raw inputs from BASE (they end with Mario
back under the block), stand still W steps, jump, read the menu, then (SELECT=1) press down, A and A through the
prompts and report curPartner.  Also prints the model's prediction from the same capture.
usage: apglib_verify.py BASE.st CANDIDATES.jsonl LINE_NO [W]   (a line from apglib_search.py output with 'inputs')
   or: apglib_verify.py BASE.st --seq 'JSON action list' W     (apglib_plan.py candidate: run the actions + goto)"""
import json, os, sys
from apglib import *
from apglib import _goto
from apglib_model import prepare, predict_from, describe, is_bombette
INIT = json.load(open(os.environ.get('INIT', '/home/user/papermarioglitches/pm-kooper-bot/data/omo11/apglib_ub_info.json')))
base = sys.argv[1]
R = Rec(); R.load(base)
if sys.argv[2] == '--seq':
    seq, W = json.loads(sys.argv[3]), int(sys.argv[4])
    for a in seq: do(R, tuple(a))
    _goto(R, TX, TZ, maxf=150, tol=1.5)
else:
    rec = [json.loads(l) for l in open(sys.argv[2])][int(sys.argv[3])]
    seq = rec.get('seq'); W = int(sys.argv[4]) if len(sys.argv) > 4 else rec['hits'][0]
    for s in rec['inputs']: R.step(*s)
T = R.nstep
print('seq', seq, 'T', T, 'W', W, 'at', R.player(), flush=True)
for i in range(W): R.step()
r = predict_from(prepare(R.start_nodes.n, R.events, T + W, INIT), T + W, T + W, sparkle_phase=INIT['sparkle'])
print('model:', describe(r), 'BOMBETTE' if is_bombette(r) else '', flush=True)
for i in range(6): R.step(A, 0, 0, 2)
import threading
box = {}
def wait_menu():
    for f in range(400):
        p = popup(R.e)
        if p: box['p'] = p; return
        R.step(A if f % 8 == 0 else 0, 0, 0, 2)
th = threading.Thread(target=wait_menu, daemon=True); th.start(); th.join(60)
if th.is_alive():
    print('GAME FROZE while the menu opened (junk icon pointer?)', flush=True); os._exit(3)
p = box.get('p')
e = R.e
if not p: print('no menu'); sys.exit(1)
print('REAL menu %08X id %d en %08X icon0 %08X desc0 %08X  inst@+100 %s' % (p, e.u32(p + 0x108), e.u32(p + 0x18C), e.u32(p),
      e.u32(p + 0x294), [hex(e.u32(p + 0x100 + 4 * i)) for i in range(3)]), flush=True)
if os.environ.get('SELECT') == '1':
    p0 = e.s8(PLAYER_DATA + 0x12)
    for i in range(40): R.step()
    print('menu displayed OK', flush=True)
    for i in range(2): e.step(0, 0, -80, 1)
    for i in range(10): R.step()
    print('down OK', flush=True)
    for i in range(2): e.step(A, 0, 0, 1)
    for f in range(400):
        if e.s8(PLAYER_DATA + 0x12) != p0: break
        R.step(A if (f > 20 and f % 30 == 0) else 0, 0, 0, 2)
    for i in range(30): R.step()
    print('curPartner', p0, '->', e.s8(PLAYER_DATA + 0x12), flush=True)
