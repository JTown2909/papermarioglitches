//@ ChargeTime v275-v277: the shaking line before a fight, read off the capture and carried to the fight's first menu (charge_live/README.md
//@ v275). Included by page_template.html after fbp1_live.js; needs shared/shake_core.js (SHK), shared/shake_search.js (SHKSEARCH),
//@ charge_live/shake_carry.js (SHKC), charge_live/shake_data.js (SHK_DATA) and the page globals (CHG, chgSearch, chgMap, slog, ...).
/* The lines (README "Every RNG text shake in the game", rngtool/shake_map, section 7):
 *  - Final Bowser phase 1: Bowser's MSG_CH8_0082 "おおお...っ!" (kkj_25), 19 glyphs; carried by carry_fb1 (the printer from the capture's
 *    ink, the arena lightning's phases and the coin from the read's own gaps, the battle load on 3 lengths);
 *  - Jr. Troopa: MSG_CH8_005A page 2 (kpa_83), 17 glyphs, B held; carried by carry_nc on both load packings (no video / glide64);
 *  - Duplighosts: the fake Peach's MSG_CH8_002B (kpa_53, the 2nd hammer hit), 27 glyphs, B held; carried by carry_dup on both packings,
 *    every Heart Block sparkle phase; the menu frame from the status bar.
 * Stages (status line + log): shakeSeen -> shakeFrames (the frames read) -> shakeSearch (the 2^32 search, workers) -> shakeCands (the
 * carried menu states) -> at the T1 Charge: shakeCoin (Jr. / Duplighosts: the menu's shines weigh the states) -> shakeCharge (the Charge
 * searched on the carried stream first: its seeds only) -> shakeConfirm (the lock is on the carried stream) / shakeFallback (it is not, or
 * nothing came of the read: the Charge read as before). The read never replaces the Charge read: a carried window that does not lock
 * leaves the full search exactly as before (README v275 "Never worse").
 * Off: Settings "Read the shaking line" (s-shk) or window.__shakeOff = true. */
var SHK_BAR = { fb1: 20, jr: 20, dup: 20 }, SHK_BARMIN = { fb1: 150, jr: 250, dup: 200 }, SHK_DUPM = 3;     // the battle's status bar shows this many frames before the first menu (Final Bowser phase 1 render: bar 213, menu 233; Jr. / Duplighosts assumed the same: logged, shakeBar)
// rate: the menu -> T1 Charge steps a frame (v277: console 12-13 09:21, phase 1: 38 steps over the ~53 frames from the model's menu frame to the
// rays, 0.7 a frame: the lower bound went from 1.4 / 0.9 to 0.5)
var SHK_F = {
  fb1: { line: 'fb1', clip: 'draw', gmin: 1, gmax: 20, prof: 'fbp1', rate: [0.5, 2.6], pad: [100, 200], coin: false, name: 'Final Bowser phase 1', text: '"おおお…っ!"' },
  jr: { line: 'jr', clip: 'skip', gmin: 1, gmax: 40, prof: 'jr', rate: [0.5, 1.6], pad: [80, 200], coin: true, full: 7, name: 'Jr. Troopa', text: '"マリオっ 見つけたゼー"' },
  dup: { line: 'dup', clip: 'draw', gmin: 1, gmax: 40, prof: 'dup', rate: [0.5, 1.6], pad: [80, 200], coin: true, full: 3, name: 'Duplighosts', text: 'the fake Peach\'s "いやぁ~ん!"' } };
const SHK_FAM = 8, SHK_PRES = 0.6, SHK_DET = 0.4, SHK_MINP = 3, SHK_DOWN = 3, SHK_MAXF = 40, SHK_MAXWIN = 40000, SHK_STALE = 180000;
var SHKL = { st: 'off', fight: null, msg: '' };     // (var: chgShow can run before this file is evaluated)
const SHK_WASM = '/*SHK_WASM*/';
function shkOn() { if (typeof window === 'undefined' || window.__shakeOff || window.__hcPage) return false; const el = typeof $ === 'function' ? $('s-shk') : null; return !el || el.checked; }
function shkReset(fight, why) {
  if (SHKL.job) { try { SHKL.job.stop(); } catch (e) {} }
  Object.assign(SHKL, { st: fight ? 'watch' : 'off', fight: fight || null, msg: fight ? SHK_F[fight].name + ': watching for the shaking line ' + SHK_F[fight].text + ' (hold B through the text).' : '', why: why || null,
    last: null, pre: [], fr: [], ink: {}, t0: null, down: 0, sol: null, cands: null, tR: null, rate: null, bar: null, barUp: [], barOn: null, shines: [], job: null, win: null, used: null, done: false, seenT: null, readT: null });
}
shkReset(null);
const SHKL_LINES = {};
function shkLine(id) { if (!SHKL_LINES[id] && typeof SHK !== 'undefined' && typeof SHK_DATA !== 'undefined') SHKL_LINES[id] = SHK.lineOf(SHK_DATA.lines[id]); return SHKL_LINES[id]; }
/* which fight's line to watch: the first of Duplighosts / Jr. Troopa / Final Bowser phase 1 whose T1 Charge step is at or after the route's
 * step (the route reaches a fight's step at its Charge at the latest) */
