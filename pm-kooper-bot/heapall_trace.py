"""Capture every call to the shared allocator on ALL heaps (general, battle, collision, sprite; keyed by the head
passed in a0), plus heap creation, effect create/remove and the real caller of each call, while replaying inputs from
a savestate. One simulator per heap (heapall_core.AllHeaps) is checked against the live node lists after EVERY step;
on a mismatch the step is reported and that heap is resynced from RAM. A watchdog thread detects halts (a halted
game never returns from a step) and writes the trace up to the halt.

usage (cwd /tmp/claude-0/pm/bot1):
  M64P_DBG=1 M64P_R4300=0 PYTHONPATH=. python3 .../heapall_trace.py STATE INPUTS OUT.json [--save-end PATH]
INPUTS:
  file.json             JSON list of [buttons, stick_x, stick_y, frames] steps (or {"__last__": [...]} steplog db)
  recipe:TOKENS         TOKENS joined by '+':  idle:N | press:BTN[,N] (BTN = A B Z START R L CU CD CL CR or an
                        int; held N steps, default 1) | pause[:WAIT] (Start, WAIT steps, Start, 120 steps) |
                        walk:SX,SY,N | exit:SX,SY (walk until the map changes, then 150 idle steps) |
                        hammer:N[,GAP] (B 2 steps, GAP idle; default 28) | mash:BTN,N (1 step on, 1 off) | mashA:N (A every 20 steps, N times) |
                        goto:X,Z (nav.go_to, 2-frame steps)
  Every step is 2 frames unless the file says otherwise. The steps actually run are stored in the trace.
env: HALT_SECS (default 60), MAXSTEP (cap on steps)
Output JSON: start nodes per heap, every event in call order, per-step heap stats / game mode / map / separate
allocators, per-step mismatches, validation summary."""
import json, os, sys, time, threading
os.environ['M64P_DBG'] = '1'
sys.path.insert(0, os.getcwd())
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import *
from pm import where, player
from heapall_core import *

BTN = {'A': A, 'B': B, 'Z': Z, 'START': START, 'R': R_TRIG, 'L': L_TRIG, 'CU': U_CBUTTON, 'CD': D_CBUTTON,
       'CL': L_CBUTTON, 'CR': R_CBUTTON, 'DU': U_DPAD, 'DD': D_DPAD}


