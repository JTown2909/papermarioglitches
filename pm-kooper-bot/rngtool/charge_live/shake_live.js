//@ ChargeTime v275-v277 (v283: every line watched at once, told apart by its own glyphs; v303: Mario's battle entry weighs phase 1's states): the shaking line before a fight, read off the capture and carried to the fight's first menu (charge_live/README.md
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
var SHK_BAR = { fb1: 20, jr: 20, dup: 20 }, SHK_BARMIN = { fb1: 150, jr: 250, dup: 200 }, SHK_DUPM = 3, SHK_BARMAX = { fb1: 1e9, jr: 1e9, dup: 900 }, SHK_DUPWAIT = 2500;     // the battle's status bar shows this many frames before the first menu (Final Bowser phase 1 render: bar 213, menu 233; Jr. / Duplighosts assumed the same: logged, shakeBar)
// rate: the menu -> T1 Charge steps a frame (v277: console 12-13 09:21, phase 1: 38 steps over the ~53 frames from the model's menu frame to the
// rays, 0.7 a frame: the lower bound went from 1.4 / 0.9 to 0.5)
var SHK_F = {
  fb1: { line: 'fb1', clip: 'draw', gmin: 1, gmax: 20, prof: 'fbp1', rate: [0.5, 2.6], pad: [100, 200], coin: false, name: 'Final Bowser phase 1', text: '"おおお…っ!"' },
  jr: { line: 'jr', clip: 'skip', gmin: 1, gmax: 40, prof: 'jr', rate: [0.5, 1.6], pad: [80, 200], coin: true, full: 7, name: 'Jr. Troopa', text: '"マリオっ 見つけたゼー"' },
  dup: { line: 'dup', clip: 'draw', gmin: 1, gmax: 40, prof: 'dup', rate: [0.5, 1.6], pad: [80, 200], coin: true, full: 3, name: 'Duplighosts', text: 'the fake Peach\'s "いやぁ~ん!"' } };
const SHK_REARM = 5000, SHK_FAM = 8, SHK_PRES = 0.6, SHK_DET = 0.4, SHK_DET0 = 0.3, SHK_MINP = 3, SHK_DOWN = 3, SHK_MAXF = 40, SHK_MAXWIN = 40000, SHK_STALE = 180000;
var SHKL = { st: 'off', fight: null, msg: '' };     // (var: chgShow can run before this file is evaluated)
// v283: the shaking lines' US English text (the route's status lines; the runner: keep the ghosts' short) and each fight's read status
var SHK_EN = { fb1: '"Uuuuaaaaahhhhh!!!!!! Yes!!!"', jr: '"I found you, Mario!!!!!"', dup: '"No!! Ow! Stop it!"' };
var SHKR = { dup: null, jr: null, fb1: null };
const SHK_WASM = '/*SHK_WASM*/';
function shkOn() { if (typeof window === 'undefined' || window.__shakeOff || window.__hcPage) return false; const el = typeof $ === 'function' ? $('s-shk') : null; return !el || el.checked; }
function shkReset(fight, why) {
  if (SHKL.job) { try { SHKL.job.stop(); } catch (e) {} }
  // v283: fight null = watching every line (the route only sets the order the lines are tried in); a fight = a read of that line
  Object.assign(SHKL, { st: 'watch', fight: fight || null, msg: fight ? SHK_F[fight].name + ': watching for the shaking line ' + SHK_F[fight].text + ' (hold B through the text).' : 'watching for the shaking lines (hold B through the text).', why: why || null,
    last: null, lastC: {}, pre: [], fr: [], pf: [], ink: {}, t0: null, down: 0, sol: null, cands: null, tR: null, rate: null, bar: null, barUp: [], barOn: null, shines: [], job: null, win: null, used: null, done: false, seenT: null, readT: null, judged: false, coinOk: null, inkDone: false, ev: null, dupR: null, dupJob: false, dupRun: null, dupRush: false, dupRushMs: null, dupWait: null, Mmodel: null, chain: null, carriedT: null, rej: {}, ea: null, ent: null, entA3: null, entW: null });
  if (typeof shkRouteShow === 'function') shkRouteShow();
}
shkReset(null);
const SHKL_LINES = {};
function shkLine(id) { if (!SHKL_LINES[id] && typeof SHK !== 'undefined' && typeof SHK_DATA !== 'undefined') SHKL_LINES[id] = SHK.lineOf(SHK_DATA.lines[id]); return SHKL_LINES[id]; }
/* which fight's line to watch. v286 (the runner: "it's not possible to encounter these lines out of order, which is why i suggested they be their
 * own tabs so it wouldnt attempt to read something that's still minutes away"): only the line of the fight whose T1 step the route is on (the
 * route moves there when the fight before ends; the line plays before that fight's T1 Charge). Each line is a clickable row of the route just
 * above its fight (shkRowHtml): clicking it puts the route on that fight's T1 and arms the line again. v277: the same lines on every route
 * (Final Bowser's first step: Ultra Boots' phase 1 T1 Charge fbp1, Normal Boots Goombario's phase 1 holding step fbnbP1, the cap route's fbcap) */