function shkArmed() {
  if (typeof isRoute !== 'function' || !isRoute()) return null;
  // v277 (the runner: "integrate this to the normal boots no ace as well"): the same lines on every route. Final Bowser's first step: Ultra Boots'
  // phase 1 T1 Charge (fbp1), Normal Boots Goombario's phase 1 holding step (fbnbP1), the Normal Boots cap route's Power Bounce step (fbcap)
  const R = RT(), at = [['dup', R.findIndex(x => x.chg === 'dup')], ['jr', R.findIndex(x => x.chg === 'jr' && x.jr === 1)], ['fb1', R.findIndex(x => x.fbp1 || x.fbnbP1 || x.fbcap)]].filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]);
  for (const [f, i] of at) if (i >= routeStep) return f;
  return null;
}
const shkRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
// a Charge read, or a beep within 4 s: no picture work, no search start
const shkBusy = () => (typeof CHG !== 'undefined' && ['capture', 'search', 'maps'].includes(CHG.state)) || !!(st.plan && st.plan.tPress && st.plan.tPress - performance.now() < 4000 && st.plan.tPress > performance.now() - 1500);
/* a region in the renders' 1280x720 capture px (game picture at x 310, 3 px a game px) -> game px -> the capture through the page's raster
 * map (chgMap: 3.2637 x + 272.82, 3.3221 y - 31.09 on the route clips, with the runner's Charge area adjustment) -> 0..1 capture units. The
 * sample keeps the renders' scale (3 samples a game px), whatever the capture's. (v277, console clip 12-13 09:16 of the Duplighost line: the
 * text sits at exactly this map; the renders' own placement was 24 px left, 24 px low and 9-11% small) */
function shkBox(x, y, w, h) { const [SX, OX, SY, OY] = chgMap(), fx = X => (X - 310) / 3 * SX + OX, fy = Y => Y / 3 * SY + OY;
  const x0 = fx(x), y0 = fy(y); return { x: x0 / 1280, y: y0 / 720, w: (fx(x + w) - x0) / 1280, h: (fy(y + h) - y0) / 720 }; }
const SHK_CV = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function shkSample(b, w, h) { if (!SHK_CV) return null; if (SHK_CV.width !== w) SHK_CV.width = w; if (SHK_CV.height !== h) SHK_CV.height = h;
  const c = SHK_CV.getContext('2d', { willReadFrequently: true }); c.drawImage(V.src || V.video, ...region(b), 0, 0, w, h); return SHK.toGray(c.getImageData(0, 0, w, h).data, w * h); }
function shkGray(L) { const [x, y, w, h] = L.region, P = SHK.PAD; return shkSample(shkBox(x - P, y - P, w + 2 * P, h + 2 * P), L.W, L.H); }
// Final Bowser's bubble (print_watch.py's box 415, 52 .. 1165, 210) at half resolution: [ink (dark px), open (mostly bubble-bright)]
function shkInk() { const g = shkSample(shkBox(415, 52, 750, 158), 375, 79); if (!g) return null; let ink = 0, br = 0; for (let i = 0; i < g.length; i++) { if (g[i] < 110) ink++; if (g[i] > 180) br++; } return [ink, br / g.length > 0.6]; }
function shkChanged(a, b) { if (!b || a.length !== b.length) return true; let s = 0, n = 0; for (let i = 0; i < a.length; i += 7) { s += Math.abs(a[i] - b[i]); n++; } return s / n >= 0.6; }
const shkHex = s => (s >>> 0).toString(16).padStart(8, '0');
function shkSay(m) { SHKL.msg = m; if (typeof chgShow === 'function') chgShow(); }

