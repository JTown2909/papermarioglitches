"""Lag test for the Final Bowser T6 window: force the game's own "skip this frame's drawing" path and see whether any
random draw, effect, heap call or the Close Call timing changes.

gfxRetrace_Callback (main.c) runs step_game_loop() every second retrace and then draws only `if (gfxTaskNum < 3)`
(gfx_task_background + gfx_draw_frame), i.e. a console whose RDP is behind runs the frame's logic but skips its render
path. The emulator (HLE RSP, no RDP backlog) never takes that branch. JP code: 0x80026118 slti v0,s0,3 /
0x8002611C beq v0,zero,+5 (skip). DIAGNOSTIC code patch (test only): 0x80026118 jumps to a
small code cave in unused expansion RAM (0x807F0100) that skips the drawing while a budget byte (0x807F0000) is
nonzero, decrementing it, and otherwise runs the original gfxTaskNum < 3 test. Python sets the budget to 1 before a
frame it wants undrawn. (Skipping drawing for a whole step hangs the harness: its step waits for the core's frame
callback, which an undrawn frame does not give, so a step over a skipped frame runs on into the next drawn one; game
frames are counted by the per-frame `step` draw instead.) The cached interpreter only re-reads code after a savestate
load, so the patch is written, saved, stepped and reloaded once at the state load (the stepped frame is discarded).
A breakpoint on gfx_draw_frame (0x80026AD4) counts the frames that were drawn.

Variants as fbheap_trace.py plus  skip: [g0, g1, every]  (game frames counted from the state load).
Run from /tmp/claude-0/pm/bot1:
  M64P_DBG=1 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_skip.py VARIANTS.json OUT.json"""
import sys, os, json
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbheap_trace as T

SLTI_AT = 0x80026118
GFX_DRAW = 0x80026AD4
BUDGET = 0x807F0000        # expansion-RAM byte (zero and unused in these states): frames left to skip
CAVE = 0x807F0100
TMP = '/dev/shm/pmbot/fbh/skip_%d.st' % os.getpid()


def J(t): return 0x08000000 | ((t >> 2) & 0x3FFFFFF)


# skip drawing while BUDGET > 0 (consuming one per game frame), else the game's own gfxTaskNum < 3 test
CAVE_CODE = [0x3C01807F,            # lui   at, 0x807F
             0x90220000,            # lbu   v0, 0(at)
             0x10400005,            # beq   v0, zero, +5  (-> slti)
             0,
             0x2442FFFF,            # addiu v0, v0, -1
             0xA0220000,            # sb    v0, 0(at)
             J(0x80026134), 0,      # j     skip-draw exit
             0x2A020003,            # slti  v0, s0, 3     (the original test)
             0x14400003,            # bne   v0, zero, +3  (-> draw)
             0,
             J(0x80026134), 0,      # j     skip-draw exit
             J(0x80026124), 0]      # j     draw path (jal gfx_task_background; delay slot sh zero,0(v1))


class SRun(T.TRun):
    pattern = None          # function(game_frame_index_from_load) -> skip this frame?

    def load(self, st):
        first = not self.bps
        T.TRun.load(self, st)
        e = self.e
        if first: e.bp_add(GFX_DRAW)
        assert e.u32(SLTI_AT) == 0x2A020003 and e.u32(BUDGET) == 0
        for i, w in enumerate(CAVE_CODE): e.w32(CAVE + 4 * i, w)   # DIAGNOSTIC code patch (lag test only)
        e.w32(SLTI_AT, J(CAVE)); e.w32(SLTI_AT + 4, 0)
        e.save(TMP); e.step(0, 0, 0, 2); e.load(TMP); e.dbg_events()  # reload so the cached interpreter sees the code
        os.remove(TMP)
        self.drawn = []; self.gframes = []; self.extra = {}; self.g = 0

    def step(self, b=0, y=0):
        e = self.e
        sk = bool(self.pattern and self.pattern(self.g))
        e.w8(BUDGET, 1 if sk else 0)
        n0 = self.extra.get(GFX_DRAW, 0)
        T.TRun.step(self, b, y)
        r = self.rows[-1]; ng = sum(1 for nm, mx in r['d'] if nm == 'step')
        r['g'] = self.g; r['ng'] = ng; r['skipped'] = int(sk); r['drawn'] = self.extra.get(GFX_DRAW, 0) - n0
        self.g += ng
        self.drawn.append(r['drawn']); self.gframes.append(ng)
        e.w8(BUDGET, 0)


def pattern(spec):
    """spec [f0, f1, every]: skip the drawing of game frames f0 <= g < f1 with (g - f0) % every == 0"""
    if not spec: return None
    f0, f1, ev = spec
    return lambda g: f0 <= g < f1 and (g - f0) % ev == 0


if __name__ == '__main__':
    vs = json.load(open(sys.argv[1])); outp = sys.argv[2]
    r = SRun(); res = []; base = {}
    for v in vs:
        r.pattern = pattern(v.get('skip'))
        o = T.play(r, v)
        res.append(o)
        rows = r.rows; M = o['M']
        # the draws per game frame (each frame's list ends with its `step` draw), from the Charge confirm row on
        gs = []; cur = []
        for x in rows[M:]:
            for nm, mx in x['d']:
                cur.append((nm, mx))
                if nm == 'step': gs.append(cur); cur = []
        o['gseq'] = gs
        g_ai = next((i for i, fr in enumerate(gs) if any(nm == 'evt' for nm, mx in fr)), None)
        g_cc = next((i for i, fr in enumerate(gs) if any(nm == 'cc' for nm, mx in fr)), None)
        o['g_ai'], o['g_cc'] = g_ai, g_cc
        o['g_ai_to_cc'] = None if None in (g_ai, g_cc) else g_cc - g_ai
        o['g_nwin'] = sum(len(fr) for fr in gs[g_ai:g_cc + 1]) if None not in (g_ai, g_cc) else None
        o['undrawn'] = sum(x['skipped'] for x in rows); o['multi'] = sum(1 for x in rows if x['ng'] != 1)
        o['rows_g'] = [dict(f=x['f'] - M, g=x['g'], ng=x['ng'], skipped=x['skipped'], drawn=x['drawn']) for x in rows[M:]]
        bk = (v.get('state'), v.get('seed'))
        if not v.get('skip'): base[bk] = o
        b0 = base.get(bk)
        o['same_as_first'] = (gs[:g_cc + 1] == b0['gseq'][:b0['g_cc'] + 1]) if (b0 is not None and b0 is not o and g_cc is not None and b0.get('g_cc') is not None) else None
        print(json.dumps(v), 'undrawn %d | game frames: AI %s CC %s ai->cc %s draws in window %s | identical to the first variant (same state/seed) up to CC: %s | hp %d->%d heapcalls %s mismatch %s' % (
            o['undrawn'], g_ai, g_cc, o['g_ai_to_cc'], o['g_nwin'], o['same_as_first'], o['hp6'], o['hp_end'], o['nheap'], o['bad']), flush=True)
    json.dump(res, open(outp, 'w'))
    if os.path.exists(TMP): os.remove(TMP)
