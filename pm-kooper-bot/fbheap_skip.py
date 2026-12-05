"""Lag test for the Final Bowser T6 window: force the game's own "skip this frame's drawing" path and see whether any
random draw, effect, heap call or the Close Call timing changes.

gfxRetrace_Callback (main.c) runs step_game_loop() every second retrace and then draws only `if (gfxTaskNum < 3)`
(gfx_task_background + gfx_draw_frame), i.e. a console whose RDP is behind runs the frame's logic but skips its render
path. The emulator (HLE RSP, no RDP backlog) never takes that branch. JP code: 0x80026118 slti v0,s0,3 /
0x8002611C beq v0,zero,+5 (skip). DIAGNOSTIC code patch (test only): for frames [f0, f1) 0x8002611C becomes
beq zero,zero,+5 (drawing always skipped). The cached interpreter only re-reads code after a savestate load, so the
patch (and the restore at f1) is applied as: write, save, step, load (the stepped frame is discarded).
A breakpoint on gfx_draw_frame (0x80026AD4) counts the frames that were drawn, to confirm the skip took effect.

Variants as fbheap_trace.py plus  skip: [f0, f1]  (frames counted from the state load).
Run from /tmp/claude-0/pm/bot1:
  M64P_DBG=1 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_skip.py VARIANTS.json OUT.json"""
import sys, os, json
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbheap_trace as T

SKIP_BR = 0x8002611C
ORIG, ALWAYS = 0x10400005, 0x10000005
GFX_DRAW = 0x80026AD4
TMP = '/dev/shm/pmbot/fbh/skip_%d.st' % os.getpid()


class SRun(T.TRun):
    spec = None

    def load(self, st):
        first = not self.bps
        T.TRun.load(self, st)
        if first: self.e.bp_add(GFX_DRAW); self.e.dbg_events()
        assert self.e.u32(SKIP_BR) == ORIG, hex(self.e.u32(SKIP_BR))
        self.drawn = []; self.extra = {}

    def patch(self, word):
        e = self.e
        e.w32(SKIP_BR, word)                       # DIAGNOSTIC code patch (lag test only)
        e.save(TMP); e.step(0, 0, 0, 2); e.load(TMP); e.dbg_events()
        assert e.u32(SKIP_BR) == word

    def step(self, b=0, y=0):
        if self.spec:
            if self.f == self.spec[0]: self.patch(ALWAYS)
            if self.f == self.spec[1]: self.patch(ORIG)
        n0 = self.extra.get(GFX_DRAW, 0)
        T.TRun.step(self, b, y)
        self.drawn.append(self.extra.get(GFX_DRAW, 0) - n0)


if __name__ == '__main__':
    vs = json.load(open(sys.argv[1])); outp = sys.argv[2]
    r = SRun(); res = []
    for v in vs:
        r.spec = v.get('skip')
        o = T.play(r, v)
        if r.e.u32(SKIP_BR) != ORIG: r.patch(ORIG)
        o['drawn'] = r.drawn; res.append(o)
        sk = [i for i, d in enumerate(r.drawn) if d == 0]
        print(json.dumps(v), 'undrawn frames %d (%s..%s) P %d AI %s CC %s ai->cc %s nwin %d (non-step %d) hp %d->%d heapcalls %s mismatch %s' % (
            len(sk), sk[0] if sk else None, sk[-1] if sk else None, o['P'], o['ai'], o['cc'], o['ai_to_cc'], o['nwin'],
            o['nwin_nostep'], o['hp6'], o['hp_end'], o['nheap'], o['bad']), flush=True)
    json.dump(res, open(outp, 'w'))
    if os.path.exists(TMP): os.remove(TMP)
