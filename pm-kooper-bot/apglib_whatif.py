"""What-if on a real capture: insert one extra effect (default a landing dust: instance + 0xCC data, freed 14 steps
later) at every step s before the jump, replay with identity tracking (later frees follow their allocation), model
the jump at J and report which s would put a 3-part instance at menu+0x100 (id 3).  This is the "one landing
away" test: a run that is one landing away tells where and when a landing (Mario's or Goompa's) is needed.
usage: apglib_whatif.py CAPTURE.json J [INIT.json] [DSZ]
  CAPTURE.json: {'start_nodes', 'events'} (apglib_replay.py / apglib_search.py SAVECAP output); J = first A step"""
import json, sys
from apglib_model import Replayer, predict_from, describe, is_bombette, LIFE, FX_CALLER
from heapsim import MALLOC, FREE, HEAD_GENERAL

def with_extra(events, s, dsz, k=0):
    fake_i, fake_d = 0xF0000000 + 2 * k, 0xF0000001 + 2 * k
    ins = [{'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': 0x14, 'caller': FX_CALLER, 'step': s, 'sim_ret': fake_i, 'synthetic': True},
           {'pc': MALLOC, 'a0': HEAD_GENERAL, 'a1': dsz, 'caller': 0xE0000000, 'step': s, 'sim_ret': fake_d, 'synthetic': True}]
    fr = [{'pc': FREE, 'a0': HEAD_GENERAL, 'a1': fake_d, 'caller': 0x8005A164, 'step': s + LIFE.get(dsz, 14), 'synthetic': True},
          {'pc': FREE, 'a0': HEAD_GENERAL, 'a1': fake_i, 'caller': 0x8005A16C, 'step': s + LIFE.get(dsz, 14), 'synthetic': True}]
    out = []
    evs = [dict(e) for e in events if e['a0'] == HEAD_GENERAL]
    # creations go before the step's frees, expiries after the step's mallocs
    i_ins = next((i for i, e in enumerate(evs) if e['step'] >= s and not (e['step'] == s and e['pc'] == MALLOC)), len(evs))
    evs[i_ins:i_ins] = ins
    tf = s + LIFE.get(dsz, 14)
    i_fr = next((i for i, e in enumerate(evs) if e['step'] > tf), len(evs))
    evs[i_fr:i_fr] = fr
    return evs

if __name__ == '__main__':
    d = json.load(open(sys.argv[1])); J = int(sys.argv[2])
    init = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and sys.argv[3] != '-' else None
    dsz = int(sys.argv[4], 0) if len(sys.argv) > 4 else 0xCC
    nodes = {int(k, 16): v for k, v in d['start_nodes'].items()}
    sp = (init or {}).get('sparkle')
    base = predict_from(Replayer(nodes, d['events'], init).advance(J).snapshot(), J, J, sparkle_phase=sp)
    print('as captured:', describe(base))
    for s in range(0, J):
        evs = with_extra(d['events'], s, dsz)
        r = predict_from(Replayer(nodes, evs, init).advance(J).snapshot(), J, J, sparkle_phase=sp)
        flag = 'BOMBETTE' if is_bombette(r) else ''
        if flag or r['menu'] != base['menu'] or r.get('fx3_offs'):
            print('extra %x at step %3d -> %s fx3_offs %s %s' % (dsz, s, describe(r), [hex(o) for o in r.get('fx3_offs', [])], flag))
    snap = Replayer(nodes, d['events'], init).advance(J)
    for s in range(J, J + 92):            # after the jump: only Goompa could land then (modelled extra effect)
        r = predict_from(snap.snapshot(), J, J, sparkle_phase=sp, extra=[(s, 'fx', dsz)])
        flag = 'BOMBETTE' if is_bombette(r) else ''
        if flag or r['menu'] != base['menu'] or r.get('fx3_offs'):
            print('extra %x at step %3d (after J) -> %s fx3_offs %s %s' % (dsz, s, describe(r), [hex(o) for o in r.get('fx3_offs', [])], flag))
