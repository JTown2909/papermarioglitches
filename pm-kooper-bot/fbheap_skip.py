"""Lag test for the Final Bowser T6 window: force the game's own "skip this frame's drawing" path and see whether any
random draw, effect, heap call or the Close Call timing changes.

gfxRetrace_Callback (main.c) runs step_game_loop() every second retrace and then draws only `if (gfxTaskNum < 3)`
(gfx_task_background + gfx_draw_frame), i.e. a console whose RDP is behind runs the frame's logic but skips its render
path. The emulator (HLE RSP, no RDP backlog) never takes that branch. JP code: 0x80026118 slti v0,s0,3 /
0x8002611C beq v0,zero,+5 (skip). DIAGNOSTIC code patch (test only): on the chosen frames 0x8002611C becomes
beq zero,zero,+5 (always skip drawing), elsewhere the original word. Needs the pure interpreter (M64P_R4300=0) so the
patched word is fetched as written.

Variants as fbheap_trace.py plus  skip: [f0, f1, every]  (frames counted from the state load; every = 1 all frames,
2 every other one, 3 every third ...).
Run from /tmp/claude-0/pm/bot1:
  M64P_DBG=1 M64P_R4300=0 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_skip.py VARIANTS.json OUT.json"""
import sys, os, json
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbheap_trace as T

SKIP_BR = 0x8002611C
ORIG, ALWAYS = 0x10400005, 0x10000005


class SRun(T.TRun):
    spec = None
    nskipped = 0

    def load(self, st):
        T.TRun.load(self, st)
        assert self.e.u32(SKIP_BR) == ORIG, hex(self.e.u32(SKIP_BR))
        self.nskipped = 0

    def step(self, b=0, y=0):
        sk = False
        if self.spec:
            f0, f1, ev = self.spec
            sk = f0 <= self.f < f1 and (self.f - f0) % ev == 0
        self.e.w32(SKIP_BR, ALWAYS if sk else ORIG)          # DIAGNOSTIC code patch (lag test only)
        if sk: self.nskipped += 1
        T.TRun.step(self, b, y)
        self.e.w32(SKIP_BR, ORIG)


if __name__ == '__main__':
    vs = json.load(open(sys.argv[1])); outp = sys.argv[2]
    r = SRun(); res = []
    for v in vs:
        r.spec = v.get('skip')
        o = T.play(r, v); o['nskipped'] = r.nskipped; res.append(o)
        print(json.dumps(v), 'skipped %d P %d AI %s CC %s ai->cc %s nwin %d (non-step %d) hp %d->%d heapcalls %s mismatch %s' % (
            r.nskipped, o['P'], o['ai'], o['cc'], o['ai_to_cc'], o['nwin'], o['nwin_nostep'], o['hp6'], o['hp_end'], o['nheap'],
            o['bad']), flush=True)
    json.dump(res, open(outp, 'w'))