function shkArmed() {
  if (typeof isRoute !== 'function' || !isRoute() || typeof routeStep !== 'number') return null;
  for (const id of ['dup', 'jr', 'fb1']) if (shkT1(id) === routeStep) return id;
  return null;
}
// the runner clicked a line's row: the route on that fight's T1, the line watched again
function shkArm(id) {
  const i = shkT1(id); if (i < 0) return;
  slog('shakeArm', { fight: id, from: typeof routeStep === 'number' ? routeStep : null, to: i, why: 'clicked' });
  if (typeof setStep === 'function' && routeStep !== i) setStep(i);
  if (!(SHKL.fight === id && ['reading', 'search', 'carrying'].includes(SHKL.st))) { shkReset(null, 'armed'); SHKR[id] = null; }
  SHKL.visit = { id, step: i, t: performance.now() };
  if (typeof applyProfile === 'function') try { applyProfile(); } catch (e) {}
  shkRouteShow();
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

/* ---------- every capture frame ----------
 * v283 (console 12-13 09:48: the fake Peach's line played while the route still sat on Jr. T2 from the attempt before: not read; 09:48 / 10:08:
 * the Bowser door's "うおおお…ぉっ!" in the same bubble started a false phase 1 read; 10:08: Jr.'s line came 47 s after the Duplighosts' confirm
 * and the panel's 90 s hold kept the Duplighost read on, so Jr. was never watched): in Any% (No ACE) on the route, every line is watched at once
 * whatever the route's step (the route's own fight first). A line counts as seen only on its own glyphs: its first glyph and an unbroken run
 * from it, median NCC 0.8+ (SHK.gate). Seen, it binds the read to its fight; a route still on a later fight (the attempt before) is moved to that
 * fight's T1 once the read's seed is found (shakeRouteMove). Each line is looked at on a 1/3-scale sample; the full sample and the glyph
 * matching only run when that finds the line. Any state but a read in progress (reading / search / carrying) keeps watching, so a false or
 * failed read never holds up the next line. */
function shkCat() { return typeof catOther === 'function' ? !catOther() : true; }
function shkSmall(L) { const [x, y, w, h] = L.region, P = SHK.PAD; return shkSample(shkBox(x - P, y - P, w + 2 * P, h + 2 * P), Math.floor(L.W / 3), Math.floor(L.H / 3)); }
function shkRej(id, t, why, d) { const r = SHKL.rej || (SHKL.rej = {}); if (r[id] && t - r[id] < 2000) return; r[id] = t; slog('shakeReject', Object.assign({ line: id, why, route: shkArmed() }, d || {})); }
// a line's picture -> { g, det, pres, np, gate } or null (not the line)
function shkLook(id, t, start) {
  const L = shkLine(SHK_F[id].line); if (!L) return null;
  if (start) { const gs = shkSmall(L); if (!gs) return null; if (!shkChanged(gs, SHKL.lastC[id])) return { same: true }; SHKL.lastC[id] = gs; if (SHK.detectSmall(L, gs) < SHK_DET - 0.1) return null; }     // (every line on every changed picture: a game frame is 2 pictures, the copy skipped here; the printing frame is worth its bits)
  const g = shkGray(L); if (!g) return null;
  const det = SHK.detect(L, g); if (det.score < SHK_DET0) return { g, det, np: 0 };     // (a printing frame scores lower: the gate decides)
  const pres = SHK.presence(L, g, det), np = pres.sc.filter(v => v >= SHK_PRES).length, gate = SHK.gate(pres, { start, min: SHK_MINP });
  return { g, det, pres, np, gate };
}
function shkFrame(t, present) {
  if (!shkOn() || !shkCat() || !(typeof isRoute === 'function' && isRoute())) { if (SHKL.st !== 'off') { shkReset(null, 'off'); SHKL.st = 'off'; } return; }
  if (SHKL.st === 'off') shkReset(null, 'on');
  if (SHKL.fight && (SHKL.st === 'carried' || SHKL.st === 'search' || SHKL.st === 'carrying')) shkBarWatch(t, present);
  if (SHKL.fight === 'fb1' && SHKL.t0 != null && !SHKL.inkDone && ['reading', 'search', 'carrying'].includes(SHKL.st)) shkInkStep(t);
  if (SHKL.fight === 'fb1' && SHKL.inkDone && !SHKL.ent && ['search', 'carrying', 'carried'].includes(SHKL.st)) shkEntryStep(t);     // v303: Mario's battle entry
  if (SHKL.fight && SHKL.cands && !SHKL.used && performance.now() - (SHKL.carriedT || 0) > SHK_STALE && SHKL.st === 'carried') { slog('shakeFallback', { fight: SHKL.fight, why: 'no Charge for this fight within ' + SHK_STALE / 1000 + ' s of the carry' }); shkMark(SHKL.fight, 'bad', 'not used (no Charge came)'); shkReset(null, 'stale'); }
  if (shkBusy()) return;
  if (SHKL.st === 'reading') return shkReadStep(t);
  // v304 (console 12-17 16:35: a Duplighost read from the attempt before waited for its battle's bar; the line played again 16 s later and was never
  // looked at): a Duplighost read still waiting for its bar keeps watching, and the line again supersedes it
  if (SHKL.st === 'search' || (SHKL.st === 'carrying' && !(SHKL.fight === 'dup' && !SHKL.dupJob && SHKL.bar == null))) return;
  // watching (also while a read waits for its Charge or after one failed: a new line start supersedes it)
  if (SHKL.fight === 'fb1' || shkArmed() === 'fb1') { const k = shkInk(); if (k) { SHKL.pre.push([t, k]); if (SHKL.pre.length > 6) SHKL.pre.shift(); } }
  const arm = shkArmed();
  // a new visit of a line's step (the route came onto that fight's T1): its route line back to watching (unless a read of it is on)
  if (arm && !(SHKL.visit && SHKL.visit.id === arm && SHKL.visit.step === routeStep)) { SHKL.visit = { id: arm, step: routeStep, t: performance.now() }; if (!(SHKL.fight === arm && SHKL.cands)) { SHKR[arm] = null; shkRouteShow(); } slog('shakeArm', { fight: arm, step: routeStep, why: 'route' });
    // v295: a read of this line already judged at an earlier T1 Charge (the attempt before) is done with: this visit watches the line afresh
    if (SHKL.fight === arm && ['confirmed', 'fallback'].includes(SHKL.st)) { slog('shakeRearm', { fight: arm, was: SHKL.st, why: 'route' }); SHKR[arm] = null; shkReset(null, 'new visit'); shkRouteShow(); } }
  if (!arm) { if (SHKL.visit) { SHKL.visit = null; shkRouteShow(); } return; }
  /* v295 (console 12-14 14:42, log 6bd1: the Duplighosts' fake Peach line played again 6 s after the log was erased, the route still on their T1 from
   * the attempt before, whose read had been confirmed at its T1 Charge: "this line's T1 Charge is done" returned here, so the new line was never
   * looked at, and the T1 Charge logged shakeNoRead "the read gave no states"): a judged read (confirmed / fallback) only holds the watcher for
   * SHK_REARM ms after its Charge; a start of the same line after that is a new attempt of the fight and is read */
  if (SHKL.fight === arm && ['confirmed', 'fallback'].includes(SHKL.st) && performance.now() - (SHKL.judgedT || 0) < SHK_REARM) return;
  for (const id of [arm]) {
    if (SHKL.fight === id && SHKL.lastSeen && t - SHKL.lastSeen < 1500) continue;     // the same line still up after its own read ended (A presses): not a new start
    const r = shkLook(id, t, true); if (!r || r.same || !r.pres) continue;
    if (r.np < SHK_MINP) continue;
    if (!r.gate.ok) { shkRej(id, t, r.gate.why, { score: +r.det.score.toFixed(3), glyphs: r.np, of: r.pres.sc.length, run: r.gate.run, med: r.gate.med, sc: r.pres.sc.map(v => +v.toFixed(2)) }); continue; }
    return shkStart(id, t, r);
  }
}
function shkStart(id, t, r) {
  const prev = SHKL.fight && SHKL.st !== 'watch' && SHKL.st !== 'failed' ? { fight: SHKL.fight, st: SHKL.st, used: !!SHKL.used } : null;
  if (prev && SHKL.cands && !SHKL.used) slog('shakeSuperseded', Object.assign({ by: id }, prev));
  if (prev && prev.st === 'carrying') slog('shakeRearm', { fight: id, was: prev.st, wasFight: prev.fight, why: 'the line again while the last read waited for its battle (an earlier attempt)' });
  if (prev && ['confirmed', 'fallback'].includes(prev.st)) slog('shakeRearm', { fight: id, was: prev.st, wasFight: prev.fight, why: 'the line again (a new attempt of the fight)' });
  const pre = SHKL.pre; shkReset(id, 'seen'); SHKL.pre = pre;
  const L = shkLine(SHK_F[id].line);
  SHKL.st = 'reading'; SHKL.t0 = t; SHKL.seenT = t; SHKL.rate = shkRate(); SHKL.fr = []; SHKL.pf = []; SHKL.last = r.g;
  if (id === 'fb1') { for (const [tp, k] of SHKL.pre) SHKL.ink[Math.round((tp - t) / SHKL.rate)] = k; } SHKL.pre = [];
  const arm = shkArmed(); SHKL.routeAt = { step: routeStep, armed: arm, fight: typeof fightName === 'function' ? fightName(RT()[routeStep]) : null };
  slog('shakeSeen', { fight: id, score: +r.det.score.toFixed(3), glyphs: r.np, of: L.n, off: [r.det.ox, r.det.oy], run: r.gate.run, med: r.gate.med, route: SHKL.routeAt, armed: arm === id });
  if (id === 'fb1' && typeof fbnbLineSeen === 'function') fbnbLineSeen();     // v304: the Normal Boots count: the fight starts next
  shkSay(SHK_F[id].name + ': shaking line seen, reading…'); shkMark(id, 'read', 'reading…');
  shkAdd(t, r);
}
function shkAdd(t, r) { const L = shkLine(SHK_F[SHKL.fight].line); SHKL.down = 0; SHKL.lastSeen = t; SHKL.fr.push({ t, f: Math.round((t - SHKL.t0) / SHKL.rate), g: r.g, off: r.det, pres: r.pres });
  SHKL.pf.push([Math.round(t - SHKL.t0), +r.det.score.toFixed(2), r.np, r.gate ? r.gate.med : null, r.pres.sc.map(v => v >= SHK_PRES ? 1 : 0).join('')]); if (SHKL.fr.length >= SHK_MAXF) shkAnalyse('held'); }
function shkReadStep(t) {
  const id = SHKL.fight, L = shkLine(SHK_F[id].line); if (!L) return;
  const g = shkGray(L); if (!g) return;
  if (!shkChanged(g, SHKL.last)) return; SHKL.last = g;
  const det = SHK.detect(L, g); let pres = null, np = 0, gate = null;
  if (det.score >= SHK_DET0) { pres = SHK.presence(L, g, det); np = pres.sc.filter(v => v >= SHK_PRES).length; gate = SHK.gate(pres, { min: SHK_MINP, med: 0.7 }); }
  if (np >= SHK_MINP) return shkAdd(t, { g, det, pres, np, gate });
  SHKL.pf.push([Math.round(t - SHKL.t0), +det.score.toFixed(2), np, null, '-']);
  if (++SHKL.down >= SHK_DOWN) shkAnalyse('gone');
}
function shkInkStep(t) {
  const f = Math.round((t - SHKL.t0) / SHKL.rate); if (SHKL.ink[f] != null && f > 0) return;
  const k = shkInk(); if (k) SHKL.ink[f] = k;
  if (f > 400) { SHKL.inkDone = true; shkFb1Carry(); return; }
  if (f % 10 === 0) { const ev = SHKC.events(SHKL.ink, 67.5); if (ev.filter(e => e[1] === 'advance').length >= 3) { SHKL.inkDone = true; SHKL.ev = ev; slog('shakePrint', { fight: 'fb1', events: ev }); shkFb1Carry(); } }
}
function shkBarWatch(t, present) {
  if (present && !SHKL.barOn) { SHKL.barOn = t; if (SHKL.bar == null && SHKL.tR != null && t > SHKL.tR + SHK_BARMIN[SHKL.fight] * SHKL.rate) {     /* (a field bar right after the line is not the battle's) */ SHKL.bar = t; const f = (t - SHKL.tR) / SHKL.rate; slog('shakeBar', { fight: SHKL.fight, frame: +f.toFixed(1), menuModel: SHKL.Mmodel || (SHKL.fight === 'dup' ? 'from the bar: ' + (Math.round(f) + SHK_BAR.dup) : null) }); if (SHKL.fight === 'dup' && SHKL.sol) shkDupCarry(); } }
  if (!present && SHKL.barOn) { SHKL.barUp.push([SHKL.barOn, t]); SHKL.barOn = null; }
}
function shkShine(t) { if (SHKL && SHKL.fight && SHKL.cands) { SHKL.shines.push(t); if (SHKL.shines.length > 60) SHKL.shines.shift(); } }

/* ---------- the read: frames -> seed ---------- */
function shkFail(why, d) { const id = SHKL.fight; SHKL.st = 'failed'; SHKL.done = true; slog('shakeFallback', Object.assign({ fight: id, why }, d || {})); shkSay(SHK_F[id].name + ': shaking line not used (' + why + '). The T1 Charge is read as usual; still watching for the lines.'); shkMark(id, 'bad', 'not read (' + why + '): Charge read instead'); }
// the route's T1 step of a fight's line
function shkT1(id) { if (typeof RT !== 'function') return -1; const R = RT(); return id === 'dup' ? R.findIndex(x => x.chg === 'dup') : id === 'jr' ? R.findIndex(x => x.chg === 'jr' && x.jr === 1) : R.findIndex(x => x.fbp1 || x.fbnbP1 || x.fbcap); }
/* v283: a read whose seed was found binds to its fight. A route on a later fight (left from the attempt before: console 12-13 09:48, the
 * Duplighost line with the route on Jr. T2) moves to this fight's T1; a route still before it is left alone (it moves on by itself) */
function shkRouteBind() {
  const id = SHKL.fight, i = shkT1(id); if (i < 0 || typeof routeStep !== 'number') return;
  const fn = typeof fightName === 'function' ? fightName : (z => z && z.t), here = fn(RT()[routeStep]), it = fn(RT()[i]);
  if (here === it) return;
  if (routeStep > i) { const was = routeStep; slog('shakeRouteMove', { fight: id, from: was, fromFight: here, to: i, toFight: it, why: 'the route was on a later fight (the attempt before?)' }); if (typeof setStep === 'function') setStep(i); if (typeof applyProfile === 'function') try { applyProfile(); } catch (e) {} }
  else slog('shakeRouteBehind', { fight: id, step: routeStep, stepFight: here, t1: i });
}
function shkAnalyse(why) {
  const id = SHKL.fight, FX = SHK_F[id], L = shkLine(FX.line), fr = SHKL.fr;
  SHKL.st = 'search'; SHKL.readT = performance.now();
  const P = SHK.plan(L, fr, { clip: FX.clip, rate: SHKL.rate });
  const info = { fight: id, why, frames: fr.length, span: fr.length ? fr[fr.length - 1].f - fr[0].f + 1 : 0, chain: P.chain ? P.chain.map(c => [c.f, c.list.length, c.nvis]) : null, nAbs: P.nAbs || 0, ref: P.ref, dups: P.dups || [], part: P.part || [], pf: SHKL.pf.slice(0, 50) };
  slog('shakeFrames', info);
  if (P.fail || !(P.nAbs >= 12)) {     // not a shaking line after all (it did not move): back to watching at once, the route line as it was
    slog('shakeFallback', { fight: id, why: (P.fail || 'too few shake bits (' + (P.nAbs || 0) + ')') + ': not the shaking line, watching again', falseStart: true, frames: fr.length });
    shkUnmark(id); shkReset(null, 'false start'); return; }
  const go = () => {
    if (SHKL.st !== 'search' || SHKL.fight !== id) return;
    if (shkBusy()) { setTimeout(go, 500); return; }
    shkSay(FX.name + ': searching the seed (' + P.chain.length + ' frames, ' + P.nAbs + ' bits)…'); shkMark(id, 'read', 'searching the seed…');
    const t1 = performance.now(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), P.cons, { cap: 200000 }) : null;
    if (!J) return shkFail('no worker / kernel for the search', info);
    SHKL.job = J;
    J.done.then(hits => {
      if (SHKL.job === J) SHKL.job = null; if (hits == null || SHKL.st !== 'search' || SHKL.fight !== id) return;
      // v326 (console 12-19 08:55: Jr. Troopa's 65673 hits, an 843 ms task here): the hits verified in workers (SHKSEARCH.solveW), the same result
      const W = typeof SHKSEARCH !== 'undefined' && SHKSEARCH.solveW && !window.__shkSolveSync ? SHKSEARCH.solveW(SHK, hits, P, FX.gmin, FX.gmax, 4, L.n) : null;
      if (!W) return solved(hits, SHK.solve(hits, P, FX.gmin, FX.gmax, 4, L.n));
      W.then(R => { if (SHKL.st === 'search' && SHKL.fight === id) solved(hits, R); }, () => { if (SHKL.st === 'search' && SHKL.fight === id) solved(hits, SHK.solve(hits, P, FX.gmin, FX.gmax, 4, L.n)); });
    });
    const solved = (hits, R) => {
      const sols = R.sols;
      slog('shakeSearch', { fight: id, hits: hits.length, hit0: hits.slice(0, 6).map(shkHex), seeds: sols.length, pass: R.pass, relabel: R.relabel, ms: Math.round(performance.now() - t1), first: sols.slice(0, 4).map(s => shkHex(s.s[0])), gaps: sols.slice(0, 2).map(s => s.gaps), chain: P.chain.map(c => [c.f, c.list.length, c.nvis]) });
      if (!sols.length) return shkFail('no seed fits the frames read', { hits: hits.length, chain: P.chain.map(c => [c.f, c.list.length, c.nvis]), dups: P.dups });
      if (sols.length > 32) return shkFail(sols.length + ' seeds fit (too few frames)');
      SHKL.sol = sols; SHKL.chain = P.chain; shkRouteBind();
      const ss = sols.map(s => shkHex(s.s[0])).join(', ');
      shkMark(id, 'read', 'seed read (' + ss + '), carrying…');
      if (id === 'fb1') { SHKL.st = 'carrying'; shkSay(FX.name + ': seed read (' + ss + '); waiting for the text to end…'); shkFb1Carry(); }
      else if (id === 'jr') shkJrCarry();
      else { SHKL.st = 'carrying'; shkDupR(); shkSay(FX.name + ': seed read (' + ss + '); carried at the battle\'s status bar…'); if (SHKL.bar != null) shkDupCarry(); }
    };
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
  shkMark(SHKL.fight, 'ok', 'read ✓ (' + new Set(cands.map(c => c.base)).size + ' seed' + (new Set(cands.map(c => c.base)).size > 1 ? 's' : '') + ', ' + cands.length + ' states)' + (fed ? '' : ': logged only'));
  shkSay(SHK_F[SHKL.fight].name + ': seed carried to the first menu (' + cands.length + ' states, ' + distinct + ' seeds). ' + (fed ? 'The T1 Charge is searched on them first' + (SHK_F[SHKL.fight].coin ? '; the menu\'s shines weigh them' : '') + '.' : 'This route reads no phase 1 Charge, so they are only logged (for the clip checks).'));
}
/* Final Bowser phase 1: the printing from the bubble's ink (B held / A mashed), the read frame R, the lightning phases and the coin from the
 * read's gaps, then the carry on the 3 load lengths (TM - A3 = 109 .. 111 ticks; the menu frame M = TM - 2) */
/* v283 (console 12-13 10:08: the ink's advances came out a frame early, refine() took the advance as a lone B tick and the printer model shook the
 * line 4 frames longer: the carried states sat ~150 steps past the T1 Charge, 669 steps on in all three console runs): the printer is also run
 * with B held on every tick (the runner holds B through the text), the ink giving only the advances; the states of both are kept */
function shkFb1Carry() {
  if (SHKL.st !== 'carrying' || !SHKL.sol || !SHKL.inkDone) return;
  const D = SHK_DATA, mb = SHKC.hexb(D.msg['130082']), sp = D.specs.fb1, out = [], tried = [], Bh = () => [false, false, true];
  for (let R = -3; R <= 1; R++) {     // R: the frame (from the first one read) where page 1 starts printing
    const ink = {}; for (const k in SHKL.ink) ink[+k - R] = SHKL.ink[k];
    const ev = SHKC.events(ink, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); if (adv.length < 3) { tried.push([R, 'advances ' + adv.length]); continue; }
    let P = SHKC.toInputs(ev); P = SHKC.refine(P, ev, mb, -1);
    const [A1, A2, A3] = adv;
    for (const [mode, inp] of [['ink', t => P[t] || [false, false, false]], ['B', Bh]]) {
      const pr = SHKC.printingFb1(D, inp, A1, A2);
      for (const sol of SHKL.sol) {
        const ticks = SHKL.chain.map(c => c.f - R); if (ticks[0] < 0) continue;
        const ph = SHKC.phasesFb1(ticks, sol.s, pr.shake, pr.speech); tried.push([R, mode, ph.length]);
        for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of ph) { const r = SHKC.carryFb1(sp, sol.s[0], nc, p5, p30, A1, A2, A3, A3 + TMo, pr.shake, pr.speech, ticks[0]);
          out.push({ s: r[0], nc: r[1], st: r[2], roll: r[3], M: A3 + TMo - 2, R, base: sol.s[0] >>> 0, ph: [p5, p30, nc], A: [A1, A2, A3], mode }); }
      }
    }
  }
  if (!out.length) return shkFail('the printing / lightning model fits none of the frames read', { tried });
  const R0 = out[0].R; SHKL.tR = SHKL.t0 + R0 * SHKL.rate; SHKL.Mmodel = [Math.min(...out.map(c => c.M)), Math.max(...out.map(c => c.M))];
  const span = m => { const a = out.filter(c => c.mode === m).map(c => c.st); return a.length ? [Math.min(...a), Math.max(...a)] : null; };
  const DD = shkDedupe(out), rolls = {}; DD.forEach(c => { const k = SHKC.entryCls(c.roll); rolls[k] = (rolls[k] || 0) + 1; });
  shkCandsDone(DD, { R: [...new Set(out.map(c => c.R))], A: out[0].A, tried, stepsInk: span('ink'), stepsB: span('B'), ink: SHKL.ev || null, rolls });
}
function shkFbNoRead() { return typeof isRoute === 'function' && isRoute() && !RT().some(x => x.fbp1); }
function shkDedupe(a) { const m = new Map(); for (const c of a) { const k = c.s + ':' + c.nc + ':' + c.M + ':' + c.base + (c.roll != null ? ':' + c.roll : ''); if (!m.has(k)) m.set(k, c); } return [...m.values()]; }     // (v303: the entry roll kept apart)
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
  // v286 (console 12-13 11:30: the bar 211 frames after R, the third hammer hit ~29 frames after the line, under the renders' Hmin 40: every
  // job skipped, 0 states): H from the end of the line's own frames (SHKC.hLoDup)
  const Mb = Math.round((SHKL.bar - SHKL.tR) / SHKL.rate) + SHK_BAR.dup, hLo = SHKC.hLoDup ? SHKC.hLoDup(SHK_DATA.specs.dup) : SHK_DATA.specs.dup.Hmin;
  // v304 (console 12-17 16:35: the read was from the attempt before, 24 s earlier; the bar 1442 frames after its R gave a 23 s carry of the wrong
  // line): a bar more than SHK_BARMAX frames after the line is not this line's battle
  if (Mb - SHK_BAR.dup > SHK_BARMAX.dup) return shkFail('the battle\'s bar came ' + (Mb - SHK_BAR.dup) + ' frames after the line: not this line\'s battle (an earlier attempt\'s read)', { R, Mbar: Mb });
  // v304 (console 12-17, 3 of 3 runs: the carry still running at the T1 Charge): SHKC.dupUnit steps each frame once for all the (M, load) jobs
  // that share it (2.5x carryDup's jobs, the same states); the units are (seed, packing, sparkle phase, next coin)
  const units = [];
  for (const sol of SHKL.sol) for (const k of ['dup', 'dup_v']) { const sp = SHK_DATA.specs[k], MD = []; for (let M = Mb - SHK_DUPM; M <= Mb + SHK_DUPM; M++) for (const d in sp.loads) MD.push([M, +d]);
    for (let TP = 1; TP <= 50; TP++) for (let nc = F0; nc < F0 + 48; nc++) units.push([sol, k, TP, nc, MD]); }
  const out = [], t1 = performance.now(); let i = 0, nJobs = 0; SHKL.dupJob = true; SHKL.Mmodel = [Mb - SHK_DUPM, Mb + SHK_DUPM];
  const done = () => {
    SHKL.dupJob = false; SHKL.dupRun = null;
    if (!out.length) shkFail('the carry fits no state (bar ' + Mb + ' frames after R)', { R, Mbar: Mb, jobs: nJobs, hLo, F0 });     // (v286: never an empty carry: logged as a fallback)
    else shkCandsDone(shkDedupe(out), { R, Mbar: Mb, F0, H: [out.reduce((a, c) => Math.min(a, c.H), 1e9), out.reduce((a, c) => Math.max(a, c.H), -1)], jobs: nJobs, units: units.length, ms: Math.round(performance.now() - t1), rushMs: SHKL.dupRushMs || undefined });
    const w = SHKL.dupWait; SHKL.dupWait = null; if (w) w.forEach(f => f());
  };
  const work = ms => { const te = performance.now() + ms;
    while (i < units.length && performance.now() < te) { const [sol, k, TP, nc, MD] = units[i++], sp = SHK_DATA.specs[k];
      for (const r of SHKC.dupUnit(sp, sol.s[0], nc, TP, F0, MD, hLo)) { nJobs++; out.push({ s: r.s, nc: r.nc, st: r.st, M: r.M, R, base: sol.s[0] >>> 0, spec: k, H: r.H, TP }); } }
    return i >= units.length; };
  const slice = () => {
    if (SHKL.st !== 'carrying' || SHKL.dupRun !== run) return;
    if (work(SHKL.dupRush ? 40 : 12)) return done();
    setTimeout(slice, SHKL.dupRush ? 0 : shkBusy() ? 200 : 0);
  };
  const run = { work, done, left: () => units.length - i, n: units.length }; SHKL.dupRun = run;
  slice();
}
/* v304: the T1 Charge waits for a Duplighost carry still running (up to ms): the carry then runs at full speed (no 200 ms yields while the
 * Charge is busy; the Charge's own search waits on it anyway). Resolves true when the states are in. */