/* ---------- every capture frame ---------- */
function shkFrame(t, present) {
  if (!shkOn()) { if (SHKL.st !== 'off') shkReset(null, 'off'); return; }
  const F = shkArmed();
  if (F !== SHKL.fight) { const now = performance.now(), wait = SHKL.fight && SHKL.cands && !SHKL.used && now - (SHKL.readT || 0) < SHK_STALE, shown = SHKL.fight && SHKL.judged && now - (SHKL.readT || 0) < 90000; if (!wait && !shown) shkReset(F, 'route'); }     // (a read's states wait for their Charge; its outcome stays on the panel a while)
  if (!SHKL.fight) return;
  if (SHKL.st === 'carried' || SHKL.st === 'search' || SHKL.st === 'carrying') shkBarWatch(t, present);
  if (SHKL.fight === 'fb1' && SHKL.t0 != null && !SHKL.inkDone) shkInkStep(t);
  if (SHKL.st === 'failed' && !SHKL.cands && performance.now() - (SHKL.readT || 0) > 5000) { const f = SHKL.fight; shkReset(f, 'retry'); SHKL.msg += ' (the last read failed)'; }     // a failed read (another bubble, a short look): watch again
  if (SHKL.st !== 'watch' && SHKL.st !== 'reading') return;
  if (shkBusy()) return;
  const L = shkLine(SHK_F[SHKL.fight].line); if (!L) return;
  const g = shkGray(L); if (!g) return;
  if (!shkChanged(g, SHKL.last)) return; SHKL.last = g;
  const det = SHK.detect(L, g); let pres = null, np = 0;
  if (det.score >= SHK_DET) { pres = SHK.presence(L, g, det); np = pres.sc.filter(v => v >= SHK_PRES).length; }
  if (SHKL.st === 'watch') {
    if (SHKL.fight === 'fb1') { const k = shkInk(); if (k) { SHKL.pre.push([t, k]); if (SHKL.pre.length > 6) SHKL.pre.shift(); } }
    if (np < SHK_MINP) return;
    SHKL.st = 'reading'; SHKL.t0 = t; SHKL.seenT = t; SHKL.rate = shkRate(); SHKL.fr = [];
    if (SHKL.fight === 'fb1') { for (const [tp, k] of SHKL.pre) SHKL.ink[Math.round((tp - t) / SHKL.rate)] = k; SHKL.pre = []; }
    slog('shakeSeen', { fight: SHKL.fight, score: +det.score.toFixed(3), glyphs: np, of: L.n, off: [det.ox, det.oy] });
    shkSay(SHK_F[SHKL.fight].name + ': shaking line seen, reading…');
  }
  if (np >= SHK_MINP) { SHKL.down = 0; SHKL.fr.push({ t, f: Math.round((t - SHKL.t0) / SHKL.rate), g, off: det, pres }); if (SHKL.fr.length >= SHK_MAXF) shkAnalyse('held'); return; }
  if (++SHKL.down >= SHK_DOWN) shkAnalyse('gone');
}
function shkInkStep(t) {
  const f = Math.round((t - SHKL.t0) / SHKL.rate); if (SHKL.ink[f] != null && f > 0) return;
  const k = shkInk(); if (k) SHKL.ink[f] = k;
  if (f > 400) { SHKL.inkDone = true; shkFb1Carry(); return; }
  if (f % 10 === 0) { const ev = SHKC.events(SHKL.ink, 67.5); if (ev.filter(e => e[1] === 'advance').length >= 3) { SHKL.inkDone = true; SHKL.ev = ev; slog('shakePrint', { fight: 'fb1', events: ev }); shkFb1Carry(); } }
}
function shkBarWatch(t, present) {
  if (present && !SHKL.barOn) { SHKL.barOn = t; if (SHKL.bar == null && SHKL.tR != null && t > SHKL.tR + SHK_BARMIN[SHKL.fight] * SHKL.rate) {     /* (a field bar right after the line is not the battle's) */ SHKL.bar = t; const f = (t - SHKL.tR) / SHKL.rate; slog('shakeBar', { fight: SHKL.fight, frame: +f.toFixed(1), menuModel: SHKL.Mmodel || null }); if (SHKL.fight === 'dup' && SHKL.sol) shkDupCarry(); } }
  if (!present && SHKL.barOn) { SHKL.barUp.push([SHKL.barOn, t]); SHKL.barOn = null; }
}
function shkShine(t) { if (SHKL && SHKL.fight && SHKL.cands) { SHKL.shines.push(t); if (SHKL.shines.length > 60) SHKL.shines.shift(); } }

