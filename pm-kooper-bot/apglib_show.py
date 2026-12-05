"""Print a capture's general-heap events (skipping the balanced per-frame 0x400 malloc/free pairs) with simulated
addresses and effect tags.  usage: apglib_show.py CAPTURE.json [STEP_OFFSET]"""
import json, sys
from heapsim import Heap, apply_event, MALLOC, FREE, MALLOC_TAIL, REALLOC, HEAD_GENERAL
FX = {0x78: 1, 0xCC: 3, 0xDC: 5, 0x38: 1, 0x16C: 6}
def rows(path, off=0):
    d = json.load(open(path))
    h = Heap({int(k, 16): v for k, v in d['start_nodes'].items()}, HEAD_GENERAL, 0)
    ev = [e for e in d['events'] if e['a0'] == HEAD_GENERAL]
    live = {}; out = []
    for i, e in enumerate(ev):
        r = apply_event(h, e)
        if e['pc'] == MALLOC and e['a1'] == 0x400: live[r] = 1; continue
        if e['pc'] == FREE and e['a1'] in live: del live[e['a1']]; continue
        k = {MALLOC: 'M', FREE: 'F', MALLOC_TAIL: 'T', REALLOC: 'R'}[e['pc']]
        tag = ''
        if k == 'M' and e['a1'] == 0x14:
            nx = next((x for x in ev[i + 1:i + 4] if x['pc'] == MALLOC and x['a1'] != 0x400), None)
            if nx: tag = 'fx%s' % FX.get(nx['a1'], '?%x' % nx['a1'])
        out.append((e['step'] - off, e.get('frame', -1), k, e['a1'], r, e['caller'], tag))
    return out, d.get('result')
if __name__ == '__main__':
    rs, res = rows(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 0)
    for s, f, k, a, r, c, t in rs:
        print('%4d %5d %s %8x %8s %8x %s' % (s, f, k, a, ('%x' % r) if r else '', c, t))
    print('result', res)