function shkDupWait(ms) {
  if (!(SHKL.fight === 'dup' && SHKL.st === 'carrying' && SHKL.dupRun)) return Promise.resolve(false);
  const t0 = performance.now(); SHKL.dupRush = true;
  return new Promise(res => { let fin = false; const end = v => { if (fin) return; fin = true; SHKL.dupRush = false; SHKL.dupRushMs = Math.round(performance.now() - t0); res(v); };
    (SHKL.dupWait = SHKL.dupWait || []).push(() => end(true)); setTimeout(() => end(false), ms); });
}

/* ---------- v303: Mario's battle entry (phase 1) ----------
 * Every battle starts with Mario's entry roll RandInt(100) (EVS_MarioEnterStage: > 50 he runs in, 21-50 he hops in, <= 20 he runs in and
 * trips), on phase 1 the first draw of the frame 43 before the menu (carryFb1 r[3]; console 12-13 09:48: roll 12, he tripped). Read off
 * the battle's fade-in (shared/entry_anim.js, the fbp1 references from the console clips) from the text's last advance + SHK_ENT[0] frames
 * to + SHK_ENT[1] (the menu is 109-111 ticks after it); nothing is sampled outside that window. At the T1 Charge the read, and Mario's
 * shift there (the hop leaves him ~17 px right), weigh the carried states (SHKC.entryWeigh, shkChargeWin). */
