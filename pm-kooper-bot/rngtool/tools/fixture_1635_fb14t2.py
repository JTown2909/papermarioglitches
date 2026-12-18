#!/usr/bin/env python3
"""v310: fixtures/console_1217_1635_fb14t2.json.gz from log fbd98edc (ChargeTime v303, console 12-17 16:35) and the seed watch read off
its clip (tools/seed_ocr.py, box 923,680,208,26, the v304 calibration; page clock = video + 819.0 s).
Keeps Final Bowser phase 2 T2 (log 1500-1526 s): the events the test checks, the T2 Charge capture, and the watch's reads (video frame,
seed, score) from video frame 40800 to 42700 (page 1499-1531 s).
usage: python3 -I fixture_1635_fb14t2.py LOG.json SEEDS.csv OUT.json.gz"""
import csv, gzip, json, sys

log, seeds, out = sys.argv[1:4]
L = json.load(open(log))
cap = [c for c in L['chargeCaptures'] if c['id'] == '001797544005009-f6hgfy']
EV = {'shine', 'barHide', 'coinPhaseDraws', 'fb14Attack', 'fb14Missed', 'chargeTrigger', 'fb14Lock', 'fb14Input', 'fb14Confirm', 'fb14Plan',
      'fb14NoEdge', 'fb14Evidence', 'fb14Refine', 'fb14ReplanMoved', 'fbsShares', 'boltOnset', 'boltRead', 'beepsCancelled', 'pressShow',
      'calRecord', 'fb14FreshConfirmed', 'fb14PressBias', 'keyLater', 'fb14ChgCands', 'step'}
ev = [e for e in L['events'] if 1500000 <= e['t'] <= 1526000 and e['ev'] in EV]
reads = []
for r in csv.DictReader(open(seeds)):
    f = int(r['frame'])
    if 40800 <= f <= 42700 and r['ok'] == '1' and r['seed'] != '?': reads.append([f, r['seed'], round(float(r['score']), 3)])
fx = {'_note': 'v310: log fbd98edc (console 12-17 16:35, ChargeTime v303) Final Bowser phase 2 T2, built by tools/fixture_1635_fb14t2.py; '
               'watch: [video frame at 60 fps, gRandSeed, template score] read off the clip (page clock = video + 819.0 s)',
      'page': L.get('page'), 'events': ev, 'captures': cap, 'watch': {'fps': 60, 'reads': reads}}
with gzip.open(out, 'wt') as f: json.dump(fx, f, separators=(',', ':'))
print(len(ev), 'events', len(reads), 'reads')