/* ---------- the read: frames -> seed ---------- */
function shkFail(why, d) { SHKL.st = 'failed'; SHKL.done = true; slog('shakeFallback', Object.assign({ fight: SHKL.fight, why }, d || {})); shkSay(SHK_F[SHKL.fight].name + ': shaking line not used (' + why + '). The T1 Charge is read as usual.'); }
function shkAnalyse(why) {
  const FX = SHK_F[SHKL.fight], L = shkLine(FX.line), fr = SHKL.fr;
  SHKL.st = 'search'; SHKL.readT = performance.now();
  const P = SHK.plan(L, fr, { clip: FX.clip });
  const info = { fight: SHKL.fight, why, frames: fr.length, span: fr.length ? fr[fr.length - 1].f - fr[0].f + 1 : 0, chain: P.chain ? P.chain.map(c => [c.f, c.list.length, c.nvis]) : null, nAbs: P.nAbs || 0, ref: P.ref };
  slog('shakeFrames', info);
  if (P.fail || !(P.nAbs >= 12)) return shkFail(P.fail || 'too few shake bits (' + (P.nAbs || 0) + ')', info);
  const go = () => {
    if (shkBusy()) { setTimeout(go, 500); return; }
    shkSay(FX.name + ': searching the seed (' + P.chain.length + ' frames, ' + P.nAbs + ' bits)…');
    const t1 = performance.now(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), P.cons, { cap: 200000 }) : null;
    if (!J) return shkFail('no worker / kernel for the search', info);
    SHKL.job = J;
    J.done.then(hits => {
      SHKL.job = null; if (hits == null || SHKL.st !== 'search') return;
      const sols = []; for (const h of hits) { for (const s of SHK.verify(h, P.chain, P.A, P.ref, P.eq, FX.gmin, FX.gmax, 4, L.n)) sols.push(s); if (sols.length > 32) break; }
      slog('shakeSearch', { fight: SHKL.fight, hits: hits.length, seeds: sols.length, ms: Math.round(performance.now() - t1), first: sols.slice(0, 4).map(s => shkHex(s.s[0])), gaps: sols.slice(0, 2).map(s => s.gaps) });
      if (!sols.length) return shkFail('no seed fits the frames read', { hits: hits.length });
      if (sols.length > 32) return shkFail(sols.length + ' seeds fit (too few frames)');
      SHKL.sol = sols; SHKL.chain = P.chain;
      if (SHKL.fight === 'fb1') { SHKL.st = 'carrying'; shkSay(FX.name + ': seed read (' + sols.map(s => shkHex(s.s[0])).join(', ') + '); waiting for the text to end…'); shkFb1Carry(); }
      else if (SHKL.fight === 'jr') shkJrCarry();
      else { SHKL.st = 'carrying'; shkDupR(); shkSay(FX.name + ': seed read (' + sols.map(s => shkHex(s.s[0])).join(', ') + '); carried at the battle\'s status bar…'); if (SHKL.bar != null) shkDupCarry(); }
    });
  };
  go();
}
/* the steps from the chain's first block start to a seed (<= max) */
function shkSteps(a, b, max) { let x = a >>> 0; const t = b >>> 0; for (let i = 0; i <= max; i++) { if (x === t) return i; x = SHK.adv(x); } return -1; }
function shkCandsDone(cands, d) {
  SHKL.cands = cands; SHKL.st = 'carried'; SHKL.carriedT = performance.now();
  const distinct = new Set(cands.map(c => c.s)).size, steps = cands.map(c => c.st);
  slog('shakeCands', Object.assign({ fight: SHKL.fight, states: cands.length, seeds: distinct, steps: [Math.min(...steps), Math.max(...steps)], M: [Math.min(...cands.map(c => c.M)), Math.max(...cands.map(c => c.M))] }, d || {}));
  const fed = !(SHKL.fight === 'fb1' && shkFbNoRead());     // Normal Boots: phase 1's Super Charge is not read (fbnbHold drops it; the cap route has no phase 1 step)
  if (!fed) slog('shakeNoConsumer', { fight: SHKL.fight, boots: typeof bootsNow === 'function' ? bootsNow() : null, why: 'no phase 1 Charge read on this route: the carried states are logged only' });
  shkSay(SHK_F[SHKL.fight].name + ': seed carried to the first menu (' + cands.length + ' states, ' + distinct + ' seeds). ' + (fed ? 'The T1 Charge is searched on them first' + (SHK_F[SHKL.fight].coin ? '; the menu\'s shines weigh them' : '') + '.' : 'This route reads no phase 1 Charge, so they are only logged (for the clip checks).'));
}
/* Final Bowser phase 1: the printing from the bubble's ink (B held / A mashed), the read frame R, the lightning phases and the coin from the
 * read's gaps, then the carry on the 3 load lengths (TM - A3 = 109 .. 111 ticks; the menu frame M = TM - 2) */
