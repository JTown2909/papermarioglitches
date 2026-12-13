"""Message printer simulator (JP msg.c: update_message's PRINTING / WAITING / SCROLLING states and
msg_copy_to_print_buffer), so a carry knows, tick by tick, how many glyphs print (one speech blip, rand_int(15), each)
and how many shaking glyphs are on screen, whatever the runner does with A and B ("print quickly": a new A press or B held
while printing or scrolling prints 12 glyphs a tick from then on; A held prints 6; pauses still end a chunk).
Message bytes come from the JP ROM (archive 0x1D40000).
sim(msg_bytes, start, inp, T): start = the first printing tick (the first chunk prints on it), inp(t) -> (a_pressed, a_held,
b_held) for tick t, T = ticks to simulate. Returns per tick dict(print=glyphs printed, shake=shaking glyphs printed so
far (the render at the start of the next tick draws 2 each), ws=window state after the tick)."""
import os
ROM_MSG = 0x1D40000


def msg_bytes(rom, msgid):
    sec, idx = msgid >> 16, msgid & 0xFFFF
    so = int.from_bytes(rom[ROM_MSG + 4 * sec:ROM_MSG + 4 * sec + 4], 'big')
    o = int.from_bytes(rom[ROM_MSG + so + 4 * idx:ROM_MSG + so + 4 * idx + 4], 'big')
    b = rom[ROM_MSG + o:ROM_MSG + o + 4000]
    return b[:b.index(0xFD) + 1]


FUNC_ARGS = {0x00: 1, 0x01: 1, 0x02: 1, 0x05: 1, 0x0B: 1, 0x0C: 1, 0x0D: 2, 0x0F: 2, 0x10: 2, 0x11: 1, 0x12: 1, 0x13: 1,
             0x14: 1, 0x15: 1, 0x16: 3, 0x17: 2, 0x18: 7, 0x19: 1, 0x1A: 3, 0x1B: 2, 0x1C: 1, 0x1D: 1, 0x1E: 1, 0x1F: 1,
             0x20: 1, 0x21: 1, 0x28: 1, 0x29: 1, 0x2A: 1, 0x2C: 8, 0x2E: 1, 0x2F: 1}
FX_ARG = {0x03: 1, 0x05: 1, 0x07: 1}
WAITING, PRINTING, SCROLLING, DONE = 5, 4, 6, 0


class Printer:
    def __init__(self, b, line_y=16):
        self.b = b; self.p = 0; self.ws = PRINTING; self.quick = False; self.f4 = False
        self.delay = 0; self.pdt = 1; self.cpc = 1; self.lc = 0; self.cur = 0; self.nxt = 0; self.line_y = line_y
        self.shake = False; self.nshake = 0; self.size = 1

    def copy(self, arg1):
        b = self.b; n = 0; df = 0
        while True:
            c = b[self.p]; self.p += 1
            if c == 0xF0: self.lc += self.size
            elif c == 0xF1:
                self.ws = WAITING; df |= 1; self.quick = False
            elif c == 0xF2:
                self.delay = b[self.p]; self.p += 1; df |= 1
            elif c in (0xF3, 0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9): pass
            elif c == 0xFA: arg1 -= 1
            elif c == 0xFB:
                if self.lc:
                    self.ws = SCROLLING; self.nxt = self.cur + self.line_y * self.lc; df |= 1
                self.lc = 0
            elif c == 0xFC:
                st = b[self.p]; self.p += 1
                if st in (5, 0x0C): self.p += 4
                elif st in (8, 9): self.p += 1
            elif c == 0xFD:
                self.ws = DONE; break
            elif c == 0xFF:
                f = b[self.p]; self.p += 1
                if f == 0x26:
                    fx = b[self.p]; self.p += 1
                    if fx == 0: self.shake = True
                    self.p += FX_ARG.get(fx, 0)
                elif f == 0x27:
                    fx = b[self.p]; self.p += 1
                    if fx == 0: self.shake = False
                elif f == 0x09: df |= 2
                elif f == 0x0A: df &= ~2
                elif f == 0x0F: self.pdt, self.cpc = b[self.p], b[self.p + 1]; self.p += 2
                elif f == 0x0D: self.size = 1; self.p += 2
                elif f == 0x0E: self.size = 1
                elif f == 0x24: pass
                elif f == 0x25: pass
                else: self.p += FUNC_ARGS.get(f, 0)
            else:
                arg1 -= 1; n += 1
                if self.shake: self.nshake += 1
            if not (df & 6) and arg1 <= 0:
                df |= 1; self.delay = self.pdt
            if not (df & 1): continue
            break
        return n

    def tick(self, a_pr, a_held, b_held):
        cond = False
        if self.ws == WAITING:
            if a_pr or b_held:
                self.ws = PRINTING; self.delay = 0; self.f4 = True
                if a_pr: cond = True
                elif self.b[self.p] != 0xFD: self.quick = True
        if self.f4 and not a_held: self.f4 = False
        n = 0
        if self.ws == PRINTING:
            if (a_pr or b_held) and not cond: self.quick = True
            k = self.cpc
            if self.quick: k = 12; self.delay = 0
            elif not self.f4 and a_held: k = 6; self.delay = 0
            if self.delay == 0:
                n = self.copy(k)
            else:
                self.delay -= 1
                if self.delay == 0: n = self.copy(k)
        elif self.ws == SCROLLING:
            if a_pr or b_held: self.quick = True
            self.cur += 6
            if self.quick or (not self.f4 and a_held): self.cur += 6
            if self.cur >= self.nxt:
                self.ws = PRINTING; self.cur = self.nxt; self.f4 = True
                self.delay = 0 if self.b[self.p] == 0xF1 else 5
        return n


def sim(b, start, inp, T, line_y=16):
    pr = Printer(b, line_y); out = {}
    for t in range(start, start + T):
        ap, ah, bh = inp(t)
        n = pr.tick(ap, ah, bh)          # the window opens straight into PRINTING with delay 0 (an A on that tick prints quickly)
        out[t] = dict(print=n, shake=pr.nshake, ws=pr.ws, quick=pr.quick, held6=(not pr.quick and n == 6), cur=pr.cur)
        if pr.ws == DONE: break
    return out


def observable_inputs(out):
    """what the capture can tell: the ticks a page starts printing quickly (12 glyphs a tick from there: a new A press or B
    held), the ticks printing runs at 6 (A held) and the ticks a waiting page is advanced (the box moves on). Returns the
    minimal press set (dict tick -> (a_pressed, a_held, b_held)) that reproduces the same printing."""
    P = {}; ts = sorted(out)
    for i, t in enumerate(ts):
        prev = out[ts[i - 1]] if i else None
        fast = out[t]['quick'] or (out[t]['print'] > 1 and not out[t]['held6'])     # several glyphs appear on one tick
        if fast and not (prev and prev['quick']): P[t] = (True, True, False)
        if prev and prev['ws'] == WAITING and out[t]['ws'] != WAITING:
            P[t] = (False, False, True) if out[t]['quick'] else (True, True, False)   # B held skips on quickly; an A press does not
        if out[t]['held6']: P[t] = (False, True, False)
    return P
