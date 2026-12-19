//@ ChargeTime v302 (Glitchless): the page glue for the Putrid Piranha miniboss (JP jan_15). Included by page_template.html after shake_live.js;
//@ needs charge_live/gl_putrid.js (GLP), shared/entry_anim.js (EntryAnim) + shared/entry_anim_data.js, shared/shake_core.js (SHK),
//@ shared/shake_search.js (SHKSEARCH), charge_live/shake_data.js (SHK_DATA: the line 'put') and the page globals (shkGray / shkSample /
//@ shkBox / shkChanged / SHK_WASM from shake_live.js, CPH, consoleRate, psPD, playBeeps, cancelBeeps, pressTime, earliestFrame, num, slog).
/* The category "Glitchless" (s-cat glitchless) runs only this: onFrame0 hands every picture here right after the coin detector (the coin's
 * spin phase, shared/coin_phase.js, keeps reading) and returns, so none of Any%'s readers, taps or plans run, and Any% never runs this.
 * The route column: 1. "Putrid Piranha laugh (jan_15)": the laugh MSG_CH5_00BB "ギャホホホホォーッ" ("Gyahohohoho!") read off the capture
 * (hold B: the box's first frame shows all 9 glyphs, then it fades); 2. "Putrid Piranhas: T1 Z → Bow, Spook": the carry to the first menu
 * (k, the coin's tick, the chomps on the kill frame, the menu frame from Mario's entry fade +-3), Mario's entry animation (run / hop / trip),
 * the menu coin's spin phase, then the beep on the Spook's target A (spookPlan) and the plan line. README v302. */
var GL = { st: 'off', msg: '', step: 0, row1: { cls: 'watch', text: 'watching… (hold B)' }, row2: { cls: 'watch', text: 'waiting for the laugh' } };
const GL_FR = { MINP: 3, DOWN: 3, MAXF: 12, DET: 0.3, CLEAN: 0.75, MENU_MIN: 90, HORIZON: 1800, SLICE: 10, M_SD: 1.0, M_FLOOR: 0.03, M_DM: 4, EA_FROM: 150, FADE: -0.8, LOAD: 9.3 };     // M_SD: the menu's tick about Mest (frames, a Gaussian; at least M_FLOOR out to +-M_DM)
/* v305 (console 12-17 22:49 with the seed watch, README v305): FADE, the console's correction to the menu's real time from the entry's fade
 * (halfBy is the emulator's: on console the menu's ticks show 0.8 frame before the fade's estimate, at consoleRate); LOAD, the real time
 * (frames) the battle's load adds to the clean frame -> menu span without a tick (the watch: 16 frames of picture for 3 ticks, then 3 ticks in
 * 1.5 frames; the menu tick 254 at the corrected real time 263.3). The emulator renders (a picture a tick) have neither. The menu's tick
 * prior is Mreal - LOAD; after the menu every state runs on the fade's clock (carryAll opt.Mr). */
/* v306: the Spook's two modes (the Aim select #gl-aim, kept in localStorage 'tot-gl-aim', logged in glPlan): Consistent (0.9 / 0.8 / 0.7: v302's
 * earliest frame whose 3-plants chance reaches the aim from the menu + MENU_MIN on, then up to 3 s on for a likelier all 4) and Fast ('fast': the
 * best frame, by the 3 plants' chance then all 4's, from the earliest humanly possible A, the menu + A0 (the runner's Z, Spook, all targets in
 * 1.3 s on console 12-17 22:49), through S seconds on; a plan that comes too late for the window does not beep) */
const GL_FAST = { A0: 39, S: 3 };
/* v309: "Hold the laugh" (#gl-hold, 'tot-gl-hold', default on): the runner lets the box print without B and keeps it open; the page reads
 * every open frame (9 glyphs each, the coin's tick a gap of 2 between two blocks) and beeps the A that closes it on the clean frame + F
 * (the first coin tick is at most 48 frames after the clean frame and is seen in a gap once the box is open past it: F 52 leaves 4 frames
 * for an early press). The release beep goes once the box has stayed open OPEN frames (a box closed with B held never beeps). The last
 * open frame R = the last frame read - 2 (its two closing frames still show; carried with R + 1 at RALT should the last one be missed).
 * The chomps start on R + 9 (gl_putrid.js nShk / carry). The mash: the meter is assumed to reach the floor (#gl-q, 'tot-gl-q', 50 %:
 * "for the mash meter, we can assume that you always hit 50%"): a target flees when its roll < the floor (GLP.qFloor). The kill frame's
 * chomp count b and the load's k are logged with each plan (glPlan kb: the top trajectory's carries): on the 13 held renders every b (and
 * k) lands on the same menu state for a given menu tick, so neither is learnt; what is left is the menu tick (+-1, the console's load),
 * which the coin's spin starts settle (GL_CPH_SD). */
const GL_HOLD = { F: 52, OPEN: 8, MAXF: 240, RALT: 0.3 };
function glHold() { const el = typeof document !== 'undefined' && document.getElementById('gl-hold'); return el ? !!el.checked : true; }
function glQmin() { const el = typeof document !== 'undefined' && document.getElementById('gl-q'), v = el ? parseInt(el.value, 10) : 50; return v >= 20 && v <= 90 ? v : 50; }
const glQW = () => GLP.qFloor(glQmin());