const SHK_ENT = [30, 260];
function shkEaCfg() { return typeof EntryAnim !== 'undefined' ? (EntryAnim.FIGHTS.fbp1 || (typeof window !== 'undefined' && window.ENTRY_ANIM_FIGHTS || {}).fbp1 || null) : null; }
function shkEntryStep(t, gIn) {     // gIn: a picture's region given (tests)
  const cfg = shkEaCfg(); if (!cfg || SHKL.t0 == null || !SHKL.rate) return;
  if (SHKL.entA3 == null) { const ev = SHKL.ev || SHKC.events(SHKL.ink, 67.5), a = ev.filter(e => e[1] === 'advance').map(e => e[0]); SHKL.entA3 = a.length >= 3 ? a[2] : -1; }
  if (SHKL.entA3 < 0) { SHKL.ent = { none: true, why: 'the text\'s advances not read' }; return; }
  const f = (t - SHKL.t0) / SHKL.rate - SHKL.entA3; if (f < SHK_ENT[0]) return;
  if (f > SHK_ENT[1]) { SHKL.ent = { none: true, why: 'no fade-in read' }; const fd = SHKL.ea ? SHKL.ea.fade() : null; slog('entryRead', { fight: 'fb1', cls: null, why: SHKL.ent.why, pictures: SHKL.ea ? SHKL.ea.frames.length : 0, fade: fd ? +((fd.t50 - SHKL.t0) / SHKL.rate - SHKL.entA3).toFixed(1) : null }); SHKL.ea = null; return; }
  if (!SHKL.ea) SHKL.ea = EntryAnim.make(cfg);
  const [x, y, w, h] = cfg.region, g = gIn || shkSample(shkBox(310 + 3 * x, 3 * y, 3 * w, 3 * h), cfg.sw, cfg.sh); if (!g) return;
  SHKL.ea.frame(t, g); const r = SHKL.ea.result(SHKL.rate); if (!r) return;
  SHKL.ent = r; SHKL.ea = null;
  slog('entryRead', { fight: 'fb1', cls: r.cls, conf: r.conf, score: r.score, roll: r.roll, E: +((r.tE - SHKL.t0) / SHKL.rate - SHKL.entA3).toFixed(1), shift: r.shift, dark: r.dark, top: r.top });
  if (SHKL.st === 'carried') shkSay(SHK_F.fb1.name + ': Mario ' + ({ run: 'ran in', hop: 'hopped in', trip: 'tripped' })[r.cls] + ' (' + Math.round(100 * r.conf) + '%); the T1 Charge is searched on the states that fit.');
}
/* the carried states against the entry read and Mario's shift at this Charge -> the states to search first (the others' window next) */
function shkEntryWeigh(C) {
  const r = SHKL.ent && !SHKL.ent.none ? SHKL.ent : null, I = (typeof CHG !== 'undefined' && CHG.info) || {}, P = SHKC.entryWeigh(C, r, I.mario, I.marioNcc);
  const d = { fight: SHKL.fight, cls: r ? r.cls : null, conf: r ? r.conf : null, dx: I.mario != null ? I.mario : null, dxNcc: I.marioNcc != null ? I.marioNcc : null, hop: P.hop, on: P.on, states: C.length, kept: P.keep.length, by: P.by, keptBy: P.keptBy, rolls: P.rolls };
  if (!r && SHKL.ent && SHKL.ent.why) d.why = SHKL.ent.why;
  slog('entryPrune', d); SHKL.entW = d;
  return P;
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
  { const f = Object.keys(SHK_F).find(k => SHK_F[k].prof === pid);     // v283: this fight's T1 Charge with no read of its line: logged, and its route line says so
    if (f && shkOn() && routeStep === shkT1(f) && !(SHKL.fight === f && SHKL.cands && !SHKL.used)) { const busy = SHKL.fight === f && ['reading', 'search', 'carrying'].includes(SHKL.st);
      slog('shakeNoRead', { fight: f, st: SHKL.st, lineFight: SHKL.fight, why: busy ? 'the read was still ' + SHKL.st + ' at the Charge' : SHKL.fight === f && SHKL.used ? 'the line\'s last read was used at an earlier Charge; the line was not seen again' : SHKL.fight === f ? 'the read gave no states' : 'the line was not seen' });
      if (!busy && !(SHKR[f] && SHKR[f].cls === 'bad' && performance.now() - SHKR[f].t < 120000)) shkMark(f, 'bad', 'not seen: Charge read instead'); } }
  if (!shkOn() || !SHKL.fight || !SHKL.cands || SHKL.used || SHK_F[SHKL.fight].prof !== pid) return null;
  if (tTrig - (SHKL.carriedT || 0) > SHK_STALE) { slog('shakeFallback', { fight: SHKL.fight, why: 'the carried states are too old for this Charge' }); shkMark(SHKL.fight, 'bad', 'too old for this Charge'); SHKL.used = true; return null; }
  const FX = SHK_F[SHKL.fight], C0 = FX.coin ? shkCoin(tTrig) : SHKL.cands, rate = SHKL.rate;
  // v303: phase 1's states weighed by Mario's entry (the read and his shift at this Charge): the ones that fit are searched first, the rest next
  const EW = SHKL.fight === 'fb1' ? shkEntryWeigh(C0) : null, C = EW && EW.on ? EW.keep : C0, CR = EW && EW.on ? EW.drop : [];
  const winOf = (S, set, cap) => { const byBase = new Map();
    for (const c of S) { const n = (tTrig - (SHKL.tR + c.M * rate)) / rate; if (n < -10) continue; const lo = Math.max(0, Math.floor(c.st + FX.rate[0] * Math.max(0, n) - FX.pad[0])), hi = Math.ceil(c.st + FX.rate[1] * Math.max(0, n) + FX.pad[1]);
      if (!byBase.has(c.base)) byBase.set(c.base, []); byBase.get(c.base).push([lo, hi]); }
    const cands = [], ranges = [];
    for (const [base, iv] of byBase) { iv.sort((a, b) => a[0] - b[0]); const R = []; for (const r of iv) { const L = R[R.length - 1]; if (L && r[0] <= L[1] + 1) L[1] = Math.max(L[1], r[1]); else R.push(r.slice()); }
      for (const [lo, hi] of R) { let x = SHK.fwdN(base, lo); for (let i = lo; i <= hi && cands.length < cap; i++) { if (!set.has(x)) { cands.push(x); set.add(x); } x = SHK.adv(x); } ranges.push([shkHex(base), lo, hi]); } }
    return { cands, ranges, states: S.length }; };
  const set = new Set(), W = winOf(C, set, SHK_MAXWIN), Wr = CR.length ? winOf(CR, set, SHK_MAXWIN - W.cands.length) : null;
  if (!W.cands.length && !(Wr && Wr.cands.length)) return null;
  SHKL.win = { set, ranges: W.ranges.concat(Wr ? Wr.ranges : []), n: set.size, states: C0.length, first: EW && EW.on ? W.cands.length : null }; SHKL.used = true;
  if (EW && EW.on) slog('entryWindow', { fight: SHKL.fight, seeds: W.cands.length, rest: Wr ? Wr.cands.length : 0, states: C.length, of: C0.length });
  if (!W.cands.length) return Wr;
  if (Wr && Wr.cands.length) W.rest = Wr;
  return W;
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
  SHKL.judgedT = performance.now();
  const d = { fight: SHKL.fight, locked, seed: a ? shkHex(a.seed) : null, inWindow: inW, how: res && res.stream && res.stream.gap === 'shake' ? 'carried' : 'full', coin: SHKL.coinOk || null };
  if (locked && inW) { SHKL.st = 'confirmed'; slog('shakeConfirm', d); shkMark(SHKL.fight, 'ok', 'confirmed ✓ at T1 (' + d.seed + ')'); shkSay(SHK_F[SHKL.fight].name + ': the T1 Charge locked on the carried stream (' + d.seed + (d.how === 'carried' ? ', searched there first' : '') + '): the shaking line\'s read is confirmed.'); }
  else { SHKL.st = 'fallback'; slog('shakeFallback', Object.assign({ why: locked ? 'the Charge locked off the carried stream' : 'the Charge did not lock' }, d)); shkMark(SHKL.fight, 'bad', locked ? 'off the carried stream: Charge read used' : 'Charge did not lock'); shkSay(SHK_F[SHKL.fight].name + ': ' + (locked ? 'the Charge locked off the carried stream: the Charge read is used (as before).' : 'the Charge did not lock on the carried stream either: as before.')); }
}
/* ---------- v283: the route's line for each fight with a shaking line, and the lock badge ----------
 * The runner: "why dont we have a line between the fights that acknowledges if the page has read the shaking text, and have the red bar go
 * orange while trying to read the clip of the shaking text" / "name those boxes after what they say in the english text, but keep it short on
 * the ghosts side". One line above each of those fights: grey watching, orange reading / searching / carrying, green read / confirmed, red not
 * read / fell back. Kept per fight (SHKR) across reads; a fight's line goes back to watching when the route returns before it a minute on. */
