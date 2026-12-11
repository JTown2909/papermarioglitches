"""LZS + Bub-ulb test in the emulator, with a captioned video (seed_av.py).
mode real: inputs only.  The LZS route (data/seed_lzs_route.json, seed_lzs_route.py) stores the mac_03 exit and
           carries it to Bub-ulb; A on the frame after the last landing starts the talk with the exit still stored.
           The talk pauses the stored exit script (suspend_all_group(EVT_GROUP_FLAG_INTERACT) in encounter.c; mac_02's
           EVT_EXIT_WALK scripts are in EVT_GROUP_EXIT_MAP = 0x1B), so it only fires after Set(GF_MAC02_Gift_MagicalSeed1).
           Then mac_03 and back, talk again: 00A6, one seed.
mode poke: the same, but on frame POKE of the talk (default 190, while 0087 is up and the seed is already added) the
           exit script's EVT_FLAG_PAUSED bit is cleared by a RAM write - what would happen if the pause did not exist.
           No A during 0087.  The exit fires, the map change kills Bub-ulb's script before the Set, and back in mac_02
           Bub-ulb gives the seed again.  NOT a real setup.
usage: seed_lzs_video.py real|poke OUT.mp4 [POKE]"""
import os, sys, json
from seed_av import *
mode, OUT = sys.argv[1], sys.argv[2]
POKE = int(sys.argv[3]) if len(sys.argv) > 3 else 190
e = Emu('pm-jp.z64', '/dev/shm/pmbot/vid')
for i in range(5): e.step(0, 0, 0, 2)
R = json.load(open('data/seed_lzs_route.json'))
e.load('/dev/shm/seedstates/mac02_e3.st')
rec = Rec(e, '/dev/shm/pmbot/lzvid_' + mode); rec.begin()
TITLE = {'real': 'mac_02 LZS + Bub-ulb (real inputs): stored exit is paused by the talk',
         'poke': 'mac_02 LZS + Bub-ulb, RAM POKE un-pauses the exit (not a real setup)'}[mode]
i = 0
for k, j in enumerate(R['jumps']):
    tag = 'jump onto deilis: exit trigger fires midair' if k == 0 else 'LZS jump %d toward Bub-ulb (A the frame after landing)' % k
    for f in range(j['frames']):
        b, x, y = R['inputs'][i]; i += 1
        s = rec.step(b, x, y, tag)
print('route end', {k: s[k] for k in ('x', 'z', 'act', 'exit')})
# talk
s = rec.step(A, 0, 0, 'A on the frame after landing: TALK, exit still stored')
ev = {}
def mark(k, s, tag):
    if k not in ev:
        ev[k] = s['i'] - t0; s['tag'] = rec.note = tag
t0 = s['i']
for f in range(1, 330):
    if mode == 'poke' and f == POKE and s['exit']:
        for t in exit_triggers(e):
            if t['script']: e.w8(t['script'], e.u8(t['script']) & ~EVT_FLAG_PAUSED)
        rec.note = 'RAM POKE: clear EVT_FLAG_PAUSED on the exit script'; ev['poke'] = f
    # A every 8 frames to advance text; never after the Set (it would start a new talk), never in poke mode once the seed is in
    b = A if (f % 8 == 0 and s['enc'] == 4 and not s['flag'] and not (mode == 'poke' and s['seeds'])) else 0
    s = rec.step(b, 0, 0)
    if s['exit'] and s['exit']['paused']: mark('paused', s, 'talk starts: the conversation PAUSES the stored exit script')
    if s['act'] == 0 and s['enc'] == 4: mark('idle', s, 'got-item popup closed: Mario IDLE (exit would fire here if live)')
    if s['seeds']: mark('seed', s, 'AddKeyItem: seed in key items, flag still 0')
    if s['flag']: mark('flag', s, 'Set(GF_MAC02_Gift_MagicalSeed1): flag 1')
    if s['enc'] == 2 and 'paused' in ev: mark('talk_end', s, 'conversation ends: exit script resumed')
    if s['changing'] or s['mode'] != 4: mark('fire', s, 'exit fires (UseExitHeading returns) -> GotoMap mac_03')
    if 'fire' in ev and f > ev['fire'] + 3: break
print('talk events', ev, {k: s[k] for k in ('flag', 'seeds', 'map', 'mode')})
for f in range(300):
    s = rec.step(0, 0, 0, 'map change')
    if s['mode'] == 4 and s['map'][1] == MAP_MAC_03 and f > 20: break
print('in mac_03', {k: s[k] for k in ('flag', 'seeds', 'map')})
for f in range(20): s = rec.step(0, 0, 0, 'in mac_03: flag %d, seeds %d' % (s['flag'], s['seeds']))
for f in range(400):
    s = rec.step(0, 0, 80, 'walk back north to mac_02')
    if s['map'][1] == MAP_MAC_02 and s['mode'] == 4 and f > 60: break
for f in range(40): s = rec.step(0, 0, 0, 'back in mac_02')
for f in range(200):
    sx, sy, d = stick_to(e, 35, 500, 60)
    if d < 3: break
    s = rec.step(0, sx, sy, 'walk to Bub-ulb')
for k in range(25): s = rec.step(A if k < 8 else 0, 70, 0, 'jump into the planter')
for k in range(40):
    sx, sy, d = stick_to(e, 150, 500, 40)
    if d < 50: break
    s = rec.step(0, sx, sy, 'approach Bub-ulb')
s = rec.step(A, 0, 0, 'talk to Bub-ulb again')
for f in range(330):
    s = rec.step(A if f % 8 == 0 else 0, 0, 0, None)
    if f > 20 and s['enc'] == 2 and not s['pr']: break
for f in range(30): s = rec.step(0, 0, 0, 'END: key items hold %d Magical Seed(s), flag %d' % (s['seeds'], s['flag']))
print('end', {k: s[k] for k in ('flag', 'seeds', 'map')}, key_items(e))
json.dump(dict(mode=mode, poke=POKE if mode == 'poke' else None, events=ev, log=rec.log), open('/dev/shm/seedruns/' + os.path.basename(OUT) + '.log.json', 'w'), default=str)
rec.finish(OUT, TITLE)
