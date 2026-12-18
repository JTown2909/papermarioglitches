"""DIAGNOSTIC: battle BID with the route setup, to Mario's first menu; save. usage: mk.py BID TAG BOOTS BADGES(csv) PARTNER PRANK [HP]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
bid = int(sys.argv[1], 16); tag = sys.argv[2]; boots = int(sys.argv[3]); badges = sys.argv[4].split(',') if sys.argv[4] else []
partner, prank = int(sys.argv[5]), int(sys.argv[6]); hp = int(sys.argv[7]) if len(sys.argv) > 7 else 1
e = new_emu('mk', dbg=False)
start_battle(e, bid)
setup_player(e, boots, badges, hp, 10, partner, prank)
walk_in(e)
seen = []
for f in range(3000):
    s = bstate(e)
    if not seen or seen[-1] != s: seen.append(s)
    if s in (13, 14) and f > 0: break
    e.step(A if (f % 15 == 0 and s not in (13, 14, 17)) else 0, 0, 0, 2)
for i in range(4): e.step(0, 0, 0, 2)
print(tag, 'states', seen[-12:], 'bs', bstate(e), 'enemies', enemies(e), 'mario hp', e.s8(PLAYER_DATA + 2), flush=True)
e.save(H + 'st/%s.st' % tag)