class Tracer:
    def __init__(self, st, out):
        self.e = e = Emu('pm-jp.z64', '/dev/shm/pmbot/heapall/tr%d' % os.getpid())
        self.out = out
        e.load(st); e.step(0, 0, 0, 2)
        for a in HEAP_FNS + tuple(WRAPPERS) + (CREATE_EFFECT, REMOVE_EFFECT): e.bp_add(a)
        self.H = AllHeaps.from_emu(e)
        self.start = {'%x' % hd: ({'%x' % k: v for k, v in h.n.items()} if h else None) for hd, h in self.H.h.items()}
        self.start_next_id = e.u32(NEXT_ID) & 0xFFFF
        self.audio = find_audio_heap(e)
        self.audio_cur0 = e.u32(self.audio + 4) if self.audio else None
        self.T = CallerTracker()
        self.events, self.steps, self.inputs = [], [], []
        self.owner = {}                # block address -> uid (event index of the malloc that made it)
        self.bad = {HEAPS[hd][0]: 0 for hd in HEAPS}
        self.nev = {HEAPS[hd][0]: 0 for hd in HEAPS}
        self.notes = {}
        self.touched, self.pending, self.dead, self.untracked_events = set(), {}, {}, {}
        self.inflight = {HEAPS[hd][0]: 0 for hd in HEAPS}
        self.stepno = 0
        self.last = time.time()
        self.lock = threading.Lock()
        self.meta = {'state': st, 'where0': list(where(e)), 'frame0': e.frame, 'audio_heap': self.audio}
        e.dbg_log(1)
        e.dbg_events()

    # ---- event processing ----
    def process(self, evs):
        for ev in evs:
            pc = ev['pc']
            if pc in WRAPPERS:
                self.T.feed(ev); continue
            if pc == CREATE_EFFECT:
                self.events.append({'s': self.stepno, 'k': 'E+', 'ra': ev['ra'], 'f': ev['frame']}); continue
            if pc == REMOVE_EFFECT:
                self.events.append({'s': self.stepno, 'k': 'E-', 'inst': ev['a0'], 'ra': ev['ra'], 'f': ev['frame'],
                                    'of': self.owner.get(ev['a0'])}); continue
            if pc not in KIND: continue
            who = self.T.feed(ev)
            r, info = self.H.apply(ev)
            uid = len(self.events)
            x = {'s': self.stepno, 'k': KIND[pc], 'h': HEAPS[ev['a0']][0] if ev['a0'] in HEAPS else '%x' % ev['a0'],
                 'a1': ev['a1'], 'who': who, 'ra': ev['ra'], 'f': ev['frame']}
            if pc in (REALLOC,): x['a2'] = ev['a2']
            if info: x['x'] = info; self.notes[info] = self.notes.get(info, 0) + 1
            if REALLOC_LO <= ev['ra'] < REALLOC_HI: x['inner'] = 1
            if ev['a0'] in HEAPS:
                self.nev[HEAPS[ev['a0']][0]] += 1
                self.touched.add(ev['a0'])
                if info == 'unknown-heap': self.untracked_events[ev['a0']] = self.untracked_events.get(ev['a0'], 0) + 1
            if info.startswith('cross:'): self.touched.add(HEAD[info[6:]])
            if pc in (MALLOC, MALLOC_TAIL):
                x['r'] = r or 0
                if r: self.owner[r] = uid
            elif pc == FREE:
                o = self.owner.pop(ev['a1'], None)
                x['of'] = o if o is not None else ('pre' if ev['a1'] else None)
            elif pc == REALLOC:
                x['of'] = self.owner.get(ev['a1'], 'pre')
                if r: x['r'] = r
            elif pc == CREATE:
                lo, hi = ev['a0'], ev['a0'] + ev['a1']
                self.owner = {a: u for a, u in self.owner.items() if not (lo <= a < hi)}
                x['a2'] = 0
            self.events.append(x)

    def record_step(self, inp):
        e = self.e
        mm = self.H.check(e)
        mmo, resync = {}, {}
        for hd in HEAPS:
            nm = HEAPS[hd][0]
            d = mm.get(hd)
            if d is None:
                if hd in self.pending:
                    # the last call of the earlier step was still running when the step returned (the step ends
                    # on a VI, not between game calls): live caught up one step later, so it was not an error
                    s0 = self.pending.pop(hd)
                    self.inflight[nm] += 1
                    self.steps[s0]['inflight'] = self.steps[s0].get('inflight', []) + [nm]
                continue
            if d == 'invalid-live':
                if self.H.h[hd] is None: continue
                if hd in self.touched and hd not in self.pending:
                    self.pending[hd] = self.stepno; continue
                # not a heap any more: the region is reused while that heap is dead (e.g. collision heap in battle)
                self.pending.pop(hd, None)
                mmo[nm] = 'heap region reused (heap dead until the next create)'; self.H.h[hd] = None
                resync[nm] = None
                self.dead[nm] = self.dead.get(nm, 0) + 1
            elif d == 'untracked':
                self.H.resync(e, hd); mmo[nm] = 'started tracking (no create seen)'
                resync[nm] = {'%x' % k: v for k, v in self.H.h[hd].n.items()} if self.H.h[hd] else None
                if self.untracked_events.get(hd): self.bad[nm] += 1; mmo[nm] += ', %d calls missed' % self.untracked_events[hd]
                self.untracked_events[hd] = 0
            else:
                if hd in self.touched and hd not in self.pending:
                    self.pending[hd] = self.stepno; continue
                self.pending.pop(hd, None)
                self.bad[nm] += 1; mmo[nm] = d[:6]
                self.H.resync(e, hd)
                resync[nm] = {'%x' % k: v for k, v in self.H.h[hd].n.items()} if self.H.h[hd] else None
        self.touched = set()
        st = {}
        for hd, h in self.H.h.items():
            s = heap_stats(h)
            if s: st[HEAPS[hd][0]] = [s['used'], s['free'], s['largest_free'], s['nodes']]
        g = e.u32(GAME_STATUS_PTR)
        row = {'s': self.stepno, 'in': inp, 'frame': e.frame, 'mode': e.s16(GAME_MODE), 'where': list(where(e)),
               'ctx': e.u8(g + 0x70) if g else None, 'st': st, 'sep': separate_allocators(e)}
        if self.audio: row['sep']['audio_cur'] = e.u32(self.audio + 4) - self.audio_cur0
        if mmo: row['mm'] = mmo
        if resync: row['resync'] = resync
        self.steps.append(row)

    def step(self, b, x, y, n):
        e = self.e
        with self.lock:
            self.last = time.time()
        e.step(b, x, y, n)
        evs = e.dbg_events()
        with self.lock:
            self.process(evs)
            self.inputs.append([b, x, y, n])
            self.record_step([b, x, y, n])
            self.stepno += 1
            self.last = time.time()
        if len(self.steps) % 200 == 0:
            print('step', self.stepno, 'events', len(self.events), 'bad', self.bad, flush=True)

    # ---- output ----
    def finish(self, end):
        names = {}
        for x in self.events:
            for k in ('who', 'ra'):
                if x.get(k) is not None and x[k] not in names: names[x[k]] = name_e(self.e, x[k], self.meta['where0'])
        val = {nm: {'events': self.nev[nm], 'mismatch_steps': self.bad[nm], 'inflight_steps': self.inflight[nm],
                    'dead_periods': self.dead.get(nm, 0)} for nm in self.bad}
        for hd, s0 in self.pending.items(): val[HEAPS[hd][0]]['unresolved_at_end'] = s0
        d = dict(self.meta, end=end, start_nodes=self.start, start_next_id=self.start_next_id,
                 heaps={HEAPS[hd][0]: {'head': hd, 'size': HEAPS[hd][1]} for hd in HEAPS},
                 inputs=self.inputs, events=self.events, steps=self.steps,
                 names={'%x' % k: v for k, v in names.items()}, validation=val, notes=self.notes,
                 audio_cur_change=(self.e.u32(self.audio + 4) - self.audio_cur0) if self.audio else None)
        json.dump(d, open(self.out, 'w'))
        print('END', end, 'steps', len(self.steps), 'events', len(self.events), 'validation', json.dumps(val),
              'notes', self.notes, flush=True)


