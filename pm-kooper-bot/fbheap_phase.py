"""Which random draws, heap calls and effect creations in the Final Bowser T6 run happen in the frame's logic
(step_game_loop) and which in its render path (gfx_task_background / gfx_draw_frame, skipped by the game when the RDP
is behind: gfxRetrace_Callback draws only if gfxTaskNum < 3). Breakpoints on step_game_loop 0x80026710,
gfx_task_background 0x800269C0 and gfx_draw_frame 0x80026AD4 (JP) mark the phase of every logged event.
Also names the effects alive in Bowser's turn from their EffectSharedData update pointer (effect overlay VRAM, from
the decomp's ver/jp/splat.yaml, passed as FXVRAM=json {hexaddr: name}).
Run from /tmp/claude-0/pm/bot1:
  FXVRAM=.../fx_vram.json M64P_DBG=1 PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/fbheap_phase.py STATE OUT.json"""
import sys, os, json, collections, bisect
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbheap_trace as T
from fbheap_sim import EFFECT_INSTANCES

STEP_LOOP, GFX_BG, GFX_DRAW = 0x80026710, 0x800269C0, 0x80026AD4
UPDATE_HUD, HUD_UPDATE_ONE = 0x801466C0, None


class PRun(T.TRun):
    def load(self, st):
        first = not self.bps
        T.TRun.load(self, st)
        if first:
            for a in (STEP_LOOP, GFX_BG, GFX_DRAW): self.e.bp_add(a)
        self.e.dbg_events()
        self.phase = collections.Counter(); self.phase_rows = []

    def step(self, b=0, y=0):
        e = self.e
        e.step(b, 0, y, 2)
        evs = e.dbg_events()
        ph = 'pre'; per = []
        for x in evs:
            pc = x['pc']
            if pc == STEP_LOOP: ph = 'logic'; continue
            if pc in (GFX_BG, GFX_DRAW): ph = 'render'; continue
            if pc == T.RAND_INT:
                nm = T.NAMES2.get(x['ra'], '%08x' % x['ra']); self.phase[(ph, 'rand', nm)] += 1; per.append((ph, nm))
            elif pc in T.HEAP_FNS:
                self.phase[(ph, 'heap', '%x' % x['a0'])] += 1
                self.H.apply(x)
            elif pc == T.CREATE_EFFECT:
                self.phase[(ph, 'fx_create', '%08x' % x['ra'])] += 1
            elif pc == T.REMOVE_EFFECT:
                self.phase[(ph, 'fx_remove', '')] += 1
        self.phase_rows.append(per)
        self.rows.append(dict(f=self.f, b=b, y=y, bs=T.bstate(e), s0=0, d=[(nm, 0) for p, nm in per], fx=[], nfx=0, fxids=[],
                              nhg=0, nhb=0, ug=0, ub=0, lfg=0, lfb=0, mism={}, order=[]))
        self.f += 1


def fx_names(e, vram):
    keys = sorted(int(k, 16) for k in vram); out = []
    for i in range(96):
        p = e.u32(EFFECT_INSTANCES + 4 * i)
        if not p: continue
        sh = e.u32(p + 0x10); upd = e.u32(sh + 0x10)
        j = bisect.bisect_right(keys, upd) - 1
        out.append((i, e.s32(p + 4), '%08x' % upd, vram['%x' % keys[j]] if j >= 0 else '?'))
    return out


if __name__ == '__main__':
    st, outp = sys.argv[1], sys.argv[2]
    vram = {('%x' % int(k, 16)): v for k, v in json.load(open(os.environ['FXVRAM'])).items()} if os.environ.get('FXVRAM') else {}
    r = PRun()
    v = dict(state=st)
    # play() calls r.step for every frame; snapshot the live effects at a few frames (from the load) with a hook
    orig_step = r.step; snap = {}
    def hooked(b=0, y=0):
        orig_step(b, y)
        if vram and r.f in (1, 240, 270, 300): snap[r.f] = fx_names(r.e, vram)
    r.step = hooked
    o = T.play(r, v)
    res = dict(phase=[[list(k), n] for k, n in sorted(r.phase.items())], fx_alive=snap,
               rand_by_phase=collections.Counter('%s:%s' % (p, nm) for per in r.phase_rows for p, nm in per))
    for k, n in sorted(r.phase.items()): print(k, n)
    print(json.dumps(snap, indent=0))
    json.dump(res, open(outp, 'w'))
