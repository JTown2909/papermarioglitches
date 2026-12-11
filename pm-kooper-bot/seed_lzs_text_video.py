"""Captioned videos (game audio + caption bar, seed_av.Rec) for LZS + text storage at Bub-ulb (mac_02, JP).
  storage  ordering (ii): text storage first (FORCED: one RAM write of 1 to 0x802DB264 on frame 6 of the sign read,
           what a second box finishing its close does), walk to the south exit with the box up, then real LZS
           (data/seed_lzs_text_storage_route.json) to Bub-ulb and talk.  The store jump's A closes the stored box.
  sign     ordering (i), real inputs: exit stored first (data/seed_lzs_sign_route.json), LZS to the street sign,
           A to read it (A_DELAY / STICK from the seed_lzs_text_sign.py test); the exit fires with the sign.
  box0087  closest case: the real LZS route to Bub-ulb (data/seed_lzs_route.json) and the talk, with the stored
           box's close FORCED on the frame 0087 opens (the runner's clip timing).  The exit fires 2 frames after
           the Set, flag 1.
Run: Xvfb :93 -screen 0 800x600x24 &  then DISPLAY=:93 M64P_GFX=/usr/lib/x86_64-linux-gnu/mupen64plus/mupen64plus-video-glide64mk2.so
M64P_AUDIO=/dev/shm/pmbot/audcap.so AUDCAP_FILE=/dev/shm/pmbot/aud.raw python3 seed_lzs_text_video.py MODE OUT.mp4"""
import os, sys, json
from seed_av import *
mode, OUT = sys.argv[1], sys.argv[2]
e = Emu('pm-jp.z64', '/dev/shm/pmbot/vid')
for i in range(5): e.step(0, 0, 0, 2)
TITLE = dict(storage='LZS + text storage (sign box FORCED by 1 RAM write; rest real inputs)',
             sign='Exit stored with LZS first, then read the street sign (real inputs)',
             box0087='LZS + stored box closing as 0087 opens (box close FORCED)')[mode]


def talk(rec, s, closes_on_0087=False):
    s = rec.step(A, 0, 0, 'A: talk to Bub-ulb with the exit stored')
    done = False; fire = None; seen = set()
    for f in range(1, 330):
        if closes_on_0087 and not done and any(p[1] == '0x40087' for p in s['pr']):
            e.w32(MSG_CLOSED, 1); done = True; rec.note = 'FORCED: stored box finishes closing as 0087 opens'
        b = A if (f % 8 == 0 and s['enc'] == 4 and not s['flag']) else 0
        s = rec.step(b, 0, 0)
        for k, c, t in (('p', s['exit'] and s['exit']['paused'], 'talk starts: the stored exit is PAUSED'),
                        ('i', s['act'] == 0 and s['enc'] == 4, 'got-item popup closed: Mario IDLE, exit still paused'),
                        ('s', s['seeds'] >= 1, 'AddKeyItem: 1 seed, flag 0, exit still paused'),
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
    return s


rec = Rec(e, '/dev/shm/pmbot/lztextvid_' + mode)
if mode == 'storage':
    R = json.load(open('data/seed_lzs_text_storage_route.json'))
    e.load('/dev/shm/seedstates/sidewalk_sign.st'); rec.begin()
    jumps = 0; prev_air = False
    for i, (b, x, y) in enumerate(R['inputs']):
        if i == R['poke_frame']: e.w32(MSG_CLOSED, 1)
        tag = None
        if i == 0: tag = 'A: read the street sign'
        elif i == R['poke_frame']: tag = 'FORCED text storage: 0x802DB264 <- 1 (= other box closing)'
        elif i == R['n_storage']: tag = 'Mario free, sign box left on screen; walk to the south exit (no buttons)'
        if i > R['n_storage'] and b & A and not (R['inputs'][i - 1][0] & A):
            tag = 'A: jump onto deilis -> exit stored; the A also closes the stored box' if jumps == 0 else \
                  'LZS jump %d toward Bub-ulb (A the frame after landing)' % jumps
            jumps += 1
        s = rec.step(b, x, y, tag)
    s = talk(rec, s)
elif mode == 'sign':
    T = json.load(open('data/seed_lzs_sign_test.json'))     # full per-frame inputs incl. the A at the sign
    e.load('/dev/shm/seedstates/' + T['start']); rec.begin()
    jumps = 0
    for i, (b, x, y) in enumerate(T['inputs']):
        tag = None
        if i == T['a_frame'] - 1: tag = 'landing with the stick into the sign: Mario WALK'
        if i == T['a_frame']: tag = 'A at the sign; same frame the stored exit fires (Mario WALK)'
        elif b & A and (i == 0 or not (T['inputs'][i - 1][0] & A)):
            tag = 'A: jump onto deilis -> exit stored' if jumps == 0 else 'LZS jump %d toward the street sign' % jumps
            jumps += 1
        s = rec.step(b, x, y, tag)
    for f in range(300):
        s = rec.step(0, 0, 0)
        if any(p[1] == '0x20018d' for p in s['pr']) and 'box' not in rec.note: rec.note = '1 frame later: sign script starts, box opens during the map-change fade'
        if s['mode'] == 4 and s['map'][1] != MAP_MAC_02 and f > 20: break
    for f in range(30): s = rec.step(0, 0, 0, 'mac_03: the map load cleared the sign box; the exit is used up')
elif mode == 'box0087':
    R = json.load(open('data/seed_lzs_route.json'))
    e.load('/dev/shm/seedstates/mac02_e3.st'); rec.begin()
    i = 0
    for k, j in enumerate(R['jumps']):
        tag = 'A: jump onto deilis -> exit stored' if k == 0 else 'LZS jump %d toward Bub-ulb' % k
        for f in range(j['frames']):
            b, x, y = R['inputs'][i]; i += 1
            s = rec.step(b, x, y, tag if f == 0 else None)
    s = talk(rec, s, closes_on_0087=True)
print('end', {k: s[k] for k in ('flag', 'seeds', 'map')})
json.dump(dict(mode=mode, log=rec.log), open('/dev/shm/seedruns/' + os.path.basename(OUT) + '.log.json', 'w'), default=str)
rec.finish(OUT, TITLE)
