"""Capture the exact general-heap call log while hammering an unbreakable block (debugger core, breakpoints on the
four allocator entry points), with the hammer pattern given, and check heapsim against the live heap after every hit.
The log is the input of hammer_predict.py (per-hit event templates) and its ground truth.
usage: hammer_predict_capture.py STATE PATTERN NHITS OUT.json
  PATTERN: hits  = B for 2 steps, then GAP idle steps (env GAP, default 28)
           mash  = B for 1 step, 1 idle step, repeated (env GAP ignored; one "hit" = one press)
           pause = B 2 steps, PD idle steps, Start, PP steps paused, Start, then idle to GAP2 (env PD=10 PP=30 GAP2=40)
  env STOP_ON_STALL=1: stop when the game stops polling input (halt)"""
import json, os, sys
os.environ['M64P_DBG'] = '1'
from emu import *
from pm import *
from heapsim import Heap, apply_event, MALLOC, MALLOC_TAIL, FREE, REALLOC, HEAD_GENERAL

st, pat, N, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
GAP = int(os.environ.get('GAP', '28'))
PD, PP, GAP2 = int(os.environ.get('PD', '10')), int(os.environ.get('PP', '30')), int(os.environ.get('GAP2', '40'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/hpred/cap%d' % os.getpid())
e.load(st); e.step(0, 0, 0, 2)
for i in range(10): e.step(0, 0, 0, 2)
for a in (MALLOC, MALLOC_TAIL, FREE, REALLOC): e.bp_add(a)
sim = Heap.from_emu(e)
start_nodes = {hex(k): v for k, v in sim.n.items()}
start_next_id = sim.next_id
e.dbg_log(1)
log, rows, mism = [], [], 0
frames = []                  # frames[step] = game frame counter before that step
step_no = 0

def stats(h):
    w = list(h.walk())
    used = sum(ln + 0x10 for a, nxt, ln, al, mid in w if al)
    fr = [ln for a, nxt, ln, al, mid in w if not al]
    return used, sum(fr), max(fr, default=0), len(w)

def st_(b, n_steps, hit, tag):
    global step_no
    for i in range(n_steps):
        LAST[0] = time.time()
        frames.append(e.frame)
        p0 = e.polls
        try:
            e.step(b, 0, 0, 2)
        except RuntimeError:
            return False
        for ev in e.dbg_events():
            if ev['a0'] != HEAD_GENERAL: continue
            ev['step'] = step_no; ev['hit'] = hit; ev['tag'] = tag
            r = apply_event(sim, ev)
            if r is not None: ev['ret'] = r
            elif ev['pc'] in (MALLOC, MALLOC_TAIL, REALLOC): ev['ret'] = 0
            log.append(ev)
        step_no += 1
        if os.environ.get('STOP_ON_STALL') and e.polls == p0:
            return False
    return True

import threading, time
LAST = [time.time()]
CUR = {'hit': 0}
def finish(reason):
    fails = [ev for ev in log if ev.get('ret') == 0]
    for ev in fails[:10]:
        print('NULL malloc size', hex(ev['a1']), 'caller', hex(ev['caller']), 'ra', hex(ev['ra']),
              'hit', ev['hit'], 'step', ev['step'], 'frame', ev['frame'], flush=True)
    json.dump({'state': st, 'pattern': pat, 'gap': GAP, 'pd': PD, 'pp': PP, 'gap2': GAP2, 'start_nodes': start_nodes,
               'start_next_id': start_next_id, 'events': log, 'rows': rows, 'mismatch_hits': mism, 'end': reason,
               'frames': frames},
              open(out, 'w'))
    print('events', len(log), 'mismatch hits', mism, 'end:', reason, flush=True)
def watchdog():
    # a halted game never polls input again, so h_step() never returns: collect the last events from here
    while True:
        time.sleep(2)
        if time.time() - LAST[0] > 25:
            for ev in e.dbg_events():
                if ev['a0'] != HEAD_GENERAL: continue
                ev['step'] = step_no; ev['hit'] = CUR['hit']; ev['tag'] = 'halt'
                r = apply_event(sim, ev)
                if r is not None: ev['ret'] = r
                elif ev['pc'] in (MALLOC, MALLOC_TAIL, REALLOC): ev['ret'] = 0
                log.append(ev)
            finish('halt during hit %d (no step for 25 s)' % CUR['hit'])
            os._exit(0)
threading.Thread(target=watchdog, daemon=True).start()
ok = True
for k in range(1, N + 1):
    CUR['hit'] = k
    p0 = e.polls
    if pat == 'hits':
        ok = st_(B, 2, k, 'press') and st_(0, GAP, k, 'idle')
    elif pat == 'mash':
        ok = st_(B, 1, k, 'press') and st_(0, 1, k, 'idle')
    elif pat == 'pause':
        ok = (st_(B, 2, k, 'press') and st_(0, PD, k, 'idle') and st_(START, 1, k, 'pause_open')
              and st_(0, PP, k, 'paused') and st_(START, 1, k, 'pause_close') and st_(0, GAP2, k, 'idle'))
    live = Heap.from_emu(e)
    d = sim.diff(live)
    if d:
        mism += 1
        if mism <= 3: print('MISMATCH after hit', k, d[:4], flush=True)
        sim = live
    u, f, big, nn = stats(live)
    rows.append({'hit': k, 'used': u, 'free': f, 'largest_free': big, 'nodes': nn, 'mode': e.s16(GAME_MODE),
                 'polls': e.polls - p0, 'step': step_no})
    if k % 10 == 0 or k <= 3 or big < 0x5000: print(rows[-1], flush=True)
    if not ok or rows[-1]['polls'] == 0:
        print('stopped at hit', k, flush=True); break
finish('done')
