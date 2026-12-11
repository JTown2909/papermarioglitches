"""LZS + text storage at Bub-ulb (mac_02, JP): the exit to mac_03 is stored with the real LZS route
(data/seed_lzs_route.json -> lzs_talk_ready[_bombette].st), and a stored sign box is added during the talk.
The stored box is FORCED here (labelled): its only effect on Bub-ulb's script is that when it finishes closing it writes
true to the shared message flag D_802DB264, so a close on frame c is a RAM write of 1 to 0x802DB264 on frame c
(the same thing seed_demo_video.py / seed_bubulb_brute.py did).  Ordering (iii), the sign script still alive during
the talk, is forced by writing the sign collider into gCollisionStatus.curInspect on frame T: update_triggers then
starts the real EVS_OnInspect_StreetSign script mid-talk (only possible while Mario is IDLE, i.e. after the got-item
popup).  Every frame is logged with seed_lzs_text_lib.watch().

usage:
  seed_lzs_text_talk.py brute WHO [PERIODS]   e.g. brute bombette 16 (rerun only A every 16 frames)
  seed_lzs_text_talk.py timeline VARIANT [goombario|bombette]   VARIANT = base | box0087 | box:c1[,c2] | sign:T[,c]
  seed_lzs_text_talk.py brute [goombario|bombette]
  seed_lzs_text_talk.py mkbombette        (replays the LZS route from mac02_e3_bombette.st)"""
import sys, json, os, itertools
from seed_lzs_text_lib import *

e = Emu('pm-jp.z64', '/dev/shm/pmbot/lztext%d' % os.getpid())
for i in range(5): e.step(0, 0, 0, 2)
STATES = dict(goombario='/dev/shm/seedstates/lzs_talk_ready.st', bombette='/dev/shm/seedstates/lzs_talk_ready_bombette.st')
os.makedirs('/dev/shm/seedruns', exist_ok=True)


def run(state, a_per=8, a_phase=0, closes=(), sign_T=None, close_on_0087=False, nframes=None, keep_log=False):
    """frame 0 = the talk A.  closes: frames on which a stored box finishes closing (D_802DB264 <- 1, forced).
    sign_T: frame on which curInspect <- sign collider (forced ordering iii).  Returns events + optional log."""
    if nframes is None: nframes = 330 if a_per < 16 else 600     # A every 16 frames: the talk lasts past 330
    e.load(state)
    ev, log, prev = {}, [], None
    done0087 = False
    for f in range(nframes):
        s0 = watch(e)
        if f in closes: e.w32(MSG_CLOSED, 1)
        if close_on_0087 and not done0087 and any(p[1] == '0x40087' for p in s0['pr']):
            e.w32(MSG_CLOSED, 1); done0087 = True; ev.setdefault('close0087', f)
        if sign_T is not None and f == sign_T: e.w16(COLLISION + 0x0A, SIGN_COLLIDER)
        talking = s0['enc'] == 4 and not s0['flag']
        b = A if f == 0 or (f >= a_phase and (f - a_phase) % a_per == 0 and talking) else 0
        e.step(b, 0, 0, 2)
        s = watch(e); s['f'] = f; s['b'] = b; s['closed_flag'] = e.u32(MSG_CLOSED)
        if keep_log: log.append(s)
        for k, c in (('talk', s['enc'] == 4), ('paused', s['ex_st'] is not None and s['ex_st'] & 2),
                     ('idle', s['act'] == 0 and s['enc'] == 4), ('seed', s['seeds'] >= 1), ('flag', s['flag'] == 1),
                     ('talk_end', s['enc'] == 2 and 'talk' in ev), ('sign_script', s['sign'] is not None),
                     ('unpaused', 'paused' in ev and s['ex_st'] is not None and not s['ex_st'] & 2),
                     ('fire', s['changing'] or s['mode'] != 4), ('mode5', s['mode'] == 5)):
            if c and k not in ev: ev[k] = f
        if prev is not None:
            if s['paused'] != prev['paused']: ev.setdefault('pause_changes', []).append((f, prev['paused'], s['paused']))
            if s['freeze'] != prev['freeze']: ev.setdefault('freeze_changes', []).append((f, prev['freeze'], s['freeze']))
            if s['cnt'] != prev['cnt']: ev.setdefault('cnt_changes', []).append((f, prev['cnt'], s['cnt']))
        prev = s
        if 'fire' in ev and f > ev['fire'] + 2: break
    s = watch(e)
    bad = ('fire' in ev and ('flag' not in ev or ev['fire'] < ev['flag']) and 'seed' in ev and ev['seed'] <= ev['fire']) or \
          ('unpaused' in ev and ('flag' not in ev or ev['unpaused'] < ev['flag']) and 'seed' in ev and ev['seed'] <= ev['unpaused']) or \
          ('talk_end' in ev and ('flag' not in ev or ev['talk_end'] < ev['flag']))
    return dict(ev=ev, bad=bool(bad), end=dict(flag=s['flag'], seeds=s['seeds'], mode=s['mode'])), log


