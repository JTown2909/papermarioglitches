"""DIAGNOSTIC: battle BID with the Glitchless endgame setup, to Mario's first menu; save st/TAG.st.
usage: mkend.py BID TAG HP PARTNER [STARBEAM]   env BOSSHP (write the boss's HP at the menu), MAXHP (15), PUD=1, DD=1"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common_end import *
bid = int(sys.argv[1], 16); tag = sys.argv[2]; hp = int(sys.argv[3]); partner = int(sys.argv[4])
sb = int(sys.argv[5]) if len(sys.argv) > 5 else None
e = new_emu('mk', dbg=False)
start_battle(e, bid)
setup_gl(e, hp, maxhp=int(os.environ.get('MAXHP', '15')), partner=partner, starbeam=sb, items=[0x95])
walk_in(e)
seen = []
for f in range(4000):
    s = bstate(e)
    if not seen or seen[-1] != s: seen.append(s)
    if s in (13, 14) and f > 0: break
    e.step(A if (f % 15 == 0 and s not in (13, 14, 17)) else 0, 0, 0, 2)
for i in range(20): e.step(0, 0, 0, 2)
if os.environ.get('BOSSHP'):
    en = enemies(e); e.w8(en[0]['a'] + 0x1B8, int(os.environ['BOSSHP']))          # DIAGNOSTIC
print(tag, 'states', seen[-12:], 'bs', bstate(e), 'enemies', enemies(e), 'mario hp', e.s8(PLAYER_DATA + 2), '/', e.s8(PLAYER_DATA + 3), flush=True)
e.save(H + 'st/%s.st' % tag)
