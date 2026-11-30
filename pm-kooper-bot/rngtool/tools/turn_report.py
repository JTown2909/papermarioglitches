"""Per-turn report of a Time Out Timer session log: for every lever turn, the result, the plan's claimed chance at the press, how long the
runner waited (from the turn's Charge burst / previous confirm to the press; and from the first plan to the press), the page's press reading
(and whether it was flagged uncertain), the lock time, and the page's stalls (long tasks) during the turn.
usage: python3 tools/turn_report.py LOG.json [--md]"""
import json, sys

def load(p):
    d = json.load(open(p)); return d, d['events']

def report(path, md=False):
    d, ev = load(path); rows = []
    trig = [e['t'] for e in ev if e['ev'] == 'chargeTrigger']
    lt = [e for e in ev if e['ev'] == 'longTask']
    def stalls(a, b):
        L = [e['ms'] for e in lt if a <= e['t'] <= b]; return (len(L), max(L) if L else 0)
    def last(name, before, cond=lambda e: True, within=40000):
        c = [e for e in ev if e['ev'] == name and before - within < e['t'] < before and cond(e)]; return c[-1] if c else None
    def first(name, after, cond=lambda e: True, within=40000):
        c = [e for e in ev if e['ev'] == name and after < e['t'] < after + within and cond(e)]; return c[0] if c else None
    prev = 0
    for e in ev:
        lab = None
        if e['ev'] == 'press':
            lab = {'dup3': 'Duplighosts', 'timeout': 'Hallway T2 Time Out', 'hwpb4': 'Hallway T3 Power Bounce', 'fb2': 'Final Bowser T7/T8 Power Bounce',
                   'jrpb5p': 'Jr. Troopa Power Bounce'}.get(e.get('prof'), None)
            if e.get('prof', '').startswith('jrcc'): lab = 'Jr. Troopa Close Call k%s' % e.get('k')
            if lab is None: lab = e.get('prof')
            pl = last('plan', e['t']); claim = pl['mix'].get('p') if pl else None; tMade = pl['t'] if pl else None
            err, unc = e.get('err'), None
        elif e['ev'] == 'fbP1Press':
            lab = 'Phase 1 T2 Power Bounce'; pl = last('fbP1Plan', e['t']); claim = pl.get('p5') if pl else None; tMade = pl['t'] if pl else None; err = e.get('err')
        elif e['ev'] == 'fb14Confirm':
            lab = 'Phase 2 T%d%s' % (e['turn'], ' skip' if e.get('lever') == 'skip' else ' Do Nothing'); pl = last('fb14Plan', e['t'], lambda x: x.get('turn') == e['turn'])
            claim = pl.get('p') if pl else None; tMade = pl['t'] if pl else None; err = e.get('errBeep', e.get('err'))
        elif e['ev'] == 'fb2Confirm':
            lab = 'Phase 2 T6/T7 Do Nothing'; pl = last('fb2PlanP', e['t']); claim = pl.get('p') if pl else None; tMade = pl['t'] if pl else None; err = e.get('err')
        if not lab: continue
        t = e['t']; tr = [x for x in trig if x < t and t - x < 30000]; t0 = tr[-1] if tr else max(prev, t - 30000)
        unc = bool(last('pressReadUncertain', t + 400, within=1500))
        plans = len([x for x in ev if x['ev'] in ('plan', 'fb14Plan', 'fb2PlanP', 'fbP1Plan') and t0 <= x['t'] < t])
        lock = first('fb14Lock', t0, within=t - t0) or first('chargeLock', t0, within=t - t0) or first('fb2Lock', t0, within=t - t0) or first('fbP1Read', t0, within=t - t0)
        res = None
        if 'Phase 2 T' in lab and 'T6' not in lab:
            tn = e.get('turn'); o = first('fb14Missed', t, lambda x: x.get('turn') == tn, 30000) or first('fb14Hit', t, lambda x: x.get('turn') == tn, 30000)
            res = None if not o else ('dodged' if o['ev'] == 'fb14Missed' else 'HIT')
        elif 'T6/T7' in lab:
            o = first('fb2Dodged', t, within=12000) or first('fb2HitSeen', t, within=12000); res = None if not o else ('dodged' if o['ev'] == 'fb2Dodged' else 'HIT')
        elif lab.startswith('Jr. Troopa Close Call'):
            o = first('jrOutcome', t, within=30000); res = None if not o else ('dodged' if o.get('dodge') else 'HIT')
        st = stalls(t0, t)
        rows.append(dict(turn=lab, result=res or '?', claim=None if claim is None else round(100 * claim), wait=round((t - t0) / 1000, 1),
                         plan_to_press=None if tMade is None else round((t - tMade) / 1000, 1), lock_s=None if not lock else round((lock['t'] - t0) / 1000, 1),
                         plans=plans, read=None if err is None else round(err, 2), uncertain=unc, stalls=st[0], worst_ms=st[1]))
        prev = t
    return d, rows

if __name__ == '__main__':
    d, rows = report(sys.argv[1]); md = '--md' in sys.argv
    hdr = ['turn', 'result', 'claim', 'wait', 'plan_to_press', 'lock_s', 'plans', 'read', 'uncertain', 'stalls', 'worst_ms']
    print('page', d.get('page'), 'saved', d.get('saved'))
    if md: print('| ' + ' | '.join(hdr) + ' |'); print('|' + '---|' * len(hdr))
    for r in rows: print(('| ' + ' | '.join(str(r[k]) for k in hdr) + ' |') if md else '  '.join('%s=%s' % (k, r[k]) for k in hdr))