let GL_LINE = null, GL_TB = null;
function glLine() { if (!GL_LINE && typeof SHK !== 'undefined' && typeof SHK_DATA !== 'undefined' && SHK_DATA.lines.put) { GL_LINE = SHK.lineOf(SHK_DATA.lines.put); GL_TB = SHK_DATA.lines.put.tb; } return GL_LINE; }
const glRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const glHex = s => (s >>> 0).toString(16).padStart(8, '0');
function glLog(ev, d) { if (typeof slog === 'function') slog(ev, Object.assign({ cat: 'glitchless' }, d || {})); }
function glReset(why) {
  if (GL.job) { try { GL.job.stop(); } catch (e) {} }
  if (GL.tabT) clearTimeout(GL.tabT);
  const step = GL.step || 0;
  GL = { st: 'watch', step, why: why || null, msg: glHold() ? 'Hold the laugh: let "ギャホホホホォーッ" print (no B), keep the box open, press A on the beep.' : 'watching for the laugh "ギャホホホホォーッ" (hold B through it).', fr: [], pf: [], t0: null, last: null, lastSmall: null, down: 0, sols: null, chain: null,
    ea: null, ent: null, Mest: null, Mreal: null, Mr0: null, frac: 0, states: null, tab: null, tabDone: false, plan: null, beeped: null, pressT: null, row1: { cls: 'watch', text: glHold() ? 'watching… (no B: keep the box open)' : 'watching… (hold B)' }, row2: { cls: 'watch', text: 'waiting for the laugh' }, cph: 0, result: null, hold: glHold(), relBeep: null, R: null, pin: null };
  glShow();
}
/* ---------- every picture (onFrame0, Glitchless only) ---------- */
function glFrame(t, present) {
  if (GL.st === 'off') { glReset('on'); glLog('glOn', {}); }
  const L = glLine(); if (!L) return;
  if (GL.st === 'watch') return glWatch(t, L);
  if (GL.st === 'reading') return glReadStep(t, L);
  if (['search', 'carried', 'battle'].includes(GL.st)) return glEntryStep(t);     // (the entry is read while the seed is still searched)
  if (['menu', 'planned'].includes(GL.st)) return glMenuStep(t);
  if (GL.st === 'pressed') return glPressedStep(t);
}
function glLook(t, L, start) {
  if (start) { const gs = shkSmall(L); if (!gs) return null; if (!shkChanged(gs, GL.lastSmall)) return { same: true }; GL.lastSmall = gs; if (SHK.detectSmall(L, gs) < 0.3) return null; }
  const g = shkGray(L); if (!g) return null;
  const det = SHK.detect(L, g); if (det.score < GL_FR.DET) return { g, det, np: 0 };
  const pres = SHK.presence(L, g, det, 6), np = pres.sc.filter(v => v >= 0.6).length, gate = SHK.gate(pres, { start, min: GL_FR.MINP, med: start ? 0.8 : 0.6 });
  return { g, det, pres, np, gate };
}
function glWatch(t, L) {
  const r = glLook(t, L, true); if (!r || r.same || !r.pres || r.np < GL_FR.MINP) return;
  if (!r.gate.ok) { if (!GL.rejT || t - GL.rejT > 2000) { GL.rejT = t; glLog('glReject', { why: r.gate.why, score: +r.det.score.toFixed(3), sc: r.pres.sc.map(v => +v.toFixed(2)) }); } return; }
  if (GL.hold && !(r.pres.sc[GLP.PUT.NG - 1] >= 0.6 && r.det.score >= GL_FR.CLEAN)) return;     // v309: printing (no B): the clean frame is the first with the last glyph
  GL.st = 'reading'; GL.t0 = t; GL.rate = glRate(); GL.fr = []; GL.pf = []; GL.last = r.g; GL.down = 0;
  glLog('glSeen', { score: +r.det.score.toFixed(3), glyphs: r.np, med: r.gate.med });
  GL.row1 = { cls: 'read', text: 'reading…' }; GL.msg = 'the laugh seen, reading…'; glAdd(t, r); glShow();
}
function glAdd(t, r) { GL.fr.push({ t, det: r.det, pres: r.pres }); if (GL.pf.length < 400) GL.pf.push([Math.round(t - GL.t0), +r.det.score.toFixed(2), r.np]); GL.down = 0;
  if (GL.hold) { glHoldStep(t); if (GL.fr.length >= GL_HOLD.MAXF) glAnalyse('held'); return; }
  if (GL.fr.length >= GL_FR.MAXF) glAnalyse('held'); }
/* v309: the box held open: once it has stayed open GL_HOLD.OPEN frames, the release beep on the clean frame + GL_HOLD.F (the A that closes it) */
function glT0() { return GL.t0 - (typeof num === 'function' ? num('vlag') : 0) - GL.rate; }     // the clean frame's real time (its picture shows a frame later)
function glHoldStep(t) {
  const f = Math.round((t - GL.t0) / GL.rate);
  if (GL.relBeep == null && f >= GL_HOLD.OPEN) {
    const tRel = typeof pressTime === 'function' ? pressTime(glT0(), GL.rate, GL_HOLD.F) : glT0() + (GL_HOLD.F - 0.5) * GL.rate;
    const ok = typeof playBeeps === 'function' ? playBeeps(tRel) : false; GL.relBeep = { t: tRel, ok: !!ok };
    glLog('glHoldBeep', { F: GL_HOLD.F, ok: !!ok, inMs: Math.round(tRel - performance.now()) }); }
  const left = GL.relBeep ? (GL.relBeep.t - performance.now()) / 1000 : null;
  GL.row1 = { cls: 'read', text: 'box open: ' + (f + 1) + ' frames read' };
  GL.msg = left == null ? 'the laugh is up: keep the box open (no B)…' : left > 0 ? 'keep the box open: press A on the last beep (' + left.toFixed(1) + ' s)' : 'press A now to close the box (the coin is ' + (f + 1 >= 49 ? 'in' : 'not in yet') + ')';
  glShow(true);
}
function glReadStep(t, L) {
  const g = shkGray(L); if (!g) return; if (!shkChanged(g, GL.last)) return; GL.last = g;
  const r = glLook(t, L, false);
  if (r && r.pres && r.np >= GL_FR.MINP) return glAdd(t, Object.assign(r, { g }));
  if (GL.pf.length < 400) GL.pf.push([Math.round(t - GL.t0), r && r.det ? +r.det.score.toFixed(2) : null, r ? r.np || 0 : 0]);
  if (++GL.down >= GL_FR.DOWN) glAnalyse('gone');
}
/* the read: absolute bits off the template (GLP.absBits), frames labelled by time from the first one (the clean frame: 0, or 1 when the
 * first picture is already faded), the model's glyph lists, the anchor's bits searched over 2^32 (workers), each hit followed with gaps 1..2
 * (a step, and the coin) and 1 misread bit a frame allowed off the anchor */
