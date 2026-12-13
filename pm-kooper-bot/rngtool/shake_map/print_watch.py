"""Read the text printing from the capture (no input display needed): per frame the dark-pixel count (ink) inside the speech
bubble box. A frame shows the printing of the previous tick. Normal printing adds about one glyph a tick; several glyphs at
once mean print-quickly was on (B held, or a new A press: quickprint.py); the ink falling (the page scrolling away / the box
closing) shows that a waiting page was advanced 2 ticks before.
events(frames) -> list of (tick, 'fast') and (tick, 'advance'); to_inputs(events) -> the quickprint input set.
usage: print_watch.py CAPDIR F0 F1 X0,Y0,X1,Y1 [GLYPH_INK=270]"""
import sys, json
import numpy as np
from PIL import Image


def ink_series(D, F0, F1, box, thr=110):
    """per frame: (ink = dark pixels in the box, open = the box is mostly bubble-bright)"""
    X0, Y0, X1, Y1 = box; out = {}
    for k in range(F0, F1 + 1):
        im = np.asarray(Image.open('%s/c%03d.png' % (D, k)).convert('L'))[Y0:Y1, X0:X1]
        out[k] = (int((im < thr).sum()), bool((im > 180).mean() > 0.6))
    return out


def events(ink, glyph=270):
    """(tick, 'fast'): printing quick from that tick; (tick, 'advance'): a waiting page advanced on that tick"""
    ks = sorted(ink); ev = []; fast_prev = False; falling = False
    for i, b in enumerate(ks[1:], 1):
        a = ks[i - 1]; (ia, oa), (ib, ob) = ink[a], ink[b]
        if oa and not ob: ev.append((b - 1, 'advance')); fast_prev = False; continue   # the bubble closes
        if not ob: continue
        if ob and not oa:                                   # a page opens: quick from its first tick if it fills fast
            nx = [ink[c][0] for c in ks[i:i + 3] if ink[c][1]]
            fast = len(nx) >= 2 and nx[1] - nx[0] > 2.5 * glyph
            if fast: ev.append((b - 1, 'fast'))
            fast_prev = fast; falling = False; continue
        d = ib - ia
        fast = d > 2.5 * glyph
        if fast and not fast_prev: ev.append((b - 1, 'fast'))       # frame b shows tick b-1's printing
        fast_prev = fast
        if d < -2 * glyph and not falling: ev.append((b - 2, 'advance')); falling = True; fast_prev = False
        if d >= 0: falling = False
    return sorted(set(ev))


def to_inputs(ev):
    """an advance followed within 12 ticks by fast printing with no fast event of its own before = B held; else an A press"""
    P = {}
    for i, (t, k) in enumerate(ev):
        if k == 'fast': P.setdefault(t, (True, True, False))
        else:
            nxt = ev[i + 1] if i + 1 < len(ev) else None
            P[t] = (False, False, True) if (nxt and nxt[1] == 'fast' and nxt[0] - t <= 12) else (True, True, False)
    return P


if __name__ == '__main__':
    D, F0, F1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); box = [int(v) for v in sys.argv[4].split(',')]
    g = float(sys.argv[5]) if len(sys.argv) > 5 else 270
    ink = ink_series(D, F0, F1, box); ev = events(ink, g)
    print(json.dumps(dict(events=ev, inputs={str(k): v for k, v in to_inputs(ev).items()})))


def scroll_seen(D, ev, box, PX=3.0):
    """after each advance: the text's upward offset per tick (game px) while the old text is still readable (NCC > 0.8):
    frame k shows the scroll position after tick k-1. A plain scroll moves 6 px a tick, a quick one 12."""
    X0, Y0, X1, Y1 = box; out = {}
    L = lambda k: np.asarray(Image.open('%s/c%03d.png' % (D, k)).convert('L')).astype(float)

    def ncc(a, b):
        a = a - a.mean(); b = b - b.mean(); d = np.sqrt((a * a).sum() * (b * b).sum()); return (a * b).sum() / d if d else 0
    for a, k in ev:
        if k != 'advance': continue
        try: ref = L(a)[Y0:Y1, X0:X1]
        except FileNotFoundError: continue
        seen = {}
        for f in range(a + 1, a + 7):
            try: im = L(f)
            except FileNotFoundError: break
            v, dy = max((ncc(ref, im[Y0 - dy:Y1 - dy, X0:X1]), dy) for dy in range(0, min(90, Y0)))
            if v < 0.8: break
            seen[f - 1] = round(dy / PX)
        out[a] = seen
    return out


def refine(P, ev, mb, start, scroll=None):
    """the scroll between two pages hides whether print-quickly was set during it (an A press mid-scroll, or B held): try
    the choices for each advance that is followed by fast printing and keep the one whose simulated printing turns fast on
    the tick the capture saw. mb: message bytes, start: its first printing tick."""
    from quickprint import sim
    P = dict(P)
    for i, (a, k) in enumerate(ev):
        if k != 'advance' or i + 1 >= len(ev) or ev[i + 1][1] != 'fast' or ev[i + 1][0] - a > 12: continue
        want = ev[i + 1][0]
        opts = [{a: (False, False, True)}, {a: (True, True, False)}] + [{a: (True, True, False), a + j: (True, True, False)} for j in range(1, 9)]
        for o in opts:
            Q = {t: v for t, v in P.items() if not (a <= t <= want)}; Q.update(o); Q[want] = P.get(want, (True, True, False))
            out = sim(mb, start, lambda t: Q.get(t, (False, False, False)), 600)
            ft = next((t for t in sorted(out) if t > a and out[t]['print'] > 1), None)
            sc = (scroll or {}).get(a, {})
            sc_ok = all(t in out and out[t]['cur'] - out[a]['cur'] == v for t, v in sc.items())
            if ft == want and sc_ok:
                if o is not opts[0] and want in Q and want not in o: del Q[want]       # the mid-scroll press already makes it fast
                P = Q; break
    return P