function shkFb1Carry() {
  if (SHKL.st !== 'carrying' || !SHKL.sol || !SHKL.inkDone) return;
  const D = SHK_DATA, mb = SHKC.hexb(D.msg['130082']), sp = D.specs.fb1, out = [], tried = [];
  for (let R = -3; R <= 1; R++) {     // R: the frame (from the first one read) where page 1 starts printing
    const ink = {}; for (const k in SHKL.ink) ink[+k - R] = SHKL.ink[k];
    const ev = SHKC.events(ink, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); if (adv.length < 3) { tried.push([R, 'advances ' + adv.length]); continue; }
    let P = SHKC.toInputs(ev); P = SHKC.refine(P, ev, mb, -1);
    const [A1, A2, A3] = adv, pr = SHKC.printingFb1(D, t => P[t] || [false, false, false], A1, A2);
    for (const sol of SHKL.sol) {
      const ticks = SHKL.chain.map(c => c.f - R); if (ticks[0] < 0) continue;
      const ph = SHKC.phasesFb1(ticks, sol.s, pr.shake, pr.speech); tried.push([R, ph.length]);
      for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of ph) { const r = SHKC.carryFb1(sp, sol.s[0], nc, p5, p30, A1, A2, A3, A3 + TMo, pr.shake, pr.speech, ticks[0]);
        out.push({ s: r[0], nc: r[1], st: r[2], M: A3 + TMo - 2, R, base: sol.s[0] >>> 0, ph: [p5, p30, nc], A: [A1, A2, A3] }); }
    }
  }
  if (!out.length) return shkFail('the printing / lightning model fits none of the frames read', { tried });
  const R0 = out[0].R; SHKL.tR = SHKL.t0 + R0 * SHKL.rate; SHKL.Mmodel = [Math.min(...out.map(c => c.M)), Math.max(...out.map(c => c.M))];
  shkCandsDone(shkDedupe(out), { R: [...new Set(out.map(c => c.R))], A: out[0].A, tried });
}
function shkFbNoRead() { return typeof isRoute === 'function' && isRoute() && !RT().some(x => x.fbp1); }
function shkDedupe(a) { const m = new Map(); for (const c of a) { const k = c.s + ':' + c.nc + ':' + c.M + ':' + c.base; if (!m.has(k)) m.set(k, c); } return [...m.values()]; }
/* Jr. Troopa (B held): R = the frame page 2 is complete - 7; the seed before the last read frame's emulator frame F1; both packings, the
 * menu on G + 66 .. 72 (the load's grid: 68-70 no video, 69-71 glide64, +-1) */
function shkJrCarry() {
  const ch = SHKL.chain, L = shkLine('jr'), full = ch.find(c => c.nvis === L.n);
  if (!full) return shkFail('page 2 never complete on one frame (B not held?)');
  const R = full.f - SHK_F.jr.full, out = [];
  if (ch[0].f - R < 5 || ch[ch.length - 1].f - R > 10) return shkFail('the line was up too long for the B-held model (A presses?)', { from: ch[0].f - R, to: ch[ch.length - 1].f - R });
  for (const sol of SHKL.sol) {
    const j = ch.length - 1, F1 = ch[j].f - R, s = SHK.bitsN(sol.s[j], 2 * ch[j].list.length)[1], st0 = shkSteps(sol.s[0], s, 4000);
    for (const k of ['jr', 'jr_v']) { const sp = SHK_DATA.specs[k];
      for (let M = sp.G + 66; M <= sp.G + 72; M++) for (let nc = F1; nc < F1 + 48; nc++) { const r = SHKC.carryNc(sp, s, nc, M, F1); out.push({ s: r[0], nc: r[1], st: st0 + r[2], M, R, base: sol.s[0] >>> 0, spec: k }); } }
  }
  SHKL.tR = SHKL.t0 + R * SHKL.rate; SHKL.Mmodel = [SHK_DATA.specs.jr.G + 68, SHK_DATA.specs.jr_v.G + 71];
  shkCandsDone(shkDedupe(out), { R });
}
/* Duplighosts (B held): R = the frame all 27 glyphs show - 3; the menu M from the status bar (+-SHK_DUPM), H = M - 150 - (M - G); every sparkle
 * phase, next coin and load variant of both packings, in slices */