function shkMark(id, cls, text) { if (!id || !(id in SHKR)) return; SHKR[id] = { cls, text, t: performance.now(), prev: cls === 'read' && SHKR[id] && SHKR[id].cls !== 'read' ? SHKR[id] : (SHKR[id] && SHKR[id].prev) || null }; shkRouteShow(); }
function shkUnmark(id) { if (!id || !SHKR[id]) return; SHKR[id] = SHKR[id].prev || null; shkRouteShow(); }
// v294: the row is two lines high whatever it says (clamped: nothing may move the route list), so its tooltip carries the whole line
function shkTitle(id, txt) { return SHK_EN[id] + ' — ' + txt + '\nClick: the route on this fight\'s T1 and this line watched again. ' + SHK_F[id].name + '\'s shaking line (' + SHK_F[id].text + '): the page reads its seed off the capture and carries it to the T1 Charge. Hold B through the text.'; }
function shkRowHtml(id) { const r = SHKR[id], cls = r ? r.cls : 'watch', txt = r ? r.text : !shkOn() ? 'off (Settings)' : shkArmed() === id ? 'watching… (hold B)' : 'next when the route gets here';
  return '<li class="shkrow shk-' + cls + (shkArmed() === id ? ' shk-cur' : '') + '" data-shk="' + id + '" role="button" tabindex="0" title="' + shkTitle(id, txt).replace(/"/g, '&quot;') + '"><span class="shkq">' + SHK_EN[id] + '</span> — <span class="shkt">' + txt + '</span></li>'; }
// the fight of a route fight block (endgameNow(): { h, turns: [{ steps }] }) that has a line, or null
function shkFightOf(f) { if (typeof window !== 'undefined' && window.__hcPage) return null;     // (High Caps: no shaking-line read, no row)
  const st = [].concat(...(f.turns || []).map(t => t.steps || [])); return st.some(x => x.chg === 'dup') ? 'dup' : st.some(x => x.chg === 'jr' && x.jr === 1) ? 'jr' : st.some(x => x.fbp1 || x.fbnbP1 || x.fbcap) ? 'fb1' : null; }
function shkRouteShow() {
  if (typeof document === 'undefined') return;
  for (const id of Object.keys(SHKR)) {
    const r = SHKR[id];     // a final state from an attempt before: back to watching once the route is before this fight again
    if (r && r.cls !== 'read' && performance.now() - r.t > 60000 && typeof routeStep === 'number' && shkT1(id) >= 0 && routeStep < shkT1(id) && !(SHKL.fight === id && ['reading', 'search', 'carrying', 'carried'].includes(SHKL.st))) SHKR[id] = null;
    const el = document.querySelector('#route-list .shkrow[data-shk="' + id + '"]'); if (!el) continue;
    const R = SHKR[id], cls = 'shkrow shk-' + (R ? R.cls : 'watch') + (shkArmed() === id ? ' shk-cur' : ''), txt = R ? R.text : !shkOn() ? 'off (Settings)' : shkArmed() === id ? 'watching… (hold B)' : 'next when the route gets here';
    if (el.className !== cls) el.className = cls; const tt = el.querySelector('.shkt'); if (tt && tt.textContent !== txt) { tt.textContent = txt; el.title = shkTitle(id, txt); }
  }
}
// the lock badge while a line is read (orange, as READING SEED): null when no line is being read
function shkBadge() {
  if (!shkOn() || !SHKL.fight) return null;
  if (['reading', 'search', 'carrying'].includes(SHKL.st)) return { state: 'reading', text: 'READING LINE', why: SHK_F[SHKL.fight].name + ' · shaking text' };
  if (SHKL.st === 'carried' && !SHKL.used) return { state: 'reading', text: 'LINE READ', why: 'waiting for the Charge' };
  return null;
}
/* v295 (console 12-14 14:42: Jr.'s line was read and its T1 Charge locked on the carried stream, but the badge went straight from READING SEED
 * to LOCKED "seed confidence 98%", the same as a lock off the Charge alone, and the route's line rows were off the captured part of the page):
 * for SHK_NOTE ms after a confirm, the badge's small text credits the line */
const SHK_NOTE = 30000;
function shkLockNote() { if (!shkOn() || !SHKL.fight || SHKL.st !== 'confirmed' || performance.now() - (SHKL.judgedT || 0) > SHK_NOTE) return null; return 'shaking line ✓'; }
function shkStatus() { if (!SHKL || !SHKL.msg || !shkOn() || SHKL.st === 'off') return ''; return '<br><span class="note">Shaking line: ' + SHKL.msg.replace(/[<>&]/g, '') + '</span>'; }
if (typeof window !== 'undefined') {
  window.__shk = { S: SHKL, F: SHK_F, frame: (t, p) => shkFrame(t, p), analyse: w => shkAnalyse(w), win: (pid, t) => shkChargeWin(pid, t), coin: t => shkCoin(t), reset: f => shkReset(f), armed: () => shkArmed(), shine: t => shkShine(t), afterSolve: r => shkAfterSolve(r), tryWin: (maps, W) => shkTry(maps, W), fb1Carry: () => shkFb1Carry(), dupCarry: () => shkDupCarry(), BAR: SHK_BAR, box: (x, y, w, h) => shkBox(x, y, w, h), R: SHKR, mark: (id, c, t) => shkMark(id, c, t), routeShow: () => shkRouteShow(), arm: id => shkArm(id), badge: () => shkBadge(), lockNote: () => shkLockNote(), t1: id => shkT1(id), entry: (t, g) => shkEntryStep(t, g), entryWeigh: C => shkEntryWeigh(C), eaCfg: () => shkEaCfg(), chgInfo: o => (o ? (CHG.info = o) : CHG.info) };
  try { const el = document.getElementById('s-shk'); if (el) { const v = localStorage.getItem('tot-shkread'); if (v != null) el.checked = v === '1'; el.addEventListener('change', () => { try { localStorage.setItem('tot-shkread', el.checked ? '1' : '0'); } catch (e) {} slog('shakeSetting', { on: el.checked }); }); } } catch (e) {}
}
