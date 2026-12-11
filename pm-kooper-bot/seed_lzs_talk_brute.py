"""Real inputs only: from the LZS talk-ready state (exit to mac_03 stored, Mario just landed in front of Bub-ulb),
press A to talk, then during the conversation press every other button (Start, B, Z, L, R, C-down/left/right/up,
D-pad) at several periods together with A every 8 frames, stick toward the exit or neutral.
Reports whether the stored exit script is ever un-paused (EVT_FLAG_PAUSED clear) or a map change starts while
GF_MAC02_Gift_MagicalSeed1 is 0.  usage: seed_lzs_talk_brute.py [STATE]"""
import sys, json
from lzslib_seed import *
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lzbrute')
for i in range(5): e.step(0, 0, 0, 2)
ST = sys.argv[1] if len(sys.argv) > 1 else '/dev/shm/seedstates/lzs_talk_ready.st'
BTN = dict(none=0, Start=START, B=B, Z=Z, L=L_TRIG, R=R_TRIG, Cd=D_CBUTTON, Cl=L_CBUTTON, Cr=R_CBUTTON, Cu=U_CBUTTON,
           Dd=D_DPAD, ZCd=Z | D_CBUTTON)
n = bad = 0
for name, bt in BTN.items():
    for per in (1, 2, 3, 5):
        for stick in ((0, 0), (0, -80)):
            e.load(ST); first = None
            for f in range(300):
                b = A if f == 0 or f % 8 == 0 else 0
                if f > 0 and f % per == 0: b |= bt
                if f % 8 == 0 and f > 0 and per == 1: b = A | bt
                e.step(b, *(stick if f > 0 else (0, 0)), 2)
                s = lz_status(e)
                if s['flag'] == 0 and (s['changing'] or s['mode'] != 4 or (s['exit'] and not s['exit']['paused'] and f > 0)):
                    first = dict(f=f, act=s['act'], seeds=s['seeds'], mode=s['mode'], exit=s['exit']); break
                if s['flag'] == 1: break
            n += 1
            if first: bad += 1; print('UNPAUSED', name, per, stick, first, flush=True)
print('runs', n, 'with exit live before the Set:', bad)
