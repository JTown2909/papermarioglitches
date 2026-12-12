"""Search for the runner's text storage in JP: ONE A press that starts both the Signpost (EVS_ReadSign, "Private" /
立ち入り禁止, entity at (-375, 0, 190)) and a conversation with the blue Toad (NPC_Toad_01) standing next to Mario.
Setup (from ts_mac02_{bombette,goombario}.st, story -73): Mario walks (via (-20,450), (-150,330), (-260,233)) to (-365, 0, 213) against the sign, as in the
clip, and Toad_01's position is written ONCE to (TX, 0, TZ) next to him (in the clip the blue Toad is already next to
Mario at the sign and moves along with him; in JP it wanders around (-50, 0), and once moved its BasicAI wander does not
walk it home).  After that: real inputs only - stick right, stick up, A, then nothing; log printers and encounter state.  A hit = two boxes open at once.
Run as a script it sweeps (right R frames, up N frames, A) and counts sign-only / Toad-only / both.
usage: seed_ts_search.py bombette|goombario"""
import sys, json, os, itertools
from seed_lzs_text_lib import *

who = sys.argv[1] if len(sys.argv) > 1 else 'bombette'
e = Emu('pm-jp.z64', os.environ.get('PM_TMP', '/dev/shm/pmbot/tss%d' % os.getpid()))   # PM_TMP: data dir with Glide64mk2.ini (videos)
os.makedirs('/dev/shm/seedruns', exist_ok=True)
TOAD_ID = 3


def toad(e):
    return [n for n in npcs(e) if n['id'] == TOAD_ID][0]


def make_base(tx, tz, out):
    e.load('/dev/shm/seedstates/ts_mac02_%s.st' % who)
    for wp in ((-20, 450), (-150, 330), (-260, 233)): walk_to(e, *wp, tol=2)
    walk_to(e, -365, 213, tol=1.5)
    for f in range(30): e.step(0, 0, 0, 2)
    t = toad(e)
    e.wf32(t['addr'] + 0x38, tx); e.wf32(t['addr'] + 0x3C, 0.0); e.wf32(t['addr'] + 0x40, tz)
    e.step(0, 0, 0, 2)
    e.save(out)


def trial(base, K, S, S2, nf=120):
    e.load(base)
    for f in range(K): e.step(0, *S, 2)
    e.step(A, *S2, 2)
    mx, storage, log = 0, None, []
    for f in range(nf):
        s = status(e)
        n = len(s['pr']); mx = max(mx, n)
        log.append((f, s['act'], s['enc'], s['cnt'], s['dis'], [p[1] for p in s['pr']]))
        if storage is None and mx >= 2 and s['dis'] == 0 and s['cnt'] == 0 and n >= 1 and s['enc'] != 4:
            storage = dict(f=f, boxes=[p[1] for p in s['pr']])
        # press A every 10 frames while 2 boxes are open, to close one (as the runner does)
        b = A if (mx >= 2 and storage is None and f % 10 == 5) else 0
        e.step(b, 0, 0, 2)
    return mx, storage, log


if __name__ == '__main__':
    # sweep: stick right R frames (magnitude rx: turns Mario's sprite toward the Toad), up N frames (magnitude ny: into
    # the sign), then A; count boxes and whether the Toad conversation started (encounter 4)
    out = []; summary = {}
    for ti, (tx, tz) in enumerate([(-340, 213), (-345, 213), (-335, 213), (-340, 205), (-340, 222)]):
        base = '/dev/shm/pmbot/tsbase_%s_%d.st' % (who, ti)
        make_base(float(tx), float(tz), base)
        for R in (0, 1, 2, 3):
            for rx in (30, 80):
                for N in (1, 2, 4, 6, 8, 12):
                    for ny in (40, 80):
                        e.load(base)
                        for f in range(R): e.step(0, rx, 0, 2)
                        for f in range(N): e.step(0, 0, ny, 2)
                        e.step(A, 0, 0, 2)
                        boxes = set(); enc4 = False; mx = 0
                        for f in range(30):
                            st = status(e); mx = max(mx, len(st['pr'])); enc4 |= st['enc'] == 4
                            boxes |= set(p[1] for p in st['pr']); e.step(0, 0, 0, 2)
                        k = 'sign+toad' if mx >= 2 else ('toad' if enc4 else ('sign' if boxes else 'none'))
                        summary[k] = summary.get(k, 0) + 1
                        out.append(dict(toad=(tx, tz), R=R, rx=rx, N=N, ny=ny, result=k, boxes=sorted(boxes)))
        print('toad', (tx, tz), summary, flush=True)
    print(who, 'TOTAL', len(out), summary)
    json.dump(out, open('/dev/shm/seedruns/ts_search_%s.json' % who, 'w'))