function glChain(fr, rate, tb) { return GLP.chainOf(fr, rate, tb, GL_FR.CLEAN, GL.hold ? 'held' : 0); }
function glAnalyse(why) {
  GL.st = 'search'; const rate = GL.rate, chain = glChain(GL.fr, rate, GL_TB), cons = SHK.anchorCons(chain);
  GL.R = chain.R || 0;
  const info = { why, frames: GL.fr.length, chain: chain.length > 12 ? chain.slice(0, 4).concat(chain.slice(-5)).map(c => [c.f, c.nvis]) : chain.map(c => [c.f, c.nvis]), n: chain.length, R: GL.R, hold: GL.hold, nAbs: cons.nAbs, pf: GL.hold ? GL.pf.slice(-12) : GL.pf.slice(0, 20) };
  glLog('glFrames', info);
  if (cons.nAbs < 12) { glLog('glFallback', { why: 'too few shake bits (' + cons.nAbs + '): not the laugh, watching again', falseStart: true }); glReset('false start'); return; }
  GL.chain = chain; GL.row1 = { cls: 'read', text: 'searching the seed…' }; GL.msg = 'searching the seed (' + chain.length + ' frames, ' + cons.nAbs + ' bits)…'; glShow();
  const t1 = performance.now(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 200000 }) : null;
  if (!J) return glFail('no worker / kernel for the search');
  GL.job = J;
  J.done.then(hits => { if (GL.job === J) GL.job = null; if (hits == null || GL.st !== 'search') return; glSolved(hits, chain, cons, t1); });
}
function glSolve(hits, chain, cons) {
  const eq = Array.from({ length: GLP.PUT.NG }, () => [false, false]), sols = [];
  for (const h of hits) { for (const s of SHK.verify(h, chain, cons.A, 0, eq, 1, 2, 4, GLP.PUT.NG + 1, false, 1)) sols.push(s); if (sols.length > 32) break; }
  return sols;
}
function glSolved(hits, chain, cons, t1) {
  const sols = glSolve(hits, chain, cons);
  glLog('glSearch', { hits: hits.length, seeds: sols.length, first: sols.slice(0, 4).map(s => glHex(s.s[0])), gaps: sols.slice(0, 4).map(s => s.gaps), ms: Math.round(performance.now() - t1) });
  if (!sols.length) return glFail('no seed fits the frames read');
  if (sols.length > 16) return glFail(sols.length + ' seeds fit (too few frames)');
  GL.sols = sols; GL.st = 'carried'; GL.carriedT = performance.now();
  const sd = glSeeds(); GL.pin = sd[0] && sd[0].pin;
  glLog('glHoldRead', { R: GL.R, pin: GL.pin, ncs: sd.map(x => x.ncs.length), Rs: sd.map(x => x.R) });
  GL.row1 = { cls: 'ok', text: 'read ✓ (' + sols.map(s => glHex(s.s[0])).join(', ') + ')' + (GL.pin ? ' · coin ✓' : GL.hold && GL.R > 2 ? ' · coin not seen' : '') };
  GL.row2 = { cls: 'read', text: 'waiting for the battle (Mario\'s entry)…' }; GL.msg = 'laugh read: ' + sols.length + ' seed' + (sols.length > 1 ? 's' : '') + '; waiting for the battle'; glShow();
  if (GL.ent) glCarry();     // the entry was read while the seed was searched
}
function glFail(why) { GL.st = 'failed'; glLog('glFallback', { why }); GL.row1 = { cls: 'bad', text: 'not read (' + why + ')' }; GL.row2 = { cls: 'bad', text: 'no plan: press as usual' }; GL.msg = 'laugh not used: ' + why + '. Click the laugh row to watch again.'; glShow(); }
/* per seed read: the seed after the last chain frame's block, and the coin's next tick: a coin seen in a gap (gap 2 = the coin before the
 * step) fixes it from its own roll; none seen: every tick the gaps allow */
