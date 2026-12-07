#!/usr/bin/env python3
"""Ground-truth summary of emulator end-to-end fights (fb2_route/fb14_e2e.py with FULL=1 LIVE=1 TRUTH=1).

Each fight directory holds report.json (per turn: the plan, the confirm pressed, Bowser's outcome, miss at -1/0/+1),
truth.json (the true seed before every global step) and live_res.json (every page event, with the page's own truth
diagnostics: fb14TruthLock / fb14TruthPlan / fb14TruthLost for phase 2 T1-T4, fb2Truth for T6/T7).

Per fight and turn it prints: the read (lock or not, seconds after the trigger), the plan (chance, window), whether the
true state was among the page's states at the plan and its weight share, the press and Bowser's outcome, and what a
press one frame early / late would have done. Then counts across fights.

Usage: python3 e2e_truth_report.py FIGHT_DIR [FIGHT_DIR ...] [--json out.json]"""
import json, os, sys

def load(p):
    try: return json.load(open(p))
    except Exception: return None

def fight(d):
    rep = load(os.path.join(d, 'report.json')); live = load(os.path.join(d, 'live_res.json')) or {}
    if not rep: return None
    ev = live.get('events', [])
    tplans = [e for e in ev if e.get('ev') == 'fb14TruthPlan']
    tlost = [e for e in ev if e.get('ev') == 'fb14TruthLost']
    f2 = [e for e in ev if e.get('ev') == 'fb2Truth']
    out = dict(seed=rep.get('seed'), won=rep.get('won'), errors=live.get('errors') or [], turns=[])
    for t in rep['turns']:
        n = t['turn']; run = t.get('runner') or {}; sk = t.get('skip') or {}
        info = sk.get('info', {}) if sk else {}
        p = run.get('p', info.get('pp'))
        tp = [e for e in tplans if e.get('turn') == n]
        last = tp[-1] if tp else None
        row = dict(turn=n, planned=bool(run.get('planned') or info.get('planned')), p=None if p is None else round(p, 3),
                   lock_s=run.get('lock_s'), plan_s=run.get('plan_s', info.get('plan_s')), blind=t.get('blind'),
                   hit=not t.get('miss'), m1=not t.get('miss_m1'), p1=not t.get('miss_p1'), hp=t['outcome'].get('hp'),
                   down=t['outcome'].get('down'), jitter=(run.get('jitter') if run else info.get('jitter') if info else None) if (run or info) else None)
        if last:
            row['true_in_plan'] = last.get('nS', 0) > 0; row['true_n'] = last.get('nS'); row['plan_pp'] = last.get('pp')
            if row['p'] is None: row['p'] = last.get('pp')
        out['turns'].append(row)
    out['lost'] = [dict(at=e.get('at'), first=e.get('first')) for e in tlost]
    sets = [e for e in f2 if str(e.get('at', '')).startswith('planT7')]
    if sets: out['t7_true_share'] = sets[-1].get('trueShare')
    return out

def main(a):
    js = None
    if '--json' in a: i = a.index('--json'); js = a[i + 1]; a = a[:i] + a[i + 2:]
    R = [x for x in (fight(d) for d in a) if x]
    C = dict(fights=len(R), won=0, hits=0, turns=0, unplanned=0, true_missing=0, errors=0, lost=0, edge_hits=0)
    for f in R:
        print('== %s  won T%s  errors %d' % (f['seed'], f['won'], len(f['errors'])))
        C['won'] += 1 if f['won'] else 0; C['errors'] += len(f['errors']); C['lost'] += len(f['lost'])
        for t in f['turns']:
            if t['turn'] == 5: continue          # T5 is the Peach Beam turn (Bowser's hit is the route)
            C['turns'] += 1; C['hits'] += t['hit']; C['unplanned'] += (not t['planned']) and not t['blind']
            if t.get('true_in_plan') is False: C['true_missing'] += 1
            if t['hit'] and (not t['m1'] or not t['p1']): C['edge_hits'] += 1
            print('  T%d %s p=%s j=%s lock %ss plan %ss true:%s  %s  (-1:%s +1:%s)' % (
                t['turn'], 'planned' if t['planned'] else ('blind' if t['blind'] else 'NO PLAN'), t['p'], t.get('jitter'), t['lock_s'],
                t['plan_s'], t.get('true_in_plan', '-'), 'HIT' if t['hit'] else 'ok', 'hit' if t['m1'] else 'ok', 'hit' if t['p1'] else 'ok'))
        for l in f['lost']: print('  true state lost at', l)
    print('== totals', json.dumps(C))
    if js: json.dump(dict(fights=R, totals=C), open(js, 'w'), indent=1)

if __name__ == '__main__': main(sys.argv[1:])
