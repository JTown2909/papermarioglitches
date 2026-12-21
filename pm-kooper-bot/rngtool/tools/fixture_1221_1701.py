#!/usr/bin/env python3
"""v339: fixtures/console_1221_1701_fb.json.gz from the runner's log 1cb58319 (ChargeTime v338, console 12-21 17:01, Any% (No ACE) Ultra Boots,
"good until final bowser completely failed") and its video (2026-12-21 16-49-11.mkv).
Keeps Final Bowser phase 2 T1-T4 (680-800 s): the events the replay and the checks read (shines, the bar's up stretches, the coin phase's
spin starts, the locks, plans, confirms, attacks, the state records of T1 / T2), T1's and T2's Charge captures whole (the replay reads them)
and T4's lock seed. The frameError's file path is cut to its file name (it held the runner's Windows user folder).
usage: python3 -I fixture_1221_1701.py LOG.json OUT.json.gz"""
import gzip, json, re, sys

log, out = sys.argv[1:3]
L = json.load(open(log))
EV = {'chargeTrigger', 'step', 'shine', 'barHide', 'coinPhaseDraws', 'coinPhaseLock', 'coinPhaseLost', 'fb14Lock', 'fb14Check', 'fb14ClockFix', 'fb14FreshOnFix',
      'fb14HitFresh', 'fb14Plan', 'fb14Replan', 'fb14Confirm', 'fb14Evidence', 'fb14NoEdge', 'fb14Relock', 'fb14Attack', 'fb14Missed', 'fb14Hit', 'fb14Input',
      'fb14Joint', 'fb14Placement', 'fb14CarryFreshIn', 'fb14PrepMiss', 'fb14LockPrep', 'fb14Held', 'fb14ChgCands', 'fb14CarryGone', 'fb14AllOut', 'fb14Jelly',
      'fb14BoxOn', 'fb14CloudNineByBar', 'fb14FreshPendEnd', 'longTask', 'frameError', 'fbsShares', 'fb14Dump', 'screenClosed', 'pressShow', 'chargeStream',
      'fb14FitsWidened', 'coinPhaseKeep', 'fb14Refine', 'fb14CoinWarn', 'fbStreamNote'}
DROP = {'gaps', 'cost', 'sample', 'taps', 'vis', 'top', 'lat', 'rm', 'rr'}
ev = []
for e in L['events']:
    if e['t'] < 680000 or e['t'] > 800000 or e['ev'] not in EV: continue
    if e['ev'] == 'fb14Dump' and e.get('turn') not in (1, 2, 3, 4): continue
    e = {k: v for k, v in e.items() if k not in DROP}
    if e['ev'] == 'frameError': e['at'] = re.sub(r'file:///[^ |)]*/', 'file:///…/', e['at'])
    ev.append(e)
keep = lambda c: c['prof'] == 'fb1' and c['stepT'] in ('Final Bowser T1', 'Final Bowser T2')
caps = [c if keep(c) else {'stepT': c['stepT'], 'prof': c['prof'], 'wall': c['wall'], 'seed': c['result'].get('seed'), 'step': c['step']} for c in L['chargeCaptures'] if c['prof'] in ('fbp1', 'fb1')]
video = {'_note': 'clip 2026-12-21 16-49-11.mkv (1280x720, 60 fps), phase 2 read by eye',
         'offset': 'video = log - 46.2 s (the watch shows T4\'s lock seed c132cb73 - 15 steps on 717.0 s; T4\'s Charge trigger at 763.207 s)',
         'attacks': {'T1': 'missed (Cloud Nine)', 'T2': 'Body Slam, missed', 'T3': 'Fire Breath, hit: Mario 10 -> 0, the Life Shroom', 'T4': 'the wave, hit: 10 -> 5 -> 4'},
         # fp's gRandSeed watch on the recording (bottom of the picture), read by eye: [video s, seed]; T2's Charge seed 4cd70e09 + 964 / 1781 / 3831
         # steps (662.0 s, before T2's rays end: 2c07c1dd, + 156)
         'seeds': [[676.0, 'ae4cef95'], [690.0, '22f5051a'], [717.0, '3769f870']]}
fx = {'_note': 'v339: log 1cb58319 (console 12-21 17:01, ChargeTime v338, Any% No ACE Ultra Boots) Final Bowser phase 2, built by tools/fixture_1221_1701.py',
      'page': L.get('page'), 'settings': L.get('settings'), 'events': ev, 'captures': caps, 'video': video}
s = json.dumps(fx, separators=(',', ':'))
assert 'Users/' not in s and 'tyler' not in s.lower()
with gzip.open(out, 'wt') as f: f.write(s)
print(len(ev), 'events', len(caps), 'captures', len(s), 'bytes')