function glSeeds() { return GLP.seedsOf(GL.sols, GL.chain, GL.hold ? { alt: [[1, GL_HOLD.RALT]] } : {}); }
/* ---------- the battle: Mario's entry (the fade gives the menu frame, the animation the roll's class) ---------- */
function glEaCfg() { return typeof EntryAnim !== 'undefined' ? EntryAnim.FIGHTS.jan15 || (window.ENTRY_ANIM_FIGHTS || {}).jan15 : null; }
function glEntryStep(t) {
  const cfg = glEaCfg(); if (!cfg) return;
  if (GL.ent) return; if (!GL.ea) GL.ea = EntryAnim.make(cfg);
  if ((t - GL.t0) / GL.rate < GL_FR.EA_FROM) return;
  const [x, y, w, h] = cfg.region, g = shkSample(shkBox(310 + 3 * x, 3 * y, 3 * w, 3 * h), cfg.sw, cfg.sh); if (!g) return;
  GL.ea.frame(t, g);
  const r = GL.ea.result(GL.rate); if (!r) { if (GL.ea.fade() && GL.st === 'carried') { GL.st = 'battle'; GL.row2 = { cls: 'read', text: 'battle: reading Mario\'s entry…' }; glShow(); } return; }
  GL.ent = r; const Ef = (r.tE - GL.t0) / GL.rate, Mreal = Ef + GLP.PUT.EM + GL_FR.FADE, Mest = Mreal - GL_FR.LOAD; GL.Mreal = Mreal; GL.Mest = Mest;
  glLog('glEntry', { cls: r.cls, conf: r.conf, score: r.score, E: +Ef.toFixed(2), M: +Mest.toFixed(2), Mreal: +Mreal.toFixed(2), fade: GL_FR.FADE, load: GL_FR.LOAD, shift: r.shift, dark: r.dark, top: r.top });
  if (GL.sols) glCarry();
}
function glCarry() {
  const r = GL.ent, seeds = glSeeds(), C = GLP.carryAll(seeds, GL.Mest, r, EntryAnim.rollOk, { mSd: GL_FR.M_SD, mFloor: GL_FR.M_FLOOR, dM: GL_FR.M_DM, alt: true, Mr: GL.Mreal }), S = C.states, n = C.n, M0 = C.M0, inE = C.inE;
  const tot = S.reduce((a, x) => a + x.w, 0); GL.Mr0 = C.Mr0; GL.frac = C.frac;
  glLog('glCands', { carries: n, states: S.length, entryOk: inE, M: [M0 - GL_FR.M_DM, M0 + GL_FR.M_DM], Mr0: C.Mr0, seeds: seeds.map(s => glHex(s.base)), ncs: seeds.map(s => s.ncs.length), R: seeds.map(s => s.R), trajectories: GLP.trajectories(S).length });
  if (!S.length || !tot) return glFail2('the carry fits no state');
  // a state's weight only ever falls from here (the coin weighs against, never for): states under 2 % of the heaviest are left out of the
  // table and the plan (their share is logged)
  const wMax = Math.max(...S.map(x => x.w0)), keep = S.filter(x => x.w0 >= 0.02 * wMax), lost = 1 - keep.reduce((a, x) => a + x.w0, 0) / tot;
  if (keep.length < S.length) glLog('glKeep', { kept: keep.length, of: S.length, share: +(1 - lost).toFixed(4) });
  GL.states = keep; GL.st = 'menu'; GL.menuT = GL.t0 + GL.Mreal * GL.rate;
  GL.row2 = { cls: 'read', text: 'entry: ' + r.cls + ' (' + Math.round(100 * r.conf) + '%), ' + inE + ' of ' + S.length + ' states; working out the odds…' };
  GL.msg = 'Mario ' + ({ run: 'ran in', hop: 'hopped in', trip: 'tripped' })[r.cls] + ' (' + Math.round(100 * r.conf) + '%): ' + inE + ' states; working out the Spook frames…'; glShow();
  glTable();
}
function glFail2(why) { GL.st = 'failed'; glLog('glFallback', { why }); GL.row2 = { cls: 'bad', text: 'no plan (' + why + '): press as usual' }; GL.msg = why; glShow(); }
/* the outcome table: for each state and each A from its menu + MENU_MIN on, the 3 plants' and all 4's max roll (sliced: SLICE ms a slice) */
function glTable() {
  const fast = glMode().fast, from = GL.Mr0 + (fast ? GL_FAST.A0 : GL_FR.MENU_MIN), to = fast ? GL.Mr0 + GL_FAST.A0 + glFastW() + 8 : from + GL_FR.HORIZON;     // v306: Fast's table holds only its window
  const S = GL.states, N = to - from + 1, T = { from, to, m3: [], m4: [], fast, W: fast ? glFastW() : null };     // (v305: the page's clock g, the menu at Mr0)
  if (GL.tabT) clearTimeout(GL.tabT);
  let i = 0, t1 = performance.now(); GL.tabDone = false; GL.tab = T;
  const done = () => { GL.tabDone = true; glLog('glTable', { states: S.length, frames: N, fast, ms: Math.round(performance.now() - t1), workers: T.nw || undefined }); glPlan('table'); };
  if (glTableW(T, S, from, N, done)) return;     // v326: in workers (the same rows)
  const slice = () => {
    if (GL.tab !== T) return; const te = performance.now() + GL_FR.SLICE;
    while (i < S.length && performance.now() < te) { const [m3, m4] = GLP.outcomes(S[i], from, N); T.m3.push(m3); T.m4.push(m4); i++; }
    if (i < S.length) { GL.tabT = setTimeout(slice, typeof shkBusy === 'function' && shkBusy() ? 50 : 0); return; }
    done();
  };
  slice();
}
/* v326 (logs 12-19 09:14 / 09:17: Consistent's table 3.1-4.2 s after the menu, 262-344 states x 1801 frames, sliced on the page's thread):
 * the rows in GLW_N workers (gl_putrid.js's own text), each a contiguous part of the states, put back in order. window.__glTableSync: sliced */