def recipe_steps(tr, spec):
    """generator-driven recipes: run steps on the tracer directly"""
    e = tr.e
    for tok in spec.split('+'):
        nm, _, arg = tok.partition(':')
        a = arg.split(',') if arg else []
        if nm == 'idle':
            for i in range(int(a[0])): tr.step(0, 0, 0, 2)
        elif nm == 'press':
            b = BTN.get(a[0].upper()) or int(a[0], 0)
            for i in range(int(a[1]) if len(a) > 1 else 1): tr.step(b, 0, 0, 2)
        elif nm == 'pause':
            w = int(a[0]) if a else 40
            tr.step(START, 0, 0, 2)
            for i in range(w): tr.step(0, 0, 0, 2)
            tr.step(START, 0, 0, 2)
            for i in range(120): tr.step(0, 0, 0, 2)
        elif nm == 'walk':
            for i in range(int(a[2])): tr.step(0, int(a[0]), int(a[1]), 2)
        elif nm == 'exit':
            w0 = where(e)
            for i in range(600):
                tr.step(0, int(a[0]), int(a[1]), 2)
                if where(e) != w0: break
            for i in range(150): tr.step(0, 0, 0, 2)
        elif nm == 'hammer':
            gap = int(a[1]) if len(a) > 1 else 28
            for k in range(int(a[0])):
                tr.step(B, 0, 0, 2); tr.step(B, 0, 0, 2)
                for i in range(gap): tr.step(0, 0, 0, 2)
        elif nm == 'mash':                     # mash:BTN,N  press 1 step / release 1 step, N times
            b = BTN.get(a[0].upper()) or int(a[0], 0)
            for k in range(int(a[1])):
                tr.step(b, 0, 0, 2); tr.step(0, 0, 0, 2)
        elif nm == 'mashA':
            for k in range(int(a[0])):
                tr.step(A, 0, 0, 2)
                for i in range(19): tr.step(0, 0, 0, 2)
        elif nm == 'goto':
            from nav import stick_world, world_yaw_to
            import math
            X, Zt = float(a[0]), float(a[1])
            for i in range(400):
                p = player(e)
                if math.hypot(p['x'] - X, p['z'] - Zt) < 8: break
                sx, sy = stick_world(e, world_yaw_to(p, X, Zt))
                tr.step(0, sx, sy, 2)
        else:
            raise ValueError('unknown recipe token ' + tok)


def main():
    st, inp, out = sys.argv[1], sys.argv[2], sys.argv[3]
    save_end = sys.argv[sys.argv.index('--save-end') + 1] if '--save-end' in sys.argv else None
    tr = Tracer(st, out)
    tr.meta['input_spec'] = inp
    halt_secs = float(os.environ.get('HALT_SECS', '60'))

    def watchdog():
        while True:
            time.sleep(2)
            with tr.lock:
                idle = time.time() - tr.last
            if idle > halt_secs:
                with tr.lock:
                    tr.process(tr.e.dbg_events())
                    nulls = [x for x in tr.events if x['k'] in ('m', 't') and not x.get('r')]
                    tr.meta['halt_step'] = tr.stepno
                    tr.meta['halt_last_events'] = tr.events[-12:]
                    tr.meta['null_mallocs'] = nulls[-10:]
                    tr.finish('halt during step %d (no return for %d s)' % (tr.stepno, idle))
                os._exit(3)
    threading.Thread(target=watchdog, daemon=True).start()
    maxstep = int(os.environ.get('MAXSTEP', '100000'))
    try:
        if inp.startswith('recipe:'):
            recipe_steps(tr, inp[len('recipe:'):])
        else:
            d = json.load(open(inp))
            if isinstance(d, dict): d = d['__last__']
            for b, x, y, n in d[:maxstep]: tr.step(b, x, y, n)
    except RuntimeError as ex:
        tr.finish('emulator stopped: %s' % ex); return
    nulls = [x for x in tr.events if x['k'] in ('m', 't') and not x.get('r')]
    if nulls: tr.meta['null_mallocs'] = nulls[:20]
    if save_end:
        tr.e.save(save_end); tr.e.step(0, 0, 0, 1)
    tr.finish('done')


if __name__ == '__main__':
    main()