function shkDupR() { const ch = SHKL.chain, L = shkLine('dup'), full = ch.find(c => c.nvis === L.n); if (!full) return false; SHKL.dupR = full.f - SHK_F.dup.full; SHKL.tR = SHKL.t0 + SHKL.dupR * SHKL.rate; return true; }
function shkDupCarry() {
  if (SHKL.st !== 'carrying' || SHKL.dupJob) return;
  if (SHKL.dupR == null && !shkDupR()) return shkFail('the line never complete on one frame (B not held?)');
  const R = SHKL.dupR, ch = SHKL.chain, F0 = ch[0].f - R; if (F0 < 0 || F0 > 6) return shkFail('the line was up too long for the B-held model (A presses?)', { F0 });
  const Mb = Math.round((SHKL.bar - SHKL.tR) / SHKL.rate) + SHK_BAR.dup, jobs = [];
  for (const sol of SHKL.sol) for (const k of ['dup', 'dup_v']) { const sp = SHK_DATA.specs[k];
    for (let M = Mb - SHK_DUPM; M <= Mb + SHK_DUPM; M++) for (const d in sp.loads) { const H = M - sp.GH - +d; if (H < sp.Hmin) continue; for (let lv = 0; lv < sp.loads[d].length; lv++) for (let TP = 1; TP <= 50; TP++) jobs.push([sol, k, M, H, lv, TP]); } }
  const out = [], t1 = performance.now(); let i = 0; SHKL.dupJob = true; SHKL.Mmodel = [Mb - SHK_DUPM, Mb + SHK_DUPM];
  const slice = () => {
    if (SHKL.st !== 'carrying') return; const te = performance.now() + 12;
    while (i < jobs.length && performance.now() < te) { const [sol, k, M, H, lv, TP] = jobs[i++], sp = SHK_DATA.specs[k];
      for (let nc = F0; nc < F0 + 48; nc++) { const r = SHKC.carryDup(sp, sol.s[0], nc, H, M, TP, F0, 0, lv); if (r) out.push({ s: r[0], nc: r[1], st: r[2], M, R, base: sol.s[0] >>> 0, spec: k, H, TP }); } }
    if (i < jobs.length) { setTimeout(slice, shkBusy() ? 200 : 0); return; }
    SHKL.dupJob = false; shkCandsDone(shkDedupe(out), { R, Mbar: Mb, ms: Math.round(performance.now() - t1) });
  };
  slice();
}

/* ---------- at the T1 Charge ---------- */
/* Jr. Troopa / Duplighosts: each carried state's coin on the menu (coin + step a frame) against the shines seen from the menu to the Charge:
 * a state with a shine the coin did not show (the bar up), or a shine seen that it does not have, is dropped; none left = all kept */
