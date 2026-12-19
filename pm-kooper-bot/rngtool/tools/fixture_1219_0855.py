#!/usr/bin/env python3
"""v322: fixtures/console_1219_0855_fb.json.gz from log e1253440 (ChargeTime v320, console 12-19 08:55, Any% (No ACE) Ultra Boots) and its clip
(2026-12-19 08-42-18.mkv, read by eye and with the input display's A: video = log - 1.39 s).
Keeps Final Bowser (phase 1's bounce, phase 2 T1-T7): the events the test checks (large fields dropped), each Charge capture's lock seed
and wall time, and the clip's readings (the A presses' onsets, Bowser's attacks).
usage: python3 -I fixture_1219_0855.py LOG.json OUT.json.gz"""
import gzip, json, sys

log, out = sys.argv[1:3]
L = json.load(open(log))
EV = {'chargeTrigger', 'step', 'fb14Lock', 'fb14Check', 'fb14Plan', 'fb14Confirm', 'pressShow', 'fb14Evidence', 'fb14CarryFreshHeld', 'fb14Hit',
      'fb14Relock', 'fb14NoEdge', 'fb14Attack', 'fb14Missed', 'fb14Input', 'fb14ChgCands', 'fb14Held', 'fb14CarryWeak', 'fb14Placement', 'fbHistAdd',
      'fbStreamNote', 'fb2Lock', 'fb2PlanP', 'fb2DnHoldLast', 'fb2Confirm', 'fb2Dodged', 'fb2T6Attack', 'fb2T7Resampled', 'fb2T7Working',
      'fb2NoEdge', 'fb2T7LaterPick', 'fb2T7Horizon', 'fb2T7Unsure', 'fb2PlanT7', 'planKeptBolt', 'boltRead', 'press', 'longTask', 'beepsCancelled',
      'fbP1Read', 'fbP1Plan', 'fbP1Press', 'fbP1PreUse', 'fb2WaitShown', 'fb14T5Done', 'fb2ReadShifts', 'fb2P', 'calRecord', 'fbsShares'}
DROP = {'ids', 'q', 'rm', 'rr', 'gaps', 'cost', 'sample', 'taps', 'vis', 'top', 'lat'}
ev, seen = [], {}
for e in L['events']:
    if e['t'] < 960000 or e['ev'] not in EV: continue
    if e['ev'] in ('fb2T7LaterPick',):   # 47 of them: the first, every pick change and the last
        k = (e['to'],)
        if seen.get('lp') == k: continue
        seen['lp'] = k
    ev.append({k: v for k, v in e.items() if k not in DROP})
caps = [{'stepT': c['stepT'], 'prof': c['prof'], 'wall': c['wall'], 'seed': c['result'].get('seed'), 'step': c['step']} for c in L['chargeCaptures'] if c['prof'] in ('fbp1', 'fb1', 'fb2')]
video = {'_note': 'clip 2026-12-19 08-42-18.mkv (60 fps): video = log - 1.39 s (the A onsets against the planned press times of T1 / T4 / T6 / T7)',
         'aOn': {'T1skip': 658.633, 'T2': 672.433, 'T3': 703.233, 'T4': 719.567, 'T6': 752.933, 'T7': 787.9},
         'targetScreenT7': [761.0, 787.9],
         'attacks': {'T1': 'claw, missed (Cloud Nine)', 'T2': 'Body Slam, hit: guarded (Nice), 15, Mario 10 -> 0, the Life Shroom',
                     'T3': 'claw, missed', 'T6': 'Fire Breath, Close Call (Lucky)'}}
fx = {'_note': 'v322: log e1253440 (console 12-19 08:55, ChargeTime v320, Any% No ACE Ultra Boots) Final Bowser, built by tools/fixture_1219_0855.py',
      'page': L.get('page'), 'settings': L.get('settings'), 't0': L['events'][0]['t'], 'events': ev, 'captures': caps, 'video': video}
with gzip.open(out, 'wt') as f: json.dump(fx, f, separators=(',', ':'))
print(len(ev), 'events', len(caps), 'captures')
