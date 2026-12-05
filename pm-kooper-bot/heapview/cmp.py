import json,sys,hashlib
sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..'))
from heapsim import *
out={}
for f in ['goombario','neutraljump']:
    d=json.load(open('/home/user/papermarioglitches/pm-kooper-bot/data/omo11/heaplog_%s.json'%f))
    nodes={int(k,16):v for k,v in d['start_nodes'].items()}
    h=Heap(nodes,HEAD_GENERAL,1918); res=[]
    for e in d['events']:
        r=apply_event(h,e)
        res.append([r if r is not None else -1, hashlib.md5(json.dumps(h.blocks()).encode()).hexdigest()])
    out[f]=res
json.dump(out,open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'py_ref.json'),'w'))
