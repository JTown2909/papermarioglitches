"""DIAGNOSTIC: Huff N. Puff (battle 0x1900, flo_21's boss) with the Glitchless route's setup, to Mario's first menu; save.
Super Boots, Power Bounce, Mega Rush, S.Jump Charge; the partners of chapter 6 (Lakilester, Sushie, Parakarry ...), PARTNER out.
usage: mk_huff.py TAG PARTNER PRANK HP MAXHP [FP]   (GLPB_OUT: where st/ goes; PMBOT: the emulator dir)
DIAGNOSTIC setup writes only (as ../mk.py): the party, badges, HP / FP, boots; the encounter rewritten to 0x1900."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from common import *
tag, partner, prank, hp, maxhp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
fp = int(sys.argv[6]) if len(sys.argv) > 6 else 15
e = new_emu('mkh', dbg=False)
start_battle(e, 0x1900)
setup_player(e, 1, ['pb', 'mr', 'sjc'], hp, maxhp, partner, prank, fp=fp)
for pid in (7, 8):     # Sushie, Lakilester (setup_player enables 1-4, 6, 9)
    e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1); e.w8(PLAYER_DATA + 0x15 + 8 * pid, prank if pid == partner else 0)
e.w8(PLAYER_DATA + 0x12, partner)
walk_in(e)
seen = []
for f in range(4000):
    s = bstate(e)
    if not seen or seen[-1] != s: seen.append(s)
    if s in (13, 14) and f > 0: break
    e.step(A if (f % 15 == 0 and s not in (13, 14, 17)) else 0, 0, 0, 2)
for i in range(4): e.step(0, 0, 0, 2)
print(tag, 'states', seen[-12:], 'bs', bstate(e), 'enemies', enemies(e), 'mario hp', e.s8(PLAYER_DATA + 2), 'partner', e.u8(PLAYER_DATA + 0x12), flush=True)
e.save(H + 'st/%s.st' % tag)