function shkCoin(tTrig) {
  const C = SHKL.cands, rate = SHKL.rate, tR = SHKL.tR, keep = [], seen = SHKL.shines.filter(x => x > tR);
  const barAt = t => SHKL.barUp.some(([a, b]) => t >= a + 200 && t <= b - 200) || (SHKL.barOn != null && t >= SHKL.barOn + 200);
  let best = 0;
  for (const c of C) {
    const tM = tR + c.M * rate, n = Math.max(0, Math.floor((tTrig - tM) / rate) - 20); if (n <= 0) { keep.push(c); continue; }
    const pred = SHKC.menuCoins(c.s, c.nc, Math.ceil(n / 24) + 2).filter(([f]) => f < n), pt = pred.filter(p => p[1]).map(p => tM + (p[0] + 6) * rate);
    let match = 0, bad = 0, err = 0;
    for (const x of pt) { const y = seen.find(y => y - x >= -2.5 * rate && y - x <= 5.5 * rate); if (y != null) { match++; err += Math.abs(y - x); } else if (barAt(x)) bad++; }
    for (const y of seen) if (y > tM + 4 * rate && y < tM + (n + 6) * rate && !pt.some(x => y - x >= -2.5 * rate && y - x <= 5.5 * rate)) bad++;
    if (!bad) { keep.push(Object.assign({}, c, { match, err: match ? err / match : 1e9 })); best = Math.max(best, match); }
  }
  // the same game state carried to different menu frames (a seed one frame's draws on, its menu a frame later) is one state: compared on
  // the latest menu frame of those kept
  const Mx = Math.max(...keep.map(c => c.M)), proj = c => { let s = c.s >>> 0, nc = c.nc; for (let f = 0; f < Mx - c.M; f++) { if (f === nc) { const r = SHKC.rint(s, 100); s = r[0]; nc = f + (r[1] >= 70 ? 48 : 24); } s = SHKC.rint(s, 1)[0]; } return s + ':' + (nc - (Mx - c.M)); };
  // a shine's time is read to +-2 frames, so states one or two frames apart on the same stream fit alike (the Charge tells them apart): the
  // coin confirms the carry when every state kept lies within SHK_FAM steps of the best-timed one on the stream
  const P = keep.map(c => proj(c).split(':').map(Number)), seeds = new Set(P.map(x => x.join(':'))).size, info = { fight: SHKL.fight, states: C.length, kept: keep.length, seeds, shines: seen.length, matched: best };
  info.top = keep.slice().sort((a, b) => b.match - a.match || a.err - b.err).slice(0, 12).map(c => shkHex(c.s) + '+' + c.nc + '@' + c.M + ':' + c.match + '/' + Math.round(c.err));
  slog('shakeCoin', info);
  if (keep.length && best >= 1) {
    let bi = 0; keep.forEach((c, i) => { if (c.match > keep[bi].match || (c.match === keep[bi].match && c.err < keep[bi].err)) bi = i; });
    const near = (a, b) => { let x = a >>> 0, y = a >>> 0; for (let k = 0; k <= SHK_FAM; k++) { if (x === b || y === b) return true; x = SHK.adv(x); y = SHK.back(y); } return false; }, fam = P.every(p => near(P[bi][0], p[0] >>> 0));
    if (fam) { const c = keep[bi]; info.confirmed = shkHex(c.s); slog('shakeCoinConfirm', { fight: SHKL.fight, seed: info.confirmed, nc: c.nc, M: c.M, matched: c.match, errMs: Math.round(c.err), family: keep.length }); SHKL.coinOk = info.confirmed; } }
  return keep.length ? keep : C;
}
/* the T1 Charge's window on the carried stream: every state's steps from the read + the menu -> Charge frames at FX.rate steps a frame
 * (+ pad), merged -> { cands (seeds), set, ranges, base } or null */
