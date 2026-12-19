/* High Caps v17: the 12-12 console runs (Blooper 12:44 20 cap, 12:48 11 cap; Lakilester 12:49, 12:51, 12:53, 12:54).
 *  0. Blooper's attack choice (decomp blooper.c EVS_TakeTurn, JP ROM 0x61357C): rand_int(100) < 50 -> body slam, else ink
 *  1. the 12:44 log (fixtures/console_1212_hc17.json): the attack (ink on the video) against turn 2's places - how much it narrows
 *  2. the 12:48 11: planned 19 on first hit 4 (the Super Charge, already used by the 20-cap bounce); the bounce did 1s
 *  3. press offsets: per boss, Lakilester's later bar hide, outliers not learned
 *  4. the countdown's schedule = the beeps' schedule (the beeped plans of the 12-12 logs), the after-press readout
 *  5. Lakilester's re-find from the last held state after a bounce (synthetic, laki_model.js)
 *  6. the built page (TOT_OUT): countdown element, NOT LOCKED without a lock, a series counts down, Ink / Body slam buttons
 * usage: node test_high_caps_hc17.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R0 = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
const CNT = require(path.join(H, 'high_caps/hc_count.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1212_hc17.json'), 'utf8'));
global.window = undefined; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = String(v); }, removeItem(k) { delete this.s[k]; } };
require(path.join(H, 'high_caps/bl_charge.js')); const BC = globalThis.__blCharge;
// ---- 0. the decision rule
{ let agree = 0, slam = 0; const N = 20000;
  for (let i = 0; i < N; i++) { const s0 = (Math.imul(i, 2654435761) ^ 0x9e3779b9) >>> 0;
    // rand_int(100) as the game (src/43F0.c): rand_int_internal(1009) / 10
    const r = { s: s0 }; let x; const dv = Math.floor(0xFFFFFFFF / 1010); do { r.s = R0.adv(r.s); x = Math.floor(r.s / dv); } while (x > 1009); const game = Math.floor(x / 10) < 50 ? 'slam' : 'ink';
    const page = BC.blAttackAt(R0.adv(s0)); if (page === game || page === null) agree++; if (game === 'slam') slam++; }
  ok(agree === N, '0. blAttackAt = the game\'s RandInt(100) < 50 rule on ' + agree + ' of ' + N + ' seeds');
  ok(Math.abs(slam / N - 0.495) < 0.01, '0. body slam ' + (100 * slam / N).toFixed(1) + '% (500 of 1010 values: 49.5%)'); }
// ---- 1. the 12:44 run: the ink against turn 2's places
const SEED = 0x29b1262c, RATE = 33.43, T0 = 94815 - (174 + 6) * RATE;     // the Charge read's seed; frame 0 from the logged F of the first turn-2 shine
const ch = { seed: SEED, t0: T0, rate: RATE }, Fink = Math.round((FX.inkAtPage - T0) / RATE) - 6;
{ let tot = 0, cut = 0, cutS = 0; const rows = [];
  for (const r of FX.resyncs1244) {
    const out = R0.resync(SEED, r.pattern, r.hi, 512, r.lo), ns = out.map(o => o.n), seeds = out.map(o => o.seed >>> 0);
    const fi = BC.blAttackFilter(SEED, ns, seeds, 'ink', Fink), fs2 = BC.blAttackFilter(SEED, ns, seeds, 'slam', Fink);
    tot += ns.length; cut += fi.removed; cutS += fs2.removed; rows.push(r.F + ':' + r.pattern + ' ' + ns.length + '->' + fi.ns.length);
    if (ns.includes(522) || (r.truth && ns.includes(r.truth))) ok(fi.ns.includes(r.truth || 522), '1. the true place is kept by the ink (' + r.pattern + ')'); }
  ok(tot > 0, '1. turn 2 / re-find places in the 12:44 log: ' + rows.join(' | '));
  ok(cut === 0, '1. the ink (video 14.5 s, page ' + FX.inkAtPage + ' ms, frame ' + Fink + ') rules out ' + cut + ' of ' + tot + ' places (body slam would have: ' + cutS + '): the one bit is spread over the ' + BC.blAttackWindow(352, Fink).join('..') + ' window of the choice draw');
  // how narrow the choice's window must be before the bit helps: places ruled out with a window of w places
  const w1 = []; for (const w of [1, 2, 4, 8, 16]) { let c = 0, n = 0; for (let n0 = 300; n0 < 700; n0++) { let s = SEED; for (let i = 0; i <= n0 - w; i++) s = R0.adv(s); let fit = false; for (let k = 0; k < w; k++) { if (BC.blAttackAt(s) === 'ink') fit = true; s = R0.adv(s); } n++; if (!fit) c++; } w1.push(w + ':' + Math.round(100 * c / n) + '%'); }
  ok(true, '1. a wrong place ruled out by one attack, by the width of the choice\'s window (places): ' + w1.join(' ') + ' - it needs the attack\'s frame to within a frame or two');
  // the contradiction rule: an observation that fits none of the places is ignored, the places kept
  const fake = BC.blAttackFilter(SEED, [400], [1], 'ink', 10); ok(fake.contra === false || fake.ns.length === 1, '1. a window too short to say anything keeps the place');
  let n0 = 0, kind = null; for (let n = 246; n < 400 && !kind; n++) { const a = BC.blAttackFits(SEED, n, 'ink', 0), b = BC.blAttackFits(SEED, n, 'slam', 0); if (a.w > 0 && (!a.ok || !b.ok)) { n0 = n; kind = a.ok ? 'slam' : 'ink'; } }
  if (kind) { const c = BC.blAttackFilter(SEED, [n0], [5], kind, 0); ok(c.contra && c.ns.length === 1 && c.ns[0] === n0, '1. an attack that fits none of the held places is ignored: the places are kept (contra)'); } }
// ---- 2. the 12:48 run: why 11
{ let s = SEED; for (let i = 0; i < 6741; i++) s = R0.adv(s);     // the read's anchor (blChNext anchor 6741): the last shine before the press
  const tBeep = FX.r1248.beepAt + FX.r1248.inMs, t0 = FX.r1248.lastShine - 6 * RATE - 50, dLoc = Math.round((tBeep - t0) / RATE + 0.5 + 4.5 + FX.r1248.bias);
  const at = (d, dm) => blBounces(s, d, { coinNext: 0, dmg0: dm, kmax: 60 });
  ok(at(dLoc, 4) === 19, '2. 12:48: the beeped frame (' + dLoc + ' frames after the last shine) gives 19 with first hit 4 - the plan, rebuilt from the log');
  const off = FX.r1248.err - FX.r1248.bias, dP = dLoc + Math.round(off);
  ok(at(dLoc, 1) === 11 && at(dP, 1) === 11, '2. with first hit 1 (what the bounce did: 1, 1, ...) the beeped frame gives ' + at(dLoc, 1) + ' and the pressed one (+' + off.toFixed(1) + ' frames: ' + dP + ') ' + at(dP, 1) + ': the 11 is the stale first-hit damage, not the press');
  let s2 = SEED; for (let i = 0; i < 916; i++) s2 = R0.adv(s2);
  ok(blBounces(s2, 77, { coinNext: 0, dmg0: 4, kmax: 60 }) === 20, '2. 12:44 (the 20): frame 77 after the 916 shine gives 20 with first hit 4, pressed on time (err 1.13 - offset 1.14)'); }
// ---- 3. press offsets per boss
{ require(path.join(H, 'high_caps/hc_ext.js'));
  const lat = b => globalThis.hcPressLat(b);
  ok(lat('blooper') === 250 && lat('laki') === 395, '3. bar-hide latency: Blooper 250 ms, Lakilester 395 ms (video 12:51: name tag gone 314 ms before barHide there, 169 ms at Blooper)');
  const e = FX.lakiPresses.map(p => globalThis.hcPressErr(p.dt, 0, 33.43, 'laki'));
  ok(e.every(x => x > 1.5 && x < 7), '3. the Lakilester presses read ' + e.map(x => '+' + x.toFixed(1)).join(' / ') + ' frames (v16: ' + FX.lakiPresses.map(p => p.err).join(' / ') + ')');
  localStorage.s = { 'hc-pressbias-v1': JSON.stringify([1.4, 1.7, 0.96, 1.13, 3, 3, 3]) };
  const b0 = globalThis.hcPressBias('blooper'); ok(Math.abs(b0 - (1.4 + 1.7 + 0.96 + 1.13) / 4) < 1e-9, '3. v2 seeded from v1 without the clipped +3s: Blooper ' + b0.toFixed(2));
  globalThis.hcPressLearn(10.8, 'laki'); const lo1 = globalThis.hcPressLastOutlier; globalThis.hcPressLearn(9.03, 'laki');
  ok(lo1 === true && Math.abs(globalThis.hcPressBias('blooper') - b0) < 1e-9, '3. a 10.8-frame press is an outlier: not learned, Blooper\'s offset unchanged');
  globalThis.hcPressLearn(5.0, 'laki'); globalThis.hcPressLearn(4.6, 'laki'); globalThis.hcPressLearn(5.4, 'laki');
  ok(globalThis.hcPressLastOutlier === 'learned' && globalThis.hcPressBias('laki') > b0 + 0.5, '3. three outliers that agree (5.0, 4.6, 5.4) are a real change: learned (Lakilester ' + globalThis.hcPressBias('laki').toFixed(2) + ')');
  globalThis.hcPressLearn(0.5, 'blooper'); ok(Math.abs(globalThis.hcPressBias('blooper') - (0.5 + (1.4 + 1.7 + 0.96 + 1.13) / 4) / 2) < 1e-9, '3. an ordinary press is learned for its own boss only (v38: one press this session shares equally with the older entries)'); }
// ---- 4. the countdown = the beeps
{ const n = +FX.settings.beeps, g = +FX.settings.gapms; let k = 0, same = 0;
  for (const b of FX.beeps) { const tP = b.t + b.inMs, S = { tPress: tP, n, g, t1: tP - (n - 1) * g };     // what __hcPage.playBeeps records (hc_core.js)
    const beepTimes = []; for (let i = 0; i < n; i++) beepTimes.push(tP - (n - 1 - i) * g);     // the engine's playBeeps loop
    const c = CNT.countState(S, b.t); k++; if (JSON.stringify(c.beats) === JSON.stringify(beepTimes) && Math.abs(c.left * 1000 - b.inMs) < 1e-6) same++;
    const c2 = CNT.countState(S, tP - g + 1); if (c2.done !== n - 1) same = -99; }
  ok(k >= 6 && same === k, '4. the countdown\'s press time and beats = the beeps\' on all ' + k + ' beeped plans of the 12-12 logs (' + n + ' beeps, ' + g + ' ms)');
  const rd = CNT.pressRead([9, 9, 10, 9, 19, 11, 11, 11, 14], 4, 19, CNT.pressOff(2.06, 1.14));
  ok(rd.e === 1 && rd.got === 11 && rd.lo === 0 && rd.hi === 0 && !rd.inWin, '4. readout: +0.9 frames -> the next frame, 11, outside the 19+ window (frame d only)'); }
// ---- 5. Lakilester's re-find from the last held state (after a bounce)
{ globalThis.LAKI_MODEL = require(path.join(H, 'high_caps/laki_model.js')); const LS = require(path.join(H, 'high_caps/laki_search.js')); globalThis.lakiCheck = LS.lakiCheck;
  require(path.join(H, 'high_caps/laki_charge.js'));
  globalThis.__hcPage = { slog: () => {}, num: () => 0, FRAME: 33.367, consoleRate: () => 33.43 }; globalThis.__hc = { hcBoss: () => 'laki' };
  const HL = require(path.join(H, 'high_caps/hc_live.js')), M = globalThis.LAKI_MODEL;
  let found = 0, tries = 0, msMax = 0;
  for (let run = 0; run < 6; run++) {
    const A = { s: (Math.imul(run + 1, 2246822519) ^ 0x51ed270b) >>> 0, nf: 5, nc: 11, f: 0, t: 1000, rate: 33.43, at: 0 };
    const S = { s: A.s, nf: A.nf, nc: A.nc }; const act = 600 + run * 150, extra = 80 + run * 60;     // the bounce at frame act: extra draws
    const fl = []; for (let f = 0; f < act + 700; f++) { if (f === act) for (let i = 0; i < extra; i++) S.s = M.adv(S.s); const x = M.idle(S, f); if (x && f > act + 60) fl.push({ f: x.f + (run % 2), x: x.x + (run % 3) - 1, z: x.z }); }
    const obs = fl.slice(0, 4), t1 = Date.now(); tries++;
    const r = HL.lakiAnchorSearch(A, obs, [], A.t, A.rate, 0); msMax = Math.max(msMax, Date.now() - t1);
    if (r && r.cands.length >= 1 && new Set(r.cands.map(o => o.s)).size === 1) { const c = r.cands.find(o => { const S1 = { s: o.s, nf: o.nf, nc: o.nc }; let hit = 0; for (let f = o.f0; f < o.f0 + 400; f++) { const y = M.idle(S1, f); if (y && fl.some(q => Math.abs(q.f - y.f) <= 2 && Math.abs(q.x - y.x) <= 3)) hit++; } return hit >= 8; }); if (c) found++; }
  }
  ok(found === tries, '5. Lakilester after a bounce (80-380 extra draws, 20-45 s later): 4 flowers re-find the state from the last lock (one place; the coin phase is left to the shines) in ' + found + ' of ' + tries + ' runs (slowest ' + msMax + ' ms)'); }
// ---- 6. the built page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 390, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(400);
  const a = await pg.evaluate(() => ({ ver: document.getElementById('ver').textContent, has: !!document.getElementById('hc-count'), big: (document.getElementById('hc-count-big') || {}).textContent, btn: !!document.getElementById('hc-blatt-ink') && !!document.getElementById('hc-blatt-slam'), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  ok(/^v(1[7-9]|[2-9][0-9])(\.\d+)?$/.test(a.ver), '6. header v17+ (' + a.ver + ')'); ok(a.has && a.big === 'NOT LOCKED', '6. the countdown is in the Hit Line and says NOT LOCKED without a lock (' + a.big + ')'); ok(a.btn, '6. Ink / Body slam buttons on Blooper');
  ok(a.sw <= a.cw + 1, '6. phone width (390 px): no sideways scroll (' + a.sw + ' / ' + a.cw + ')');
  const b = await pg.evaluate(async () => { window.__hcBeepSeries = null; const t = performance.now() + 1800; window.__hcPage.playBeeps(t); await new Promise(r => setTimeout(r, 300));
    const S = window.__hcBeepSeries, big = +document.getElementById('hc-count-big').textContent; return { same: S && Math.abs(S.tPress - t) < 1e-6, n: S && S.n, g: S && S.g, big, want: (t - performance.now()) / 1000, beats: document.querySelectorAll('#hc-count-beats i').length }; });
  ok(b.same && b.beats === b.n && Math.abs(b.big - b.want) < 0.25, '6. a played series counts down on the page (' + b.big + ' s, ' + b.beats + ' beats) from the series the beeps were scheduled with');
  const c = await pg.evaluate(async () => { window.__hcPage.cancelBeeps({ force: true }); await new Promise(r => setTimeout(r, 250)); return document.getElementById('hc-count-big').textContent; });
  ok(c === 'NOT LOCKED', '6. cancelled beeps clear the countdown (' + c + ')');
  const d = await pg.evaluate(async () => { document.getElementById('hc-blatt-ink').click(); await new Promise(r => setTimeout(r, 400)); return document.getElementById('hc-blatt-msg').textContent; });
  ok(/ink: logged/.test(d), '6. Ink tap logged: "' + d + '"');
  const lg = await pg.evaluate(() => { const o = []; const B = window.Blob; window.Blob = function (parts, opt) { o.push(parts.join('')); return new B(parts, opt); };
    let name = null; const a0 = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { name = this.download; };
    const btn = [...document.querySelectorAll('button')].find(b => /Download session log/i.test(b.textContent)); if (btn) btn.click();
    window.Blob = B; HTMLAnchorElement.prototype.click = a0; const j = o.length ? JSON.parse(o[o.length - 1]) : null;
    return { name, keys: j ? Object.keys(j).slice(0, 6) : null, page: j && j.page, boss: j && j.boss, att: j ? j.events.filter(e => e.ev === 'attempt').length : 0 }; });
  ok(lg.keys && lg.keys[0] === 'tool' && /^HighCaps v(1[7-9]|[2-9][0-9])(\.\d+)?$/.test(lg.page) && lg.boss === 'blooper' && lg.att >= 1, '6. the log says what it is: ' + JSON.stringify(lg.keys) + ' page "' + lg.page + '", boss ' + lg.boss + ', ' + lg.att + ' attempt event(s)');
  ok(/^HighCaps-v(1[7-9]|[2-9][0-9])(\.\d+)?-blooper-\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.json$/.test(lg.name || ''), '6. file name ' + lg.name);
  ok(!errs.length, '6. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
