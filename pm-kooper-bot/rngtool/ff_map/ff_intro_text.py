"""Does the battle start after Blooper's message (A -> Mario's first menu) draw a fixed count whatever the text-advance cadence?
Holds the message 60 frames, presses A, then presses A every CAD frames outside menus (CAD in the list); prints the A->menu frames,
LCG advances and sites, and the per-frame order of draws inside the first message frames (to model the shake read).
usage: M64P_DBG=1 ff_intro_text.py OUT.json CAD[,..] [SEEDHEX]"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fflib import *
out, CADS = sys.argv[1], [int(x) for x in sys.argv[2].split(',')]
sd = int(sys.argv[3], 16) if len(sys.argv) > 3 else 0x12345678
f = FF('ffit'); res = []
for cad in CADS:
    f.load('states/ff_tik01.st', sd); m0 = None
    for k in range(600):
        r = f.step(0, -80, 0)
        if any(c[1] == 10000 for c in r['c']): m0 = len(f.rows) - 1; break
    f.idle(59); a = len(f.rows); f.step(A); k = 0; first_text = None
    while k < 4000 and not (bstate(f.e) == 13 and k > 30):
        r = f.step(A if (k % cad == cad - 1 and bstate(f.e) not in (13, 14, 17)) else 0); k += 1
        if first_text is None and any(c[0].startswith('msg_play_speech') for c in r['c']): first_text = len(f.rows) - 1 - a
    menu = len(f.rows); st = {}
    for r in f.rows[a:menu]:
        for c in r['c']: kk = '%s(%d)' % c; st[kk] = st.get(kk, 0) + 1
    d = dict(cad=cad, A_to_menu=menu - a, adv=sum(r['n'] for r in f.rows[a:menu]), sites=st, first_text_after_A=first_text,
             order=[r['c'] for r in f.rows[m0 + 6:m0 + 9]])
    res.append(d); print(cad, menu - a, d['adv'], first_text, st, flush=True)
print('frame order (3 frames after the 6 chars are up):')
for o in res[0]['order']: print(' ', o)
json.dump(res, open(out, 'w'), indent=1)
