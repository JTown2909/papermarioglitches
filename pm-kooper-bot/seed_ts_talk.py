"""Real-input run of the runner's order: Toad + Signpost text storage -> walk -> LZS (exit stored) -> talk to Bub-ulb.
Replays data/seed_ts_lzs_<who>_x<X0>.json from seed_ts_search.make_base (setup: story -73 + Toad_01 placed once), then
talks to Bub-ulb with A every PER frames from phase PH and logs every frame (seed_lzs_text_lib.watch): the stored
Toad box, the exit's PAUSED bit, encounter state, input count, D_802DB264, AddKeyItem (seeds), the flag, game mode.
usage: seed_ts_talk.py timeline WHO X0 [PER PH]     print the frame-by-frame timeline
       seed_ts_talk.py brute WHO X0                 A period 3..20 x every phase, plus B/Z mixes (real inputs)
       seed_ts_talk.py brute2 WHO X0                A period 4/6/8/10/12/16, first A after the talk A delayed 1..159
                                                    frames (holds 0085 open so the stored box's shift carries on)"""
import sys, json, os
who = sys.argv[2]
sys.argv = [sys.argv[0], who] + sys.argv[1:2] + sys.argv[3:]
mode, X0 = sys.argv[2], int(sys.argv[3])
rest = sys.argv[4:]
from seed_ts_search import *
from seed_lzs_text_lib import *

R = json.load(open('data/seed_ts_lzs_%s_x%d.json' % (who, X0)))
BASE = '/dev/shm/pmbot/ts_talk_base_%s_%d.st' % (who, X0)
READY = '/dev/shm/pmbot/ts_talk_ready_%s_%d.st' % (who, X0)
TOAD_BOX = '0x4003d'


def prepare(log=None):
    make_base(-340.0, 213.0, BASE)
    e.load(BASE)
    for i, (b, x, y) in enumerate(R['inputs']):
        e.step(b, x, y, 2)
        if log is not None:
            s = watch(e); s['f'] = i - len(R['inputs']); s['b'] = b; s['closed_flag'] = e.u32(MSG_CLOSED); log.append(s)
    e.save(READY)


def talk(per=8, ph=0, extra=0, nframes=None, keep=False):
    if nframes is None: nframes = max(420, 32 * per + 260)   # slow A: the talk takes longer
    e.load(READY)
    ev, log = {}, []
    for f in range(nframes):
        s0 = status(e)
        live = s0['enc'] == 4 and not s0['flag']
        b = A if f == 0 or (live and f >= ph and (f - ph) % per == 0) else 0
        if live and extra and f % 5 == 0: b |= extra
        e.step(b, 0, 0, 2)
        s = watch(e); s['f'] = f; s['b'] = b; s['closed_flag'] = e.u32(MSG_CLOSED)
        if keep: log.append(s)
        box = any(p[1] == TOAD_BOX for p in s['pr'])
        for k, c in (('talk', s['enc'] == 4), ('paused', s['ex_st'] is not None and s['ex_st'] & 2),
                     ('toadbox_gone', not box), ('idle', s['act'] == 0 and s['enc'] == 4), ('seed', s['seeds'] >= 1),
                     ('flag', s['flag'] == 1), ('talk_end', s['enc'] == 2 and 'talk' in ev),
                     ('unpaused', 'paused' in ev and s['ex_st'] is not None and not s['ex_st'] & 2),
                     ('fire', s['changing'] or s['mode'] != 4)):
            if c and k not in ev: ev[k] = f
        if 'fire' in ev and f > ev['fire'] + 2: break
    s = watch(e)
    bad = ('fire' in ev and 'seed' in ev and ev['seed'] <= ev['fire'] and ('flag' not in ev or ev['fire'] < ev['flag'])) or \
          ('talk_end' in ev and ('flag' not in ev or ev['talk_end'] < ev['flag']))
    return dict(ev=ev, bad=bool(bad), end=dict(flag=s['flag'], seeds=s['seeds'], mode=s['mode'])), log


def short(s):
    ex = s['ex_st']
    return ('f%04d %-2s pos=(%.0f,%.0f,%.0f) act=%-2d enc=%d cnt=%d exit=%s D_802DB264=%d seeds=%d flag=%d mode=%d boxes=%s'
            % (s['f'], 'A' if s['b'] & A else '', s['x'], s['y'], s['z'], s['act'], s['enc'], s['cnt'],
               'none' if ex is None else ('PAUSED' if ex & 2 else 'live'), s['closed_flag'], s['seeds'], s['flag'],
               s['mode'], ','.join('%s/%d' % (p[1], p[2]) for p in s['pr']) or '-'))


if mode == 'timeline':
    per, ph = (int(rest[0]), int(rest[1])) if rest else (8, 0)
    pre = []; prepare(pre)
    r, log = talk(per, ph, keep=True)
    last = None
    for s in pre + log:
        key = (s['enc'], s['cnt'], s['ex_st'], s['closed_flag'], s['seeds'], s['flag'], s['mode'],
               tuple((p[1], p[2]) for p in s['pr']), s['b'] & A)
        if key != last: print(short(s))
        last = key
    print(json.dumps(r))
    json.dump(dict(who=who, x0=X0, per=per, ph=ph, result=r, prelog=pre, log=log),
              open('/dev/shm/seedruns/ts_talk_%s_x%d.json' % (who, X0), 'w'), default=str)

if mode == 'brute':
    prepare()
    n = bad = 0; stats = {}
    for per in range(3, 21):
        for ph in range(per):
            for extra in (0, B, Z):
                r, _ = run = talk(per, ph, extra)
                n += 1; bad += r['bad']
                k = '%s flag=%d seeds=%d' % ('fired' if 'fire' in r['ev'] else 'no-fire', r['end']['flag'], r['end']['seeds'])
                stats[k] = stats.get(k, 0) + 1
                if r['bad']: print('BAD', per, ph, extra, r, flush=True)
        print(who, X0, 'per', per, 'runs', n, 'bad', bad, flush=True)
    e.load(READY); print('partner', e.s8(PLAYER_DATA + 0x12))
    print(who, X0, 'TOTAL', n, 'bad', bad, stats)
    json.dump(dict(runs=n, bad=bad, stats=stats), open('/dev/shm/seedruns/ts_talk_brute_%s_x%d.json' % (who, X0), 'w'))

if mode == 'brute2':
    prepare()
    n = bad = 0; res = []
    for per in (4, 6, 8, 10, 12, 16):
        for ph in range(1, 160):
            r, _ = talk(per, ph, 0); n += 1; bad += r['bad']
            ev = r['ev']
            if 'fire' in ev: res.append((ev['fire'] - ev['seed'], ev['flag'] - ev['seed'], per, ph, ev))
            if r['bad']: print('BAD', per, ph, r, flush=True)
    res.sort(key=lambda x: x[:2])
    print(who, X0, 'brute2 runs', n, 'bad', bad)
    print('closest (frames AddKeyItem->exit fire, AddKeyItem->Set, per, phase, events):')
    for x in res[:3]: print(' ', x)
    json.dump(dict(runs=n, bad=bad, closest=res[:10]), open('/dev/shm/seedruns/ts_talk_brute2_%s_x%d.json' % (who, X0), 'w'))