const GLW = { ws: null, ok: null, id: 0, jobs: {} };
function glTableW(T, S, from, N, done) {
  if (window.__glTableSync || typeof Worker === 'undefined' || typeof Blob === 'undefined' || !GLP.src || GLW.ok === false || !S.length) return false;
  if (!GLW.ws) { try { const url = URL.createObjectURL(new Blob([GLP.src() + '\nself.onmessage = e => { const d = e.data, m3 = [], m4 = []; for (const x of d.S) { const r = self.GLP.outcomes(x, d.from, d.N); m3.push(r[0]); m4.push(r[1]); } self.postMessage({ id: d.id, part: d.part, m3, m4 }, m3.concat(m4).map(a => a.buffer)); };'], { type: 'text/javascript' }));
      GLW.ws = []; const n = Math.max(1, Math.min(4, ((typeof navigator === 'object' && navigator.hardwareConcurrency) || 2) - 1));
      for (let k = 0; k < n; k++) { const w = new Worker(url); w.onmessage = e => { const J = GLW.jobs[e.data.id]; if (J) J(e.data); }; w.onerror = e => { GLW.ok = false; glLog('glTableWorkerError', { msg: String((e && e.message) || e).slice(0, 160) }); const ids = Object.keys(GLW.jobs); GLW.jobs = {}; if (ids.length && GL.tab && !GL.tabDone) glTable(); /* (sliced from then on) */ }; GLW.ws.push(w); } GLW.ok = true; }
    catch (e) { GLW.ok = false; GLW.ws = null; return false; } }
  const n = Math.min(GLW.ws.length, S.length), per = Math.ceil(S.length / n), id = ++GLW.id, P3 = new Array(n), P4 = new Array(n); let left = n; T.nw = n;
  GLW.jobs[id] = d => { P3[d.part] = d.m3; P4[d.part] = d.m4; if (--left > 0) return; delete GLW.jobs[id]; if (GL.tab !== T) return;
    for (let k = 0; k < n; k++) { T.m3.push(...P3[k]); T.m4.push(...P4[k]); } done(); };
  for (let k = 0; k < n; k++) GLW.ws[k].postMessage({ id, part: k, from, N, S: S.slice(k * per, (k + 1) * per).map(x => ({ s: x.s, nc: x.nc, M: x.M, sh: x.sh })) });
  return true;
}
/* the coin's spin phase (CPH events, every spin start the phase read: drew / did not / unknown) against each state's coin draws (from G on,
 * the carry's; from its menu on, coin + step a frame): a start that drew with no draw of the state near it, a start that did not draw with
 * one, or a draw of the state between the first and last start read with no start near it: x max(0.1, 1 - c) each (shared/coin_phase.js) */
const GL_CPH_LAT = 5.2;
/* v309: a start that drew also weighs each state by how far its nearest draw is (GLP.coinFactor sd): the menu tick's +-1 frame (the console's
 * load) put the same stream a frame early or late; on 12-17 22:49 the true state goes 54 % -> 85 / 97 / 98 % over the 3 starts with the coin
 * pinned (42 -> 84 % without), where the 1.5-frame window alone stays at 54 % */
const GL_CPH_SD = 0.5;      // a spin start's event time: the start's picture + CPH_FLASH frames (the draw is on the start's frame)
function glCoinWeigh() {
  if (typeof CPH === 'undefined' || !GL.states) return 0;
  const E = CPH.ev.filter(e => e.t > GL.t0 + (GL.Mreal - 60) * GL.rate).map(e => ({ f: (e.t - GL.t0) / GL.rate - GL_CPH_LAT - GL.frac, d: e.draw, c: e.c })).filter(e => e.d != null);     // (v305: g = real - frac)
  if (E.length === GL.cph) return E.length; GL.cph = E.length; if (!E.length) return 0;
  GLP.weigh(GL.states, E, GL_CPH_SD);
  return E.length;
}
function glWeights() { const T = GLP.trajectories(GL.states); let c = 0, k = 0; for (const x of T) { c += x.p; k++; if (c >= 0.5) break; } return { top: T[0] ? T[0].p : 0, n50: k, n: T.length }; }
/* the plan: the weights now, the q spread, the press spread -> spookPlan; beeps on the Spook target A (the runner's press spread, the page's
 * beep path: playBeeps, the beep offset, the video lag); a better frame before the first beep replans */
