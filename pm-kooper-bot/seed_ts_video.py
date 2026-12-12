"""Captioned video (game audio + caption bar, seed_av.Rec) of the runner's order with REAL text storage:
Toad + Signpost text storage -> walk with the Toad's box up -> LZS (exit stored) -> talk to Bub-ulb, A every PER
frames from phase PH.  Setup before recording (not inputs): story -73 and Toad_01 placed once next to the sign
(seed_ts_search.make_base).  Everything recorded is real controller input.
Run: PM_TMP=/dev/shm/pmbot/vid DISPLAY=:93 M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so
M64P_AUDIO=/dev/shm/pmbot/audcap.so AUDCAP_FILE=/dev/shm/pmbot/aud.raw python3 seed_ts_video.py WHO X0 OUT.mp4 [PER PH]"""
import sys, json, os
who, X0, OUT = sys.argv[1], int(sys.argv[2]), sys.argv[3]
PER, PH = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (8, 0)
sys.argv = [sys.argv[0], who]
import seed_ts_search as S
from seed_av import *
e = S.e
R = json.load(open('data/seed_ts_lzs_%s_x%d.json' % (who, X0)))
BASE = '/dev/shm/pmbot/tsvid_base_%s.st' % who
S.make_base(-340.0, 213.0, BASE)
e.load(BASE)
rec = Rec(e, '/dev/shm/pmbot/tsvid_%s' % who); rec.begin()
TOAD = '0x4003d'
ns = R['storage_frames']; jumps = 0; seen = set()
for i, (b, x, y) in enumerate(R['inputs']):
    tag = None
    if i == ns - 21: tag = 'A against the sign, facing the Toad: Signpost + Toad talk at once'
    elif i == ns - 1: tag = 'A closes "Private" -> releases the Toad\'s SpeakToPlayer (shared flag)'
    elif i > ns and b & A and not (R['inputs'][i - 1][0] & A):
        tag = 'A: jump onto deilis -> exit stored' if jumps == 0 else 'LZS jump %d toward Bub-ulb' % jumps
        jumps += 1
    s = rec.step(b, x, y, tag)
    if i > ns - 1 and 'st' not in seen and s['dis'] == 0 and any(p[1] == TOAD for p in s['pr']):
        seen.add('st'); rec.note = 'TEXT STORAGE: input back, Toad box left on screen; walk to the south exit'
s = rec.step(A, 0, 0, 'A: talk to Bub-ulb; the same A closes the stored Toad box (its last page)')
fire = None
for f in range(1, 420):
    live = s['enc'] == 4 and not s['flag']
    b = A if (live and f >= PH and (f - PH) % PER == 0) else 0
    s = rec.step(b, 0, 0)
    for k, c, t in (('g', not any(p[1] == TOAD for p in s['pr']), 'stored Toad box closed (shared flag set)'),
                    ('i', s['act'] == 0 and s['enc'] == 4, 'got-item popup closed: Mario IDLE, exit still PAUSED'),
                    ('s', s['seeds'] >= 1, 'AddKeyItem: 1 seed, flag 0, exit still PAUSED'),
                    ('f', s['flag'], 'Set(GF_MAC02_Gift_MagicalSeed1): flag 1'),
                    ('e', s['enc'] == 2, 'conversation ends -> exit resumed'),
                    ('x', s['changing'] or s['mode'] != 4, 'exit fires -> mac_03, flag already 1')):
        if c and k not in seen: seen.add(k); rec.note = t
    if 'x' in seen and fire is None: fire = f
    if fire is not None and f > fire + 2: break
for f in range(300):
    s = rec.step(0, 0, 0)
    if s['mode'] == 4 and s['map'][1] == MAP_MAC_03 and f > 20: break
for f in range(45): s = rec.step(0, 0, 0, 'in mac_03: GF_Seed1 flag %d, seeds held %d -> no dupe' % (s['flag'], s['seeds']))
print('end', {k: s[k] for k in ('flag', 'seeds', 'map')})
json.dump(dict(who=who, x0=X0, per=PER, ph=PH, log=rec.log), open('/dev/shm/seedruns/' + os.path.basename(OUT) + '.log.json', 'w'), default=str)
rec.finish(OUT, 'Toad+sign text storage, LZS, Bub-ulb (real inputs; %s; A/%d from f%d)' % (who, PER, PH))