function shkChargeWin(pid, tTrig) {
  if (!shkOn() || !SHKL.fight || !SHKL.cands || SHKL.used || SHK_F[SHKL.fight].prof !== pid) return null;
  if (tTrig - (SHKL.carriedT || 0) > SHK_STALE) { slog('shakeFallback', { fight: SHKL.fight, why: 'the carried states are too old for this Charge' }); SHKL.used = true; return null; }
  const FX = SHK_F[SHKL.fight], C = FX.coin ? shkCoin(tTrig) : SHKL.cands, rate = SHKL.rate, byBase = new Map();
  for (const c of C) { const n = (tTrig - (SHKL.tR + c.M * rate)) / rate; if (n < -10) continue; const lo = Math.max(0, Math.floor(c.st + FX.rate[0] * Math.max(0, n) - FX.pad[0])), hi = Math.ceil(c.st + FX.rate[1] * Math.max(0, n) + FX.pad[1]);
    if (!byBase.has(c.base)) byBase.set(c.base, []); byBase.get(c.base).push([lo, hi]); }
  const cands = [], set = new Set(), ranges = [];
  for (const [base, iv] of byBase) { iv.sort((a, b) => a[0] - b[0]); const R = []; for (const r of iv) { const L = R[R.length - 1]; if (L && r[0] <= L[1] + 1) L[1] = Math.max(L[1], r[1]); else R.push(r.slice()); }
    for (const [lo, hi] of R) { let x = SHK.fwdN(base, lo); for (let i = lo; i <= hi && cands.length < SHK_MAXWIN; i++) { cands.push(x); set.add(x); x = SHK.adv(x); } ranges.push([shkHex(base), lo, hi]); } }
  if (!cands.length) return null;
  SHKL.win = { set, ranges, n: cands.length, states: C.length }; SHKL.used = true;
  return { cands, ranges, states: C.length };
}
async function shkTry(maps, W) {
  const t0 = performance.now(), near = typeof gapfNear === 'function' ? gapfNear : (a => new Set([a >>> 0]));
  shkSay(SHK_F[SHKL.fight].name + ': the T1 Charge searched on the carried stream (' + W.cands.length + ' seeds)…');
  const r = await chgSearch(maps, { cands: W.cands, stream: true, m2: W.cands.length }), T = r.top, T0 = T && T[0]; let q = 0;
  if (T0) { const N0 = near(T0.seed), b = T.slice(1).find(x => x.sc > -1e29 && !N0.has(x.seed >>> 0)); q = T0.sc / (b && b.sc > 0 ? b.sc : 1); }
  const min = r.fb1 && typeof FBS_MIN === 'number' ? FBS_MIN : CHG_MIN, ok = !!T0 && T0.sc >= min && q >= (r.fb1 ? GAPF_RATIO_FB : GAPF_RATIO);
  const info = { fight: SHKL.fight, seeds: W.cands.length, states: W.states, ranges: W.ranges.length, ms: Math.round(performance.now() - t0), locked: ok, best: T0 ? Math.round(T0.sc) : null, ratio: +q.toFixed(2), seed: T0 ? shkHex(T0.seed) : null };
  if (CHG.info) CHG.info.shake = info; slog('shakeCharge', info);
  if (!ok) return null;
  const N0 = near(T0.seed); r.top = [T0].concat(T.slice(1).filter(x => !N0.has(x.seed >>> 0)));
  r.stream = { steps: null, ratio: +q.toFixed(2), shift: 0, gap: 'shake' }; return r;
}
// after the Charge's search (chgSolve): was its lock on the carried stream?
function shkAfterSolve(res) {
  if (!SHKL.win || SHKL.judged) return; SHKL.judged = true;
  const a = res && res.top && res.top[0], locked = typeof chgLockOk === 'function' ? chgLockOk(res, !!(res && res.fb1)) : !!a, inW = !!a && SHKL.win.set.has(a.seed >>> 0);
  const d = { fight: SHKL.fight, locked, seed: a ? shkHex(a.seed) : null, inWindow: inW, how: res && res.stream && res.stream.gap === 'shake' ? 'carried' : 'full', coin: SHKL.coinOk || null };
  if (locked && inW) { SHKL.st = 'confirmed'; slog('shakeConfirm', d); shkSay(SHK_F[SHKL.fight].name + ': the T1 Charge locked on the carried stream (' + d.seed + (d.how === 'carried' ? ', searched there first' : '') + '): the shaking line\'s read is confirmed.'); }
  else { SHKL.st = 'fallback'; slog('shakeFallback', Object.assign({ why: locked ? 'the Charge locked off the carried stream' : 'the Charge did not lock' }, d)); shkSay(SHK_F[SHKL.fight].name + ': ' + (locked ? 'the Charge locked off the carried stream: the Charge read is used (as before).' : 'the Charge did not lock on the carried stream either: as before.')); }
}
function shkStatus() { if (!SHKL || !SHKL.fight || !SHKL.msg || !shkOn()) return ''; return '<br><span class="note">Shaking line: ' + SHKL.msg.replace(/[<>&]/g, '') + '</span>'; }
if (typeof window !== 'undefined') {
  window.__shk = { S: SHKL, F: SHK_F, frame: (t, p) => shkFrame(t, p), analyse: w => shkAnalyse(w), win: (pid, t) => shkChargeWin(pid, t), coin: t => shkCoin(t), reset: f => shkReset(f), armed: () => shkArmed(), shine: t => shkShine(t), afterSolve: r => shkAfterSolve(r), tryWin: (maps, W) => shkTry(maps, W), fb1Carry: () => shkFb1Carry(), dupCarry: () => shkDupCarry(), BAR: SHK_BAR, box: (x, y, w, h) => shkBox(x, y, w, h) };
  try { const el = document.getElementById('s-shk'); if (el) { const v = localStorage.getItem('tot-shkread'); if (v != null) el.checked = v === '1'; el.addEventListener('change', () => { try { localStorage.setItem('tot-shkread', el.checked ? '1' : '0'); } catch (e) {} slog('shakeSetting', { on: el.checked }); }); } } catch (e) {}
}
