#!/usr/bin/env python3
"""v293: fixtures/console_1213_1527_fb14.json.gz from log 9b38104f (ChargeTime v290, console 12-13 15:27) and the seed watch read
off its clip (tools/seed_ocr.py on video 490-600 s, crop 871,691 260x28, box 55,0,208,28; video = log - 52.6 s).
Keeps Final Bowser phase 2 T1-T4: the T1 / T2 / T4 Charge captures, the events the replay feeds (shines, bar hides, the coin's spin
starts, Bowser's attacks / misses) and the ones the test checks, and the watch's reads (video frame, seed) on the stream.
usage: python3 -I fixture_1527_fb14.py LOG.json SEEDS.csv OUT.json.gz"""
import csv, gzip, json, sys

log, seeds, out = sys.argv[1:4]
L = json.load(open(log))
caps = {c['id']: c for c in L['chargeCaptures']}
keep = ['001797193527321-6y5v9o', '001797193548697-p7isgq', '001797193587596-h5z5t9']
EV = {'shine', 'barHide', 'coinPhaseDraws', 'fb14Attack', 'fb14Missed', 'chargeTrigger', 'chargeLock', 'fb14Lock', 'fb14Input', 'fb14Confirm',
      'fb14BoxOn', 'fb14Plan', 'fb14AllOut', 'fb14Check', 'fb14CoinWarn', 'fb14NoEdge', 'step'}
ev = []
for e in L['events']:
    if 551000 <= e['t'] <= 650000 and e['ev'] in EV:
        if e['ev'] == 'chargeLock': e = {k: e[k] for k in ('t', 'ev', 'fb1', 'hyps') if k in e}
        ev.append(e)
reads = []
for r in csv.DictReader(open(seeds)):
    if r['ok'] == '1' and r['seed'] != '?': reads.append([int(r['frame']), r['seed']])
fx = {'_note': 'v293: log 9b38104f (console 12-13 15:27, ChargeTime v290) Final Bowser phase 2 T1-T4, built by tools/fixture_1527_fb14.py; '
               'watch: [video frame from 490 s at 60 fps, gRandSeed] read off the clip (video = log - 52.6 s)',
      'page': L.get('page'), 'settings': L.get('settings'), 'events': ev, 'captures': [caps[k] for k in keep], 'watch': {'t0': 490.0, 'fps': 60, 'reads': reads}}
with gzip.open(out, 'wt') as f: json.dump(fx, f, separators=(',', ':'))
print(len(ev), 'events', len(reads), 'reads')