def short(s):
    ex = s['ex_st']
    return ('f%03d %-2s act=%-2d enc=%d cnt=%d dis=%d exit=%s sign=%s freeze=%d paused=%d D_802DB264=%d seeds=%d flag=%d '
            'mode=%d chg=%d boxes=%s' % (s['f'], 'A' if s['b'] else '', s['act'], s['enc'], s['cnt'], s['dis'],
                                         'none' if ex is None else ('PAUSED' if ex & 2 else 'live') + '(%#x)' % ex,
                                         s['sign'], s['freeze'], s['paused'], s['closed_flag'], s['seeds'], s['flag'],
                                         s['mode'], s['changing'], ','.join(p[1] for p in s['pr']) or '-'))


mode = sys.argv[1]
if mode == 'mkbombette':
    R = json.load(open('data/seed_lzs_route.json'))
    e.load('/dev/shm/seedstates/mac02_e3_bombette.st')
    for b, x, y in R['inputs']: e.step(b, x, y, 2)
    s = watch(e); print({k: s[k] for k in ('x', 'z', 'act', 'exit')})
    assert s['exit'] and s['act'] == 10
    e.save(STATES['bombette'])

if mode == 'timeline':
    var = sys.argv[2]; who = sys.argv[3] if len(sys.argv) > 3 else 'goombario'
    kw = {}
    if var == 'box0087': kw['close_on_0087'] = True
    elif var.startswith('box:'): kw['closes'] = tuple(int(x) for x in var[4:].split(','))
    elif var.startswith('sign:'):
        a = [int(x) for x in var[5:].split(',')]; kw['sign_T'] = a[0]; kw['closes'] = tuple(a[1:])
    r, log = run(STATES[who], keep_log=True, **kw)
    last = None
    for s in log:   # print frames where anything relevant changed
        key = (s['act'], s['enc'], s['cnt'], s['ex_st'], s['sign'], s['freeze'], s['paused'], s['closed_flag'],
               s['seeds'], s['flag'], s['mode'], s['changing'], tuple(p[1] for p in s['pr']))
        if key != last: print(short(s))
        last = key
    print(json.dumps(r['ev']), 'BAD' if r['bad'] else 'ok', r['end'])
    json.dump(dict(variant=var, who=who, result=r, log=log), open('/dev/shm/seedruns/lzs_text_%s_%s.json' % (var.replace(':', '_').replace(',', '_'), who), 'w'), default=str)

if mode == 'brute':
    who = sys.argv[2] if len(sys.argv) > 2 else 'goombario'
    PERS = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None   # optional subset of A periods
    st = STATES[who]
    n = bad = 0; hits = []; stats = {}

    def rec(tag, r):
        global n, bad
        n += 1
        k = ('fire_f%s' % (r['ev'].get('fire', '-') if False else ''), r['end']['flag'], r['end']['seeds'])
        stats[k] = stats.get(k, 0) + 1
        if r['bad']:
            bad += 1; hits.append((tag, r)); print('BAD', tag, r, flush=True)
    for per in [p for p in (4, 6, 8, 12, 16) if not PERS or p in PERS]:
        for ph in range(0, per, max(1, per // 4)):
            rec(('plain', per, ph), run(st, per, ph)[0])
            for c in range(1, 260):                       # one stored-box close on every frame
                rec(('box', per, ph, c), run(st, per, ph, closes=(c,))[0])
        print(who, 'per', per, 'runs', n, 'bad', bad, flush=True)
    for per in [p for p in (6, 8, 12) if not PERS or p in PERS]:
        for c1 in range(1, 260, 6):                      # two stored boxes (two closes)
            for c2 in range(c1 + 3, 260, 9):
                rec(('box2', per, c1, c2), run(st, per, 0, closes=(c1, c2))[0])
        print(who, 'two-box per', per, 'runs', n, 'bad', bad, flush=True)
    for per in [p for p in (4, 6, 8, 12, 16) if not PERS or p in PERS]:   # (iii) sign script alive mid-talk
        for T in range(150, 245):
            rec(('sign', per, T), run(st, per, 0, sign_T=T)[0])
            for c in (T + 1, T + 3, T + 8):
                rec(('sign+box', per, T, c), run(st, per, 0, sign_T=T, closes=(c,))[0])
        print(who, 'sign per', per, 'runs', n, 'bad', bad, flush=True)
    print(who, 'TOTAL runs', n, 'bad', bad, 'end states (flag, seeds):', {str(k[1:]): v for k, v in stats.items()})
    json.dump(dict(who=who, runs=n, bad=bad, hits=hits, stats={str(k): v for k, v in stats.items()}),
              open('/dev/shm/seedruns/lzs_text_brute_%s%s.json' % (who, '_' + sys.argv[3] if PERS else ''), 'w'), default=str)