function glPlan(why) {
  if (!GL.tabDone || !GL.states) return;
  const m = glMode(); if (GL.tab.fast !== m.fast || (m.fast && GL.tab.W !== glFastW())) return glTable();     // v306: the mode changed under the table
  const T = GL.tab, S = GL.states; if (!(S.reduce((a, x) => a + x.w, 0) > 0)) return; const { p3, p4, r3 } = GLP.chances(S, T, glQW());
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], rate = GL.rate, t0 = GL.t0 - (typeof num === 'function' ? num('vlag') : 0) - rate + GL.frac * rate;     // t0: the clean frame's real time (its picture shows a frame later, then the video lag); v305: + frac, so g-frame A presses at real A + frac
  const now = performance.now(), eF = typeof earliestFrameShow === 'function' ? earliestFrameShow(t0, rate, now, false) : typeof earliestFrame === 'function' ? earliestFrame(t0, rate, now) : Math.ceil((now + 2000 - t0) / rate), M0 = GL.Mr0;     // v325: a new or moved plan's first beep TL_LEAD_MS after it shows
  const last = m.fast ? M0 + GL_FAST.A0 + glFastW() : null, earliest = Math.max(T.from, eF, m.fast ? M0 + GL_FAST.A0 : -Infinity);
  const P = GLP.spookPlan({ from: T.from, to: T.to, p3, p4, r3 }, earliest, PD, m.fast ? { last } : { aim3: m.aim3 });
  if (!P) {     // v306 Fast: no frame of the window is reachable any more: no beep (an old plan is kept)
    if (!GL.plan && !GL.fastLate) { GL.fastLate = true; glLog('glPlan', { mode: 'fast', late: true, earliest, last, fromMenu: last - M0, why }); glShow(); }
    return; }
  const Wt = glWeights(), plan = Object.assign(P, { mode: m.quick ? 'quick' : m.fast ? 'fast' : 'consistent', aim3: m.aim3, why, states: S.length, top: +Wt.top.toFixed(3), n50: Wt.n50, cph: GL.cph, M: M0, tPress: typeof pressTime === 'function' ? pressTime(t0, rate, P.A) : t0 + (P.A - 0.5) * rate });
  const old = GL.plan, begun = typeof beepsInFlight === 'function' && beepsInFlight(now);
  if (old && old.A === plan.A) { GL.plan = Object.assign(old, { p3: plan.p3, p4: plan.p4, mode: plan.mode, aim3: plan.aim3, fast: plan.fast, aimed: plan.aimed, top: plan.top, n50: plan.n50, cph: plan.cph }); GL.row2 = { cls: GL.row2.cls, text: glPlanText(GL.plan) }; glShow(); return; }
  if (old && (begun || old.tPress < (typeof earliestPressShow === 'function' ? earliestPressShow(now, false) : now + 1500))) return;     // a series under way (or about to be: inside a new plan's reach, v325) is kept (the page's beep guard)
  GL.plan = plan; GL.st = 'planned'; GL.row2 = { cls: plan.aimed ? 'ok' : 'read', text: glPlanText(plan) };
  const tk = glTopKb(); plan.kb = tk;
  glLog('glPlan', { mode: plan.mode, aim3: plan.aim3, qmin: glQmin(), hold: GL.hold, R: GL.R, pin: !!GL.pin, kb: tk, last, A: plan.A, fromMenu: plan.A - M0, p3: +plan.p3.toFixed(3), p4: +plan.p4.toFixed(3), r3: +plan.r3.toFixed(3), aimed: plan.aimed, later: !!plan.later, first: plan.first, wait: plan.wait, states: S.length, top: plan.top, n50: plan.n50, cph: plan.cph, why, tPress: Math.round(plan.tPress), earliest });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless replan' });
  const ok = typeof playBeeps === 'function' ? playBeeps(plan.tPress) : false; plan.beeped = !!ok;
  glLog('glBeep', { A: plan.A, ok: !!ok, inMs: Math.round(plan.tPress - now) });
  glShow();
}
// v306: the mode: { fast } or { fast: false, aim3 } (the select's value: 'fast', or Consistent's aim 0.9 / 0.8 / 0.7)
function glMode() { const el = typeof document !== 'undefined' && document.getElementById('gl-aim'), raw = el ? el.value : '0.9'; if (raw === 'fast') return { fast: true, aim3: null, S: GL_FAST.S }; if (raw === 'quick6') return { fast: true, quick: true, aim3: null, S: 6 };
  const v = parseFloat(raw); return { fast: false, aim3: v > 0 && v < 1 ? v : 0.9 }; }
function glAim() { const m = glMode(); return m.fast ? null : m.aim3; }
const glFastW = () => Math.round((glMode().S || GL_FAST.S) * 1000 / (GL.rate || glRate()));
/* v323 (the runner on 12-19 09:14 / 09:16: "this has to be almost instant for it to be viable for runs"; laugh to press took 20-30 s): Quick
 * ('quick6'): Fast's planner (the likeliest 3 plants, its small table) over a 6 s window from the menu + 1.3 s, replanned on every coin start
 * (a moved plan keeps the full beep lead). Simulated (scratchpad glh2/simq.js, 72 seeds, the default press spread, the mash at 50 %; wait
 * from the menu, median / 90th pct; 3 plants): Fast 3 s 3.5 / 4.2 s 58-65 %; Quick 6 s 4.8 / 7 s 74-77 %; Quick 8 s 5-6 / 8 s 79 %;
 * Consistent 80 % 10-11 / 27 s 89-91 %. The limit is the Spook's: with the meter at 50 % a frame works for the 3 plants 1 in 8, so a press
 * spread of +-1 frame needs a run of good frames, which comes on average ~10 s out. */
