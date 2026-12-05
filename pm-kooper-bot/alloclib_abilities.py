"""alloclib partner abilities (C-down): captured per-partner templates, replayed on the engine.

The field abilities move Mario as well as the partner (Parakarry carries him, Lakilester / Bow / Watt change his
state, Kooper's shell and Bombette's blast spawn effects and scripts), which is not modelled step by step.  Instead,
the general-heap requests from the C-down press to the end of a reference capture (kmr_03, one per partner, fixed
action script: C-down, A x3, C-down) are stored as a template:
  - non-effect requests (Evt mallocs 0x168, ability buffers such as Kooper's/Bombette's 0xF4) with their relative
    steps; frees refer to template mallocs, or to the partner's follow script Evt that was alive at the press
    ('PEVT': the start state's Evt whose ptrNextLine lies in the partner overlay 0x802B0000-0x802D0000, read from
    the state info), so the template carries over to other rooms and heap layouts;
  - effect spawns (effect id, data size, measured lifetime in steps), replayed through alloclib_engine so graphics
    sharing with other live effects is exact; the room's ambient effects are excluded (the World adds them).
While a template runs, the World's Mario and partner models are switched off (the template holds their effects).
Goombario's Tattle opens a message box that freezes scripts/entities (not effects); how many A presses close it
depends on the room's tattle text (kmr_03: still open after 3 presses; kmr_04: closes on the 3rd), which is not
modelled: the template records the kmr_03 behaviour (freeze from the box opening to the end).
All template items of a step are applied in capture order in the 'player' phase (the partner's code runs there).
Validated across rooms (templates from kmr_03, applied to kmr_04 / mac_02 captures of the same action script).

build: alloclib_abilities.py build CAPTURE.json...   -> data/alloclib/abilities.json"""
import json, os, sys
from heapsim import MALLOC, FREE
import alloclib_verify_fx as VF

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data', 'alloclib', 'abilities.json')
ROOMS = os.path.join(HERE, 'data', 'alloclib', 'rooms')
FXC = {0x8005A320, 0x80059FC8, 0x8005A164, 0x8005A16C, 0x80059B64}
C_DOWN = 0x400


def state_info(cap):
    st = cap['start']
    if 'evts' in st: return st
    p = os.path.join(ROOMS, os.path.basename(cap['scenario']['state']).rsplit('.', 1)[0] + '.info.json')
    return json.load(open(p)) if os.path.exists(p) else st


def partner_evt(info):
    for a, w in info.get('evts', []):
        if 0x802B0000 <= w[2] < 0x802D0000: return a
    return None


def extract(cap, ambient_ids=(34,)):
    """template items in capture order: [rel, 'm', size, key] / [rel, 'f', key | 'PEVT'] / [rel, 'fa', addr] /
    [rel, 'fx', effect id, data size, lifetime]"""
    press = next(i for i, x in enumerate(cap['inputs']) if x[0] & C_DOWN)
    n = len(cap['inputs'])
    info = state_info(cap)
    pevt = partner_evt(info)
    crl = iter(VF.creations(cap))          # one record per load_effect event, in event order
    pending = None
    items, keys, nk = [], {}, 0
    for e in cap['events']:
        if e['pc'] == VF.LOAD_EFFECT:
            pending = next(crl); continue
        if e['step'] < press or e['pc'] not in (MALLOC, FREE) or e.get('heap') == 'other': continue
        c = e.get('caller', 0)
        r = e['step'] - press
        if e['pc'] == MALLOC and c == 0x80059FC8 and pending is not None:
            x, pending = pending, None
            if x['id'] not in ambient_ids:
                items.append([r, 'fx', x['id'], x.get('data'), (x['removed'] - x['step']) if 'removed' in x else None])
            continue
        if c in FXC or c >= 0xE0000000: continue
        if e['pc'] == MALLOC:
            keys[e.get('ret')] = nk; items.append([r, 'm', e['a1'], nk]); nk += 1
        else:
            a = e['a1']
            if a in keys: items.append([r, 'f', keys.pop(a)])
            elif a == pevt: items.append([r, 'f', 'PEVT'])
            else: items.append([r, 'fa', a])
    t = {'partner': info.get('partner'), 'press': press, 'len': n - press, 'items': items,
         'source': os.path.basename(cap['scenario']['state']), 'actions': cap['scenario']['actions']}
    if info.get('partner') == 1:
        first_msg = next((o[0] for o in items if o[1] == 'm' and o[2] == 0x400), None)
        if first_msg is not None: t['freeze_from'] = first_msg
    return t


def load():
    try: return json.load(open(DATA))
    except (OSError, ValueError): return {}


def apply(W, s, n_total):
    """schedule the template of the start state's partner at press step s; returns False if there is none"""
    T = load().get(str(W.start.get('partner')))
    if not T: return False
    info = W.start if 'evts' in W.start else W.info
    pevt = partner_evt(info or {})
    E = W.E
    live = {}
    end = min(n_total, s + T['len'])
    def op(o):
        if o[1] == 'm': live[o[3]] = E.malloc(o[2], 'ability')
        elif o[1] == 'f':
            if o[2] == 'PEVT':
                if pevt: E.free(pevt, 'partner_evt')
                else: W.systems.warn.append('ability: partner Evt unknown')
            else: E.free(live.pop(o[2]), 'ability')
        elif o[1] == 'fa': E.free(o[2], 'ability_pre')
        else:
            E.spawn(o[2], None, (o[4] + 1) if o[4] is not None else None, tag='ability_fx',
                    data_size=o[3] if o[3] is not None else 0)
    per = {}
    for o in T['items']:
        if s + o[0] < end: per.setdefault(s + o[0], []).append(o)
    for st, lst in per.items():
        W.at(st, 'player', lambda lst=lst: [op(o) for o in lst])
    for k in range(s, end): W.partner_off.add(k); W.mario_off.add(k)
    if 'freeze_from' in T:
        a = s + T['freeze_from']
        W.systems.windows += [(a, end, 'scripts')]
    if s + T['len'] < n_total: W.systems.warn.append('ability template shorter than the scenario: models resume stale')
    return True


if __name__ == '__main__':
    if sys.argv[1] == 'build':
        out = load()
        for f in sys.argv[2:]:
            t = extract(json.load(open(f)))
            out[str(t['partner'])] = t
            print(f, 'partner', t['partner'], 'items', len(t['items']), t.get('freeze_from'))
        json.dump(out, open(DATA, 'w'), indent=1)
