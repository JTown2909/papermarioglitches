"""Diagnostic (RAM poke, NOT a real setup): from the LZS talk state (exit to mac_03 stored, A pressed on the
landing frame = talk to Bub-ulb), clear EVT_FLAG_PAUSED on the stored exit script at conversation frame T,
i.e. pretend the conversation's suspend_all_group(EVT_GROUP_FLAG_INTERACT) did not catch it.  Shows when the
exit would then fire relative to AddKeyItem / Set, and whether the seed ends up duplicated-ready
(seed in key items, GF_MAC02_Gift_MagicalSeed1 still 0 after the map loads).
A every 8 frames until the seed is in key items, then no input.  usage: seed_lzs_unpause_probe.py STATE [T...]"""
import sys, json
from lzslib_seed import *
e = Emu('pm-jp.z64', '/dev/shm/pmbot/lzprobe')
for i in range(5): e.step(0, 0, 0, 2)
ST = sys.argv[1]
Ts = [int(x) for x in sys.argv[2:]] or list(range(2, 240, 6))


def run(T):
    e.load(ST)
    ev = {}
    for f in range(420):
        s0 = status(e)
        b = A if (f == 0 or (f % 8 == 0 and s0['seeds'] == 0)) else 0
        if f == T:
            ex = stored_exit(e)
            if ex:
                for t in exit_triggers(e):
                    if t['script']: e.w8(t['script'], e.u8(t['script']) & ~EVT_FLAG_PAUSED)
        e.step(b, 0, 0, 2)
        s = lz_status(e)
        for k, c in (('idle', s['act'] == 0), ('seed', s['seeds'] >= 1), ('flag', s['flag'] == 1),
                     ('exitfire', s['changing']), ('mode5', s['mode'] == 5), ('newmap', s['map'][1] == MAP_MAC_03)):
            if c and k not in ev: ev[k] = f
        if 'newmap' in ev and f > ev['newmap'] + 5 and s['mode'] == 4: break
    s = status(e)
    return dict(T=T, ev=ev, end=dict(map=s['map'], flag=s['flag'], seeds=s['seeds']))

for T in Ts:
    r = run(T); print(json.dumps(r), flush=True)