const glModeName = P => P.mode === 'quick' ? 'Quick' : P.fast || P.mode === 'fast' ? 'Fast' : 'Consistent' + (P.aim3 && Math.abs(P.aim3 - 0.9) > 1e-9 ? ' ' + Math.round(100 * P.aim3) + '%' : '');
function glPlanText(P) {
  if (!P) return ''; const s = ((P.A - P.M) * GL.rate / 1000).toFixed(1);
  return glModeName(P) + ': A at +' + s + ' s: 3 plants ~' + Math.round(100 * P.p3) + '%, all 4 ~' + Math.round(100 * P.p4) + '%' + (P.aimed ? '' : ' (no frame reaches ' + Math.round(100 * (P.aim3 || 0.9)) + '%: the best in 60 s)');
}
/* v306: the plan line before a Fast plan exists: what it waits on, and whether the window is gone (then no beep) */
function glWaitText() {
  if (!glMode().fast) return null; const rate = GL.rate || glRate(), endF = GL_FAST.A0 + glFastW(), end = (endF * rate / 1000).toFixed(1);
  const late = GL.fastLate || (GL.menuT != null && performance.now() > GL.menuT + endF * rate);
  if (['search', 'carried', 'battle', 'menu', 'planned'].includes(GL.st) && late) return (glMode().quick ? 'Quick' : 'Fast') + ': plan too late for the window (A by +' + end + ' s): no beep, press as usual';
  const stage = ({ reading: 'reading the laugh', search: 'searching the seed', carried: 'waiting for the battle', battle: 'reading Mario\'s entry', menu: 'working out the odds' })[GL.st];
  if (stage) return (glMode().quick ? 'Quick' : 'Fast') + ': no plan yet (' + stage + '): beeps if ready by +' + end + ' s';
  if (GL.st === 'failed') return (glMode().quick ? 'Quick' : 'Fast') + ': no plan: press as usual';
  return (glMode().quick ? 'Quick' : 'Fast') + ': waiting for the laugh';
}
function glMenuStep(t) {
  const n = glCoinWeigh();
  if (n && GL.tabDone && n !== GL.planCph) { GL.planCph = n; glLog('glCoin', { starts: n, top: +glWeights().top.toFixed(3), n50: glWeights().n50 }); glPlan('coin'); }
  if (GL.plan && performance.now() > GL.plan.tPress + 400) { GL.st = 'pressed'; GL.pressT = GL.plan.tPress; glLog('glPressed', { A: GL.plan.A, p3: +GL.plan.p3.toFixed(3), p4: +GL.plan.p4.toFixed(3) }); GL.row2 = { cls: 'ok', text: glPlanText(GL.plan) + ' · pressed?' }; glShow(); }
  else if (GL.plan || glMode().fast) glShow(true);
}
function glPressedStep(t) {
  // the result: the rolls land A + 159 .. 174; the runner marks it (All 4 / 3 plants / failed) or it is left unmarked
  if (!GL.resultAsk && performance.now() > GL.pressT + (GLP.PUT.L0 + 20) * GL.rate) { GL.resultAsk = true; GL.msg = 'Spook done? Mark the result below (logged).'; glShow(); }
}
/* v309: the top trajectory's (k, b, R) carries (logged) */
function glTopKb() { if (!GL.states) return null; const T = GLP.trajectories(GL.states)[0]; if (!T) return null; const kb = []; GL.states.filter(x => x.key === T.key).forEach(x => (x.kb || [[x.k, x.b, x.R]]).forEach(v => kb.push(v)));
  const bs = [...new Set(kb.map(v => v[1]))]; return { p: +T.p.toFixed(3), b: bs.length === 1 ? bs[0] : null, bs, ks: [...new Set(kb.map(v => v[0]))], Rs: [...new Set(kb.map(v => v[2]))] }; }
function glMark(res) {
  if (!GL.plan) return; GL.result = res;
  const S = GL.states, top = S.slice().sort((a, b) => b.w - a.w)[0]; let pred = null;
  if (top) { const [s, nc] = GLP.advFrames(top.s, top.nc, GL.plan.A - top.M - (top.sh || 0)); pred = GLP.rolls(s, nc); }
  glLog('glResult', { result: res, qmin: glQmin(), hold: GL.hold, R: GL.R, pin: !!GL.pin, kb: glTopKb(), A: GL.plan.A, p3: +GL.plan.p3.toFixed(3), p4: +GL.plan.p4.toFixed(3), topRolls: pred, top: +glWeights().top.toFixed(3) });
  GL.row2 = { cls: res === 'fail' ? 'bad' : 'ok', text: ({ all4: 'all 4 fled ✓', plants3: '3 plants fled ✓', fail: 'failed' })[res] + ' · ' + glPlanText(GL.plan) }; glShow();
}
/* ---------- the panel and the route column ---------- */
function glBadge() {
  if (['reading', 'search'].includes(GL.st)) return { state: 'reading', text: 'READING LINE', why: 'Putrid Piranha laugh' };
  if (['carried', 'battle'].includes(GL.st)) return { state: 'reading', text: 'LINE READ', why: 'waiting for the battle' };
  if (['menu', 'planned', 'pressed'].includes(GL.st) && GL.states) { const W = glWeights(); return W.top >= 0.9 ? { state: 'ok', text: 'LOCKED', why: 'one state (' + Math.round(100 * W.top) + '%)' } : { state: 'doubt', text: 'NARROWING', why: W.n50 === 1 ? 'one state holds ' + Math.round(100 * W.top) + '%' : W.n50 + ' states hold half the weight' }; }
  if (GL.st === 'failed') return { state: 'no', text: 'NOT LOCKED', why: 'no read' };
  return { state: 'no', text: 'NOT LOCKED', why: 'watching for the laugh' };
}
function glRowHtml(i) { const r = i === 1 ? GL.row1 : GL.row2, cur = (GL.step || 0) === i - 1;
  return '<li class="glrow shkrow shk-' + r.cls + (cur ? ' shk-cur' : '') + '" data-gl="' + i + '" role="button" tabindex="0" title="' + (i === 1 ? 'Click: watch for the laugh again (hold B through it).' : 'Click: the route on the fight (the plan needs the laugh read first).') + '"><span class="shkt">' + r.text.replace(/[<>&]/g, '') + '</span></li>'; }
