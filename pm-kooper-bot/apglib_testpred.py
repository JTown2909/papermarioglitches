"""Check the 'jump now' predictor on captures: for a capture whose run jumps at step J (first A step), predict the
menu from the events before J and compare with the real result.  usage: apglib_testpred.py CAPTURE.json J [SPARKLE]"""
import json, sys
from apglib_model import *
d = json.load(open(sys.argv[1])); J = int(sys.argv[2])
nodes = {int(k, 16): v for k, v in d['start_nodes'].items()}
sp = int(sys.argv[3]) if len(sys.argv) > 3 else None
r = predict(nodes, d['events'], J, sparkle_phase=sp)
print('predicted', describe(r), 'bombette' if is_bombette(r) else '')
from heapplan import run
real, h = run(nodes, [e for e in d['events'] if e['a0'] == HEAD_GENERAL])
print('real     ', hex(real.get('menu', 0)), real.get('id_owner'), 'result', d.get('result'))
