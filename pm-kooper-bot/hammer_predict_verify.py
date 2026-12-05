"""Emulator checks for hammer_predict.py (fast core, inputs only after the start state).
usage:
  hammer_predict_verify.py fill STATE PATTERN MAXHITS OUTDIR [SAVE_AT=60,80,...]
        hammer with PATTERN (hits | pause | mash, same timing as hammer_predict_capture.py) until the game stops
        polling input; logs general-heap used/free/largest per hit to OUTDIR/rows.json; saves OUTDIR/hitNNN.st
  hammer_predict_verify.py action STATE ACTION OUT.json
        from STATE do ACTION and report whether the game keeps running:
        pause   = Start, 40 steps, Start, 120 steps (does the field come back?)
        tattle  = C-down (Goombario tattle opens a text box), then A presses to close it
        items   = C-right (partner popup menu; the item menu needs items in the bag), 30 steps, B to close
        hammer  = one more hit (B 2 steps, 28 idle)
        room    = walk to the kmr_03 exit used by hammer_predict_mkstate.py (screen-left) and check the map loads
  env GAP, PD, PP, GAP2 as in the capture script."""
import json, os, sys
from emu import *
from pm import *
from heapsim import Heap

GAP = int(os.environ.get('GAP', '28'))
PD, PP, GAP2 = int(os.environ.get('PD', '10')), int(os.environ.get('PP', '30')), int(os.environ.get('GAP2', '40'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/hpred/v%d' % os.getpid())


def heapinfo():
    h = Heap.from_emu(e)
    w = list(h.walk())
    fr = [ln for a, nxt, ln, al, mid in w if not al]
    return {'used': sum(ln + 0x10 for a, nxt, ln, al, mid in w if al), 'free': sum(fr),
            'largest_free': max(fr, default=0), 'nodes': len(w)}


import threading, time
LAST = [time.time()]
CTX = {'hit': 0, 'out': None}
def watchdog():
    # a halted game never polls input again and h_step() then never returns: report from RAM and exit
    while True:
        time.sleep(2)
        if time.time() - LAST[0] > float(os.environ.get('HALT_SECS', '25')):
            r = {'halt': True, 'hit': CTX['hit'], 'seconds_without_a_step': round(time.time() - LAST[0]), **status()}
            print('HALT', json.dumps(r), flush=True)
            if CTX['out']:
                with open(CTX['out'], 'a') as f: f.write(json.dumps(r) + '\n')
            os._exit(0)
threading.Thread(target=watchdog, daemon=True).start()


def steps(b, n):
    """step n times; returns False if the game stopped polling input (halt) or the core stopped"""
    for i in range(n):
        LAST[0] = time.time()
        p0 = e.polls
        try:
            e.step(b, 0, 0, 2)
        except RuntimeError:
            return False
        if e.polls == p0:
            # one step without a poll can happen during loads; require 30 more steps of silence
            for j in range(30):
                try: e.step(b, 0, 0, 2)
                except RuntimeError: return False
                if e.polls != p0: break
            else:
                return False
    return True


def status():
    p = player(e)
    return {'mode': e.s16(GAME_MODE), 'where': where(e), 'x': round(p['x'], 1), 'z': round(p['z'], 1),
            'action': p['action'], 'frame': e.frame, **heapinfo()}


mode = sys.argv[1]
if mode == 'fill':
    st, pat, MAXH, od = sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
    save_at = {int(x) for x in (sys.argv[6].split(',') if len(sys.argv) > 6 else [])}
    os.makedirs(od, exist_ok=True)
    e.load(st); e.step(0, 0, 0, 2)
    for i in range(10): e.step(0, 0, 0, 2)
    rows = []
    CTX['out'] = os.path.join(od, 'rows.jsonl')
    for k in range(1, MAXH + 1):
        CTX['hit'] = k
        if pat == 'hits': ok = steps(B, 2) and steps(0, GAP)
        elif pat == 'mash': ok = steps(B, 1) and steps(0, 1)
        else: ok = steps(B, 2) and steps(0, PD) and steps(START, 1) and steps(0, PP) and steps(START, 1) and steps(0, GAP2)
        r = dict(hit=k, ok=ok, **status())
        rows.append(r)
        with open(CTX['out'], 'a') as f: f.write(json.dumps(r) + '\n')
        if k % 10 == 0 or not ok or r['largest_free'] < 0x6000: print(r, flush=True)
        if not ok:
            print('HALT during hit', k, flush=True); break
        if k in save_at:
            e.save(os.path.join(od, 'hit%03d.st' % k)); e.step(0, 0, 0, 1)
    json.dump(rows, open(os.path.join(od, 'rows.json'), 'w'))
elif mode == 'action':
    st, act, out = sys.argv[2], sys.argv[3], sys.argv[4]
    e.load(st); e.step(0, 0, 0, 2)
    CTX['out'] = out + 'l'
    before = status()
    log = []
    if act == 'pause':
        ok = steps(START, 1) and steps(0, 40)
        log.append(('paused', status()))
        ok = ok and steps(START, 1) and steps(0, 120)
    elif act == 'tattle':
        ok = steps(D_CBUTTON, 1) and steps(0, 60)
        log.append(('after C-down', status()))
        for i in range(8):
            ok = ok and steps(A, 1) and steps(0, 20)
        ok = ok and steps(0, 60)
    elif act == 'items':
        ok = steps(R_CBUTTON, 1) and steps(0, 30)
        log.append(('menu open', status()))
        ok = ok and steps(B, 1) and steps(0, 60)
    elif act == 'hammer':
        ok = steps(B, 2) and steps(0, GAP)
    elif act == 'room':
        from nav import go_to
        ok = True
        try:
            for wx, wz in ((120, 80), (0, 80), (-300, 340)): go_to(e, wx, wz, maxf=300, tol=8)
            for i in range(300):
                e.step(0, *__import__('nav').stick_world(e, 270), 2)
                if where(e) != before['where']: break
        except RuntimeError:
            ok = False
        log.append(('after walking', status()))
        ok = ok and steps(0, 150)
    after = status()
    res = {'state': st, 'action': act, 'game_still_running': ok, 'before': before, 'during': log, 'after': after}
    print(json.dumps(res), flush=True)
    json.dump(res, open(out, 'w'))
