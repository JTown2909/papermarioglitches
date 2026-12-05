"""alloclib ambient spawners: effects a room spawns on its own timers (entity sparkles, map scripts), independent
of the player.  Calibrated once per START STATE from an idle capture of it (no player input; this is a property of
the start state, like its heap, and is the same for every scenario from that state):
    alloclib_ambient.py CALIB_CAPTURE.json      -> data/alloclib/rooms/<state basename>.ambient.json
Each spawner: effect, first spawn step, period, part count, data size, updates until removal, phase ('scripts' for
spawns from the map overlay 0x8024xxxx-0x8027xxxx, else 'entities': entity/item code runs after update_effects).
Non-effect periodic heap calls found in the capture are listed under 'other' (not replayed)."""
import json, os, sys
from heapsim import MALLOC, FREE
import alloclib_effects as AE

HERE = os.path.dirname(os.path.abspath(__file__))
ROOMS = os.path.join(HERE, 'data', 'alloclib', 'rooms')


def fx_creations(cap):
    """[(step, k, fx id, shim ra, data size, inst addr, removal step)]"""
    ev = cap['events']
    out = []
    live = {}
    for i, e in enumerate(ev):
        if 'fx' in e:
            rec = {'step': e['step'], 'fx': e['fx'], 'ra': e['ra']}
            for j in range(i + 1, min(i + 8, len(ev))):
                f = ev[j]
                if f['pc'] == MALLOC and f['a1'] == 0x14 and f.get('caller') == 0x80059FC8:
                    rec['inst'] = f.get('ret')
                    for j2 in range(j + 1, min(j + 4, len(ev))):
                        if ev[j2]['pc'] == MALLOC:
                            rec['data'] = ev[j2]['a1']; break
                    break
            out.append(rec)
            if rec.get('inst'): live[rec['inst']] = rec
        elif e['pc'] == FREE and e.get('caller') == 0x8005A16C and e['a1'] in live:
            live.pop(e['a1'])['removed'] = e['step']
    return out


def calibrate(cap):
    cr = fx_creations(cap)
    groups = {}
    for r in cr: groups.setdefault((r['fx'], r['ra'], r.get('data')), []).append(r)
    sp = []
    for (fx, ra, data), rs in groups.items():
        steps = [r['step'] for r in rs]
        if len(steps) < 2: continue
        d = [b - a for a, b in zip(steps, steps[1:])]
        if len(set(d)) != 1: continue
        e = AE.load()[fx]
        phase = 'scripts' if 0x80240000 <= ra < 0x80280000 else 'entities'
        lives = [r['removed'] - r['step'] for r in rs if 'removed' in r]
        upd = (lives[0] + 1 if phase == 'scripts' else lives[0]) if lives else None
        ss = AE.struct_size(fx)
        sp.append({'fx': e['name'], 'id': fx, 'ra': ra, 'first': steps[0], 'period': d[0], 'data': data,
                   'nparts': data // ss if ss and data else None, 'updates': upd, 'phase': phase, 'n_seen': len(steps)})
    return sp


if __name__ == '__main__':
    cap = json.load(open(sys.argv[1]))
    sp = calibrate(cap)
    base = os.path.basename(cap['scenario']['state']).rsplit('.', 1)[0]
    os.makedirs(ROOMS, exist_ok=True)
    out = os.path.join(ROOMS, base + '.ambient.json')
    json.dump({'state': cap['scenario']['state'], 'room': cap['start'].get('room'), 'spawners': sp,
               'calib_steps': len(cap['inputs'])}, open(out, 'w'), indent=1)
    print(out); print(json.dumps(sp, indent=1))