function glShow(light) {
  if (typeof document === 'undefined') return; const el = document.getElementById('gl-route'); if (!el) return;
  if (!light || !GL._shown) {
    const head = (i, h, en) => '<li class="glhead' + ((GL.step || 0) === i && (typeof GBR === 'undefined' || GBR.cur === 'put') ? ' on' : '') + '" data-gl="' + (i + 1) + '" role="button" tabindex="0"><b>' + h + '</b>' + (en ? ' <i class="note">' + en + '</i>' : '') + '</li>';
    el.innerHTML = (typeof gbRouteHtml === 'function' ? gbRouteHtml('pre') : '') + head(0, 'Putrid Piranha laugh (jan_15)', '"Gyahohohoho!"') + glRowHtml(1) + head(1, 'Putrid Piranhas: T1 Z → Bow, Spook', '') + glRowHtml(2) + (typeof gbRouteHtml === 'function' ? gbRouteHtml('post') : ''); GL._shown = true; }     // v312: the route in story order (glpb_live.js: Big Lantern Ghost, General Guy before; Lava Piranha, Crystal King after)
  const B = glBadge(), bb = document.getElementById('gl-badge'); if (bb) { bb.className = 'lockb ' + B.state; bb.dataset.state = B.state; const a = bb.querySelector('b'), s = bb.querySelector('small'); if (a.textContent !== B.text) a.textContent = B.text; if (s.textContent !== B.why) s.textContent = B.why; }
  const st = document.getElementById('gl-status'); if (st) { const txt = 'Laugh: ' + GL.row1.text + '\nFight: ' + GL.row2.text + (GL.msg ? '\n' + GL.msg : ''); if (st.textContent !== txt) st.textContent = txt; }
  const pl = document.getElementById('gl-plan'); if (pl) { const P = GL.plan; let txt = P ? glPlanText(P) : glWaitText() || '–';
    if (P) { const left = (P.tPress - performance.now()) / 1000; txt += left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : ''; if (!P.beeped) txt += ' · no beeps (too soon)'; }
    if (pl.textContent !== txt) pl.textContent = txt; }
  const rb = document.getElementById('gl-result'); if (rb) rb.hidden = !(GL.plan && ['pressed', 'planned'].includes(GL.st));
}
function glClick(i) {
  i = +i; GL.step = i - 1; glLog('glRoute', { row: i }); if (typeof GBR !== 'undefined') { GBR.cur = 'put'; if (typeof gbShow === 'function') setTimeout(gbShow, 0); }     // v312: a Putrid row puts the route there
  if (i === 1) { glReset('clicked'); GL.step = 0; }
  glShow();
}
if (typeof window !== 'undefined') {
  window.__gl = { hold: () => glHold(), qmin: () => glQmin(), kb: () => glTopKb(), G: () => GL, frame: (t, p) => glFrame(t, p), reset: w => glReset(w), click: i => glClick(i), mark: r => glMark(r), chain: (fr, rate) => glChain(fr, rate, GL_TB), solve: (h, c, k) => glSolve(h, c, k), plan: w => glPlan(w), weigh: () => glCoinWeigh(), show: () => glShow(), badge: () => glBadge() };
  try {
    const R = document.getElementById('gl-route');
    if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-gl]'); if (x) glClick(x.dataset.gl); });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-gl]'); if (x) { e.preventDefault(); glClick(x.dataset.gl); } }); }
    document.querySelectorAll('#gl-result [data-res]').forEach(b => b.addEventListener('click', () => glMark(b.dataset.res)));
    const A = document.getElementById('gl-aim'); if (A) { try { const v = localStorage.getItem('tot-gl-aim'); if (v && [...A.options].some(o => o.value === v)) A.value = v; } catch (e) {}
      A.addEventListener('change', () => { try { localStorage.setItem('tot-gl-aim', A.value); } catch (e) {} const m = glMode(); glLog('glAim', { mode: m.quick ? 'quick' : m.fast ? 'fast' : 'consistent', aim3: m.aim3 });
        // v306: a new mode replans (a beep series under way is kept); Fast <-> Consistent rebuilds the table (Fast's holds only its window)
        if (['menu', 'planned'].includes(GL.st) && GL.states && GL.tab && !(typeof beepsInFlight === 'function' && beepsInFlight())) {
          if (GL.plan) { GL.plan = null; GL.st = 'menu'; if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless mode' }); }
          GL.fastLate = false; if (GL.tabDone && GL.tab.fast === m.fast) glPlan('aim'); else glTable(); }
        glShow(); }); }
    // v309: the hold and the mash floor (kept per browser); the hold applies from the next laugh (a reading in progress is restarted)
    const Hd = document.getElementById('gl-hold'); if (Hd) { try { const v = localStorage.getItem('tot-gl-hold'); if (v === '0' || v === '1') Hd.checked = v === '1'; } catch (e) {}
      Hd.addEventListener('change', () => { try { localStorage.setItem('tot-gl-hold', Hd.checked ? '1' : '0'); } catch (e) {} glLog('glHold', { on: Hd.checked }); if (['off', 'watch', 'reading'].includes(GL.st)) glReset('hold setting'); }); }
    const Q = document.getElementById('gl-q'); if (Q) { try { const v = localStorage.getItem('tot-gl-q'); if (v && [...Q.options].some(o => o.value === v)) Q.value = v; } catch (e) {}
      Q.addEventListener('change', () => { try { localStorage.setItem('tot-gl-q', Q.value); } catch (e) {} glLog('glQmin', { qmin: glQmin() }); if (['menu', 'planned'].includes(GL.st) && GL.tabDone && !(typeof beepsInFlight === 'function' && beepsInFlight())) { if (GL.plan) { GL.plan = null; GL.st = 'menu'; if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless mash floor' }); } glPlan('qmin'); } }); }
  } catch (e) {}
}
