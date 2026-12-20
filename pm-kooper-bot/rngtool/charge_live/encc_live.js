//@ ChargeTime v307 (Any% English, Crooked Cartridge, US): the page glue for the two kzn_03 Spike Top fights. Included by page_template.html
//@ after gl_live.js; needs charge_live/encc_model.js (ECM), charge_live/encc_data.js (ECD: the banner's line), shared/shake_core.js (SHK),
//@ shared/shake_search.js (SHKSEARCH) and the page globals (shkSample / shkChanged / SHK_WASM from shake_live.js; v320: the reads sample through ecBox, not shkBox, CPH, consoleRate,
//@ psPD, playBeeps, cancelBeeps, beepsInFlight, pressTime, earliestFrame, num, slog).
/* The category "Any% (English, Crooked Cartridge)" (s-cat any-en-cc) runs only this, on the Glitchless capture path (GL_ON with EC_ON: onFrame0
 * hands every picture here right after the coin detector and returns; Any% and Glitchless never run it). The route column:
 *   1. "Kolorado: Yeowch (kzn_02)": the optional pre-lock. On US the line is "Yaaaah!!!" ([Shake][PrintRising], size 48, 9 glyphs) and with
 *      B held it rises through the bubble's top (whole on one picture at most). v320: read off the glyphs' bottom edges (their y bits, ECM
 *      kolLook) on its 5 frames -> one seed; fight 1's banner read is then checked against it (a banner seed 0..KOL.WIN draws on), and when
 *      the banner alone gives no seed or too many, the seeds in that window are tried (ecKolWindow). Nothing else depends on it.
 *   2. "Fight 1: top-left Spike Top: jump First Strike → T1 Fright Jar" and 3. "Fight 2: top-right Spike Top: hammer First Strike → T1
 *      Fright Jar": the First Strike banner "You made the First Strike!!" read off the capture (23 shaking glyphs, 36 frames at rest), the
 *      seed carried from the banner's last frame to the Fright Jar's rolls (ECM), the beep on the target screen's final A for "all flee"
 *      (fight 1: Spike Top < 60 and Lava Bubble < 50; fight 2: both Spike Tops < 60), the battle coin's spin phase (v284) weighing the coin's
 *      tick. README v307. */
var EC = { st: 'off', step: 1, rows: null, msg: '' };
const EC_FR = { MINP: 12, DOWN: 3, MAXF: 48, DET: 0.3, HORIZON: 1800, LAT: 5.2, PLAN_LOCK_MS: 1500, GMAX: 16, KOL_GONE: 6, KOL_MINBITS: 27,
  FIRST_LEAD_MS: 1500, MOVE_LEAD_MS: 2500, MOVE_GAIN: 0.05, RETIME_MS: 1000, STRIP_BACK: 75, STRIP_AHEAD: 45 };
/* v321 (console 12-19 08:35 / 08:39): (1) a coin replan moved fight 1's beeps (08:35) from 4.8 s to 1.8 s ahead (the first beep 0.8 s after the
 * change): all three beeped (the clip's audio) but the runner did not press on them and pressed 9 s later, blind (ticks 494 / 496: the Spike Top
 * stayed); 08:39's fight 2 moved to 1.5 s ahead onto a tick that fails on the true state. Now: a plan's first beep is FIRST_LEAD_MS ahead at
 * least, a move MOVE_LEAD_MS, and the plan only moves when its own frame has fallen under the aim on the new weights and the new one is
 * MOVE_GAIN better, or to an earlier frame still at the aim; otherwise it is kept (and re-timed, before its first beep, when the fitted D moves its picture). (2) the coin read fits D
 * with the phase (ECM.weighD); fight 2 after fight 1's make starts from ENV f2make (D 0, 2 frames of doubt). */
/* v320 (console 12-18 18:29: the page never saw either banner; the overlay said "watching for the banner" through both fights): the banner's
 * region (ECD.ban.region) is in CONSOLE capture px (measured on the runner's clips), but the reads sampled it through shkBox, which takes
 * RENDER px (game picture at x 310, 3 px a game px) and maps them onto the capture with chgMap: the box landed 26 px left, 9 px up and 9 %
 * too big, and no picture scored over 0.30. ecBox maps console px through the runner's own area adjustment only (chgMap against its default
 * CHG_MAP0): the identity at the defaults. GMAX (v320, the same clip): fight 2's banner after fight 1's make had 4-11 world draws on every
 * frame and one frame never seen (58 draws), past verify's span with 3 (1..52): no seed; 16 a frame (1..78) reads it. */
function ecBox(x, y, w, h) {
  const M0 = typeof CHG_MAP0 !== 'undefined' ? CHG_MAP0 : [3.2637, 272.82, 3.3221, -31.09], [SX, OX, SY, OY] = typeof chgMap === 'function' ? chgMap() : M0;
  const fx = X => (X - M0[1]) / M0[0] * SX + OX, fy = Y => (Y - M0[3]) / M0[2] * SY + OY, x0 = fx(x), y0 = fy(y);
  return { x: x0 / 1280, y: y0 / 720, w: (fx(x + w) - x0) / 1280, h: (fy(y + h) - y0) / 720 };
}
function ecGray(L) { const [x, y, w, h] = L.region, P = SHK.PAD; return shkSample(ecBox(x - P, y - P, w + 2 * P, h + 2 * P), L.W, L.H); }
function ecSmall(L) { const [x, y, w, h] = L.region, P = SHK.PAD; return shkSample(ecBox(x - P, y - P, w + 2 * P, h + 2 * P), Math.floor(L.W / 3), Math.floor(L.H / 3)); }
let EC_LINE = null;
function ecLine() { if (!EC_LINE && typeof SHK !== 'undefined' && typeof ECD !== 'undefined') EC_LINE = SHK.lineOf(ECD.ban); return EC_LINE; }
const ecRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const ecHex = s => (s >>> 0).toString(16).padStart(8, '0');
const ecFight = () => (EC.step === 2 ? 'f2' : 'f1');
function ecLog(ev, d) { if (typeof slog === 'function') slog(ev, Object.assign({ cat: 'any-en-cc' }, d || {})); }
const EC_KOL_WATCH = 'watching for his "Yaaaah!!!" (optional: the banners read without it)';
const EC_ROWS0 = () => ({ 0: { cls: 'watch', text: EC_KOL_WATCH }, 1: { cls: 'watch', text: 'waiting for the First Strike banner' }, 2: { cls: 'watch', text: 'waiting for the First Strike banner' } });
function ecReset(why, keepRows) {
  if (EC.job) { try { EC.job.stop(); } catch (e) {} }
  const step = EC.step || 1, rows = keepRows && EC.rows ? EC.rows : EC_ROWS0();
  const kol = EC.kol || kolNew(), jun = EC.jun || junNew();
  EC = { st: 'watch', step, kol, jun, why: why || null, rows, msg: 'watching for the First Strike banner (' + (step === 2 ? 'fight 2: hammer' : 'fight 1: jump') + ').', fr: [], last: null, lastSmall: null, down: 0,
    states: null, tables: null, plan: null, tL: null, cph: 0, result: null };
  EC.rows[step] = { cls: 'watch', text: 'watching for the banner…' };
  ecShow();
}
/* ---------- every picture (onFrame0, this category only) ---------- */
function ecFrame(t, present) {
  if (EC.st === 'off') { ecReset('on'); ecLog('ecOn', { fight: ecFight() }); }
  const L = ecLine(); if (!L) return;
  if (EC.st === 'watch' && (EC.step || 1) === 1) { if (EC.kol && EC.kol.st === 'watch' && EC.jun) ecJunStep(t); ecKolStep(t); }     // v337: his jungle shout while his "Yaaaah!!!" is not yet up
  if (EC.st === 'watch' || EC.st === 'pressed' || EC.st === 'failed' || EC.st === 'done') return ecWatch(t, L);
  if (EC.st === 'reading') return ecReadStep(t, L);
  if (EC.st === 'planned' || EC.st === 'carried') return ecBattleStep(t);
}
function ecLook(L, start) {
  if (start) { const gs = ecSmall(L); if (!gs) return null; if (!shkChanged(gs, EC.lastSmall)) return { same: true }; EC.lastSmall = gs; if (SHK.detectSmall(L, gs) < EC_FR.DET) return null; }
  const g = ecGray(L); if (!g) return null;
  const det = SHK.detect(L, g); if (det.score < EC_FR.DET) return { g, det, np: 0 };
  const pres = SHK.presence(L, g, det, 6), np = pres.sc.filter(v => v >= 0.6).length;
  return { g, det, pres, np };
}
function ecWatch(t, L) {
  const r = ecLook(L, true); if (!r || r.same || !r.pres || r.np < EC_FR.MINP) return;
  if (EC.st === 'pressed' || EC.st === 'failed' || EC.st === 'done') {     // a banner after a fight: the next fight (or the same one again)
    const was = EC.step; if (EC.st === 'pressed' && EC.step === 1) EC.step = 2; ecReset('banner again', true); ecLog('ecRoute', { from: was, to: EC.step, why: 'banner' });
  }
  EC.st = 'reading'; EC.t0 = t; EC.rate = ecRate(); EC.fr = []; EC.last = r.g; EC.down = 0;
  ecLog('ecSeen', { fight: ecFight(), score: +r.det.score.toFixed(3), glyphs: r.np });
  EC.rows[EC.step] = { cls: 'read', text: 'reading the banner…' }; EC.msg = 'First Strike banner seen, reading…'; ecAdd(t, r); ecShow();
}
function ecAdd(t, r) { EC.fr.push({ t, pres: r.pres, det: r.det }); EC.down = 0; if (EC.fr.length >= EC_FR.MAXF) ecAnalyse('held'); else if (typeof ecEarlyMaybe === 'function') ecEarlyMaybe(); }
function ecReadStep(t, L) {
  const g = ecGray(L); if (!g) return;
  if (!shkChanged(g, EC.last)) { if (EC.down > 0 && ++EC.down >= EC_FR.DOWN) ecAnalyse('gone'); return; }     // the same picture: a game frame again, or the black after the banner (counted once it is gone)
  EC.last = g;
  const r = ecLook(L, false);
  if (r && r.pres && r.np >= EC_FR.MINP) return ecAdd(t, Object.assign(r, { g }));
  if (++EC.down >= EC_FR.DOWN) ecAnalyse('gone');
}
const ecAC = n => { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, 0x5D588B65) >>> 0; c = (Math.imul(c, 0x5D588B65) + 1) >>> 0; } return [a, c]; };
function ecAnalyse(why) {
  EC.st = 'search'; const C = ECM.chainOf(EC.fr, ECD.ban.tb);
  if (C.length < 4) { ecLog('ecFallback', { why: 'too few banner frames (' + C.length + '): watching again', falseStart: true }); ecReset('false start', true); return; }
  const cons = ECM.anchorCons(C, ecAC);
  ecLog('ecFrames', { why, pictures: EC.fr.length, frames: C.length, anchor: cons.A, nAbs: cons.nAbs, nvis: C.map(c => c.nvis) });
  if (cons.nAbs < 24) return ecFail('too few shake bits (' + cons.nAbs + ')');
  EC.chain = C; EC.rows[EC.step] = { cls: 'read', text: 'searching the seed…' }; EC.msg = 'searching the seed (' + C.length + ' frames, ' + cons.nAbs + ' bits)…'; ecShow();
  const t1 = performance.now();
  if (typeof ecFastRead === 'function' && ecFastRead(C, cons, t1)) return;     // v334: the narrow windows first (Kolorado's seed, fight 1's), the early sweep
  ecFull(C, cons, t1);
}
function ecFull(C, cons, t1) {
  const J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 200000 }) : null;
  if (!J) return ecFail('no worker / kernel for the search');
  EC.job = J;
  J.done.then(hits => { if (EC.job === J) EC.job = null; if (hits == null || EC.st !== 'search') return; ecSolved(hits, C, cons, t1); });
}
function ecSolve(hits, C, cons) {
  const eq = Array.from({ length: ECM.BAN.NG }, () => [false, false]), sols = [];
  for (const h of hits) { for (const s of SHK.verify(h, C, cons.A, 0, eq, 1, EC_FR.GMAX, 4, ECM.BAN.NG + 1, true, 2)) sols.push(s); if (sols.length > 32) break; }
  return sols;
}
function ecSolved(hits, C, cons, t1, via, pre) {
  let sols = pre || ecSolve(hits, C, cons);
  ecLog('ecSearch', { fight: ecFight(), hits: hits.length, seeds: sols.length, first: sols.slice(0, 4).map(s => ecHex(s.s[0])), gaps: sols.slice(0, 2).map(s => s.gaps.join(',')), ms: Math.round(performance.now() - t1), via: via || 'full' });
  sols = ecKolCarry(sols, C, cons);
  if (!sols.length) return ecFail('no seed fits the frames read');
  if (sols.length > 16) return ecFail(sols.length + ' seeds fit');
  const seeds = []; for (const sol of sols) seeds.push(...ECM.seedsOf([sol], ECM.fixFrames(C, sol)));
  const S = ECM.statesOf(seeds), x = seeds[0], Cf = ECM.fixFrames(C, sols[0]);
  // the banner's last frame L: the last chain frame's picture + the frames left (pre), each a frame on the console's clock
  EC.tL = Cf[Cf.length - 1].t + x.pre * EC.rate; EC.states = S; EC.seeds = seeds; if (typeof ecCarrySet === 'function') ecCarrySet(seeds);
  EC.make = ecFight() === 'f2' && (x.floor || 1) >= 2; EC.D0 = ECM.envOf(EC.make ? 'f2make' : ecFight()).D; EC.D = EC.D0; EC.Dt = EC.D0; EC.dsp = EC.make ? ECM.DSP2 : ECM.DSP;
  ecLog('ecCands', { fight: ecFight(), seeds: seeds.map(s => ecHex(s.s)), F: x.F, pre: x.pre, states: S.length, strong: x.ncs.filter(q => q.w >= 1).map(q => q.nc) });
  EC.st = 'carried'; EC.rows[EC.step] = { cls: 'ok', text: 'read ✓ (' + seeds.map(s => ecHex(s.s)).join(', ') + ') · working out the odds…' };
  EC.msg = 'banner read: ' + S.length + ' coin phases; planning the Fright Jar…'; ecShow();
  ecTable(); ecPlan('read');
}
function ecFail(why) { EC.st = 'failed'; ecLog('ecFallback', { fight: ecFight(), why }); EC.rows[EC.step] = { cls: 'bad', text: 'not read (' + why + '): press as usual' }; EC.msg = 'banner not used: ' + why + '. Click the fight row to watch again.'; ecShow(); }
/* the outcome table: every state, A ticks from the earliest the menus allow (the fight's menu + menuMin) for HORIZON ticks */
function ecFrom() { const F = ECM.FIGHTS[ecFight()]; return F.menu + F.menuMin; }
function ecTable() { const t1 = performance.now(), from = ecFrom(); EC.tables = (typeof ecTablesPre === 'function' && ecTablesPre(from)) || EC.states.map(x => ECM.table(x, ecFight(), from, EC_FR.HORIZON));
  ecLog('ecTable', { fight: ecFight(), states: EC.states.length, from, ticks: EC_FR.HORIZON, ms: Math.round(performance.now() - t1) }); }
/* the battle coin's spin starts (CPH, from the banner's end on): each a picture from L (minus the read's latency) against each state's coin
 * ticks + D */
function ecCoinWeigh() {
  if (typeof CPH === 'undefined' || !EC.states || EC.tL == null) return 0;
  const E = CPH.ev.filter(e => e.t > EC.tL).map(e => ({ f: (e.t - EC.tL) / EC.rate - EC_FR.LAT, d: e.draw, c: e.c })).filter(e => e.d != null);
  if (E.length === EC.cph) return E.length; EC.cph = E.length; if (!E.length) return 0;
  const W = ECM.weighD(EC.states, EC.tables, E, ecFight(), { D0: EC.D0 });
  if (W.D !== EC.D || (W.Dhat != null && Math.abs(W.Dhat - EC.Dt) > 0.25)) ecLog('ecDfit', { fight: ecFight(), D0: EC.D0, D: W.D, Dhat: W.Dhat != null ? +W.Dhat.toFixed(2) : null, starts: W.n });
  EC.D = W.D; EC.Dt = W.Dhat != null && W.n >= ECM.DFIT.MIN ? Math.round(W.Dhat * 4) / 4 : W.D;
  return E.length;
}
function ecWeights() { const W = EC.states.reduce((a, x) => a + x.w, 0), ws = EC.states.map(x => x.w / W).sort((a, b) => b - a); let c = 0, k = 0; for (const w of ws) { c += w; k++; if (c >= 0.5) break; } return { top: ws[0] || 0, n50: k, n: ws.length }; }
function ecAim() { const el = typeof document !== 'undefined' && document.getElementById('ec-aim'); const v = el ? parseFloat(el.value) : 0.95; return v > 0 && v < 1 ? v : 0.95; }
/* the plan: the chances now (the coin's weights), the press spread (+-1 frame of doubt on the tick -> picture offset D) -> the A tick; beeps on
 * it (playBeeps: the page's beep path, the beep offset and the video lag as in Any%); a series under way is kept */
function ecPlan(why) {
  if (!EC.tables || !EC.states) return;
  const fid = ecFight(), D = EC.Dt != null ? EC.Dt : ECM.envOf(fid).D, rate = EC.rate, t0 = EC.tL - (typeof num === 'function' ? num('vlag') : 0) - rate;     // t0: L's picture (a picture shows its frame a frame late), the video lag
  const p = ECM.chances(EC.states, EC.tables), PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], from = EC.tables[0].from, aim = ecAim();
  const now = performance.now(), old = EC.plan, begun = typeof beepsInFlight === 'function' && beepsInFlight(now);
  const nB = typeof nBeeps === 'function' ? nBeeps() : 3, gap = typeof num === 'function' ? num('gapms') : 500, off = typeof num === 'function' ? num('off') : 0;
  const tAt = a => (typeof pressTime === 'function' ? pressTime(t0, rate, a + D) : t0 + (a + D - 0.5) * rate);
  // the first beep LEAD ahead at least (a move: MOVE_LEAD_MS), and the page's own earliest (the menus)
  const lead = old ? EC_FR.MOVE_LEAD_MS : EC_FR.FIRST_LEAD_MS, eL = Math.ceil((now + lead + (nB - 1) * gap - t0) / rate + 0.5 - off - D);
  const eF = typeof earliestFrame === 'function' ? Math.ceil(earliestFrame(t0, rate, now) - D) : eL, earliest = Math.max(from, eF, eL);
  const P = ECM.plan(p, from, earliest, PD, { aim, dsp: EC.dsp }); if (!P) return;
  const Wt = ecWeights(), plan = Object.assign(P, { why, fight: fid, states: EC.states.length, top: +Wt.top.toFixed(3), n50: Wt.n50, cph: EC.cph, D, tPress: tAt(P.A), t0, rate });
  if (old) {
    const pOld = old.A - from >= 0 && old.A - from < P.s.length ? P.s[old.A - from] : 0, tOld = tAt(old.A);
    // a move: the old frame fell under the aim and the new one is MOVE_GAIN better, or an earlier frame that still reaches the aim (time
    // saved); never inside MOVE_LEAD_MS of the old press or once its beeps have begun
    const better = (pOld < aim - 0.005 && P.p >= pOld + EC_FR.MOVE_GAIN) || (P.A < old.A && P.p >= aim && P.p >= pOld - 0.01);
    const keep = begun || old.tPress - now < EC_FR.MOVE_LEAD_MS || old.A === P.A || !better;
    if (keep) {
      // the same frame: its chance on the new weights; re-timed for a new D only before its first beep, with RETIME_MS to spare
      Object.assign(old, { p: pOld, raw: p[old.A - from] || 0, top: plan.top, n50: plan.n50, cph: plan.cph, s: P.s, from, D: old.D, t0, rate });
      if (Math.abs(tOld - old.tPress) >= rate / 2 && !begun && old.tPress - (nB - 1) * gap - now >= EC_FR.RETIME_MS && tOld - (nB - 1) * gap - now >= EC_FR.RETIME_MS) {
        ecLog('ecRetime', { fight: fid, A: old.A, D, msMoved: Math.round(tOld - old.tPress) });
        if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'any-en-cc retime' }); old.tPress = tOld; old.D = D; old.beeped = typeof playBeeps === 'function' ? !!playBeeps(tOld) : false; }
      if (old.A !== P.A && why !== 'read') ecLog('ecPlanKept', { fight: fid, A: old.A, pNow: +pOld.toFixed(3), other: P.A, pOther: +P.p.toFixed(3), inMs: Math.round(old.tPress - now), why: begun ? 'beeping' : old.tPress - now < EC_FR.MOVE_LEAD_MS ? 'too close' : pOld >= aim - 0.005 ? 'still at the aim (only an earlier frame at the aim moves it)' : 'not enough better' });
      EC.rows[EC.step] = { cls: EC.rows[EC.step].cls, text: ecPlanText(old) }; ecShow(); return;
    }
    plan.moved = { from: old.A, at: now };
  }
  EC.plan = plan; EC.st = 'planned'; EC.rows[EC.step] = { cls: plan.aimed ? 'ok' : 'read', text: ecPlanText(plan) };
  const top = EC.states.slice().sort((a, b) => b.w - a.w)[0], r = top ? ECM.rollsAt(top, fid, plan.A) : null;
  ecLog('ecPlan', { fight: fid, A: plan.A, p: +plan.p.toFixed(3), raw: +plan.raw.toFixed(3), win: plan.win, aimed: plan.aimed, later: !!plan.later, wait: plan.wait, states: plan.states, top: plan.top, n50: plan.n50, cph: plan.cph, why, tPress: Math.round(plan.tPress), earliest, D, make: !!EC.make, moved: plan.moved ? plan.moved.from : null, topRolls: r });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'any-en-cc replan' });
  const ok = typeof playBeeps === 'function' ? playBeeps(plan.tPress) : false; plan.beeped = !!ok;
  ecLog('ecBeep', { fight: fid, A: plan.A, ok: !!ok, inMs: Math.round(plan.tPress - now) });
  ecShow();
}
function ecPlanText(P) {
  if (!P) return ''; const s = (Math.max(0, P.tPress - (EC.tL || 0)) / 1000).toFixed(1), w = P.win ? P.win[1] - P.win[0] + 1 : 1;
  const mv = P.moved && performance.now() - P.moved.at < 3000 ? ' · MOVED' : '';
  return 'A at +' + s + ' s after the banner: all flee ~' + Math.round(100 * P.p) + '% (' + w + '-frame window)' + (P.aimed ? '' : ' (no frame reaches the aim in 60 s: the best)') + mv;
}
function ecBattleStep(t) {
  const n = ecCoinWeigh();
  if (n && n !== EC.planCph) { EC.planCph = n; const W = ecWeights(); ecLog('ecCoin', { fight: ecFight(), starts: n, top: +W.top.toFixed(3), n50: W.n50 }); ecPlan('coin'); }
  if (EC.plan && performance.now() > EC.plan.tPress + 400) { EC.st = 'pressed'; ecLog('ecPressed', { fight: ecFight(), A: EC.plan.A, p: +EC.plan.p.toFixed(3), note: 'tPress + 400 ms (not a press read)' }); EC.rows[EC.step] = { cls: 'ok', text: ecPlanText(EC.plan) + ' · pressed?' }; EC.msg = 'Fright Jar done? Mark the result below (logged).'; ecShow(); }
  else if (EC.plan) ecShow(true);
}
function ecMark(res) {
  if (!EC.plan) return; EC.result = res; const fid = ecFight();
  const top = EC.states.slice().sort((a, b) => b.w - a.w)[0], pred = top ? ECM.rollsAt(top, fid, EC.plan.A) : null;
  ecLog('ecResult', { fight: fid, result: res, A: EC.plan.A, p: +EC.plan.p.toFixed(3), topRolls: pred, top: +ecWeights().top.toFixed(3) });
  EC.rows[EC.step] = { cls: res === 'all' ? 'ok' : 'bad', text: (res === 'all' ? 'all fled ✓' : 'not all fled') + ' · ' + ecPlanText(EC.plan) };
  if (EC.step === 1) { EC.step = 2; EC.st = 'watch'; EC.plan = null; EC.states = null; EC.tables = null; EC.rows[2] = { cls: 'watch', text: 'watching for the banner…' }; EC.msg = 'fight 2: watching for the hammer First Strike banner.'; }
  else { EC.st = 'done'; EC.msg = 'both fights marked.'; }
  ecShow();
}
/* ---------- v320: Kolorado's line (route row 1, the optional pre-lock; ECM.KOL) ---------- */
function kolNew() { return { st: 'watch', P: [], last: null, miss: 0, seed: null, t: null, job: null, carry: null }; }
function kolSample() { const R = ECM.KOL.region; return typeof shkSample === 'function' ? shkSample(ecBox(R[0], R[1], R[2], R[3]), ECM.KOL.SW, ECM.KOL.SH) : null; }
function kolRow(cls, text) { if (EC.rows) EC.rows[0] = { cls, text }; ecShow(); }
function ecKolStep(t) {
  const K = EC.kol; if (!K || (K.st !== 'watch' && K.st !== 'reading')) return;
  const g = kolSample(); if (!g || !shkChanged(g, K.last)) return; K.last = g;
  let br = 0, n = 0; for (let i = 0; i < g.length; i += 97) { n++; if (g[i] > 200) br++; }     // the bubble fills most of the box: else nothing to look at
  const r = br >= 0.45 * n ? ECM.kolLook(g) : { ok: false };
  if (r.ok) { if (K.st === 'watch') { K.st = 'reading'; K.P = []; ecLog('ecKolSeen', { glyphs: r.nb, score: +r.score.toFixed(3) }); kolRow('read', 'reading his line…'); }
    K.P.push({ t, r }); K.miss = 0; if (K.P.length >= 40) ecKolAnalyse(); else if (typeof ecKolEarly === 'function') ecKolEarly(); return; }     // his line is 5 frames: a bubble that stays this long is read as it is
  if (K.st === 'reading' && ++K.miss >= EC_FR.KOL_GONE) ecKolAnalyse();
}
function kolFail(why, quiet) { const K = EC.kol; K.st = quiet ? 'watch' : 'failed'; K.P = []; ecLog('ecKolFallback', { why, watchAgain: !!quiet });
  if (quiet) kolRow('watch', EC_KOL_WATCH); else kolRow('watch', 'not read (' + why + '): optional, the banners read without it. Click to watch again'); }
function ecKolAnalyse() {
  const K = EC.kol, F = ECM.kolFrames(K.P), cons = ECM.kolCons(F, ecAC);
  ecLog('ecKolFrames', { frames: F.length, bits: cons.nAbs, bots: F.map(f => f.r.bots), levels: F.filter(f => !f.r.bits).length });
  if (F.length < 3) return kolFail('a false start (' + F.length + ' frames)', true);
  if (cons.nAbs < EC_FR.KOL_MINBITS) return kolFail('too few bits (' + cons.nAbs + ')');
  const jw = ecJunWindow(F, cons);     // v337: within JUN.WIN draws of his jungle shout's seed: no search
  if (jw != null) { if (K.early) { try { K.early.J.stop(); } catch (e) {} K.early = null; } if (K.job) { try { K.job.stop(); } catch (e) {} K.job = null; }
    K.seed = jw; K.t = F[F.length - 1].t; K.st = 'read'; K.via = 'jungle'; ecLog('ecKolRead', { seed: ecHex(K.seed), frames: F.length, bits: cons.nAbs, via: 'jungle' });
    kolRow('ok', 'read ✓ (' + ecHex(K.seed) + ') · carries to fight 1\'s banner'); return; }
  const J = (typeof ecKolEarlyTake === 'function' && ecKolEarlyTake(F, cons)) || (typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 64 }) : null);     // v334: the search begun on his 4th frame
  if (!J) return kolFail('no worker / kernel for the search');
  K.st = 'search'; K.job = J; kolRow('read', 'searching his seed…'); const t1 = performance.now();
  J.done.then(hits => { if (K.job !== J) return; K.job = null; if (hits == null) return; const ok = [];
    for (const h of hits) { const e = ECM.kolCheck(h, F); if (e != null) ok.push(e); }
    ecLog('ecKolSearch', { hits: hits.length, seeds: ok.map(ecHex), ms: Math.round(performance.now() - t1) });
    if (ok.length !== 1) return kolFail(ok.length ? ok.length + ' seeds fit' : 'no seed fits');
    K.seed = ok[0]; K.t = F[F.length - 1].t; K.st = 'read'; ecLog('ecKolRead', { seed: ecHex(K.seed), frames: F.length, bits: cons.nAbs });
    kolRow('ok', 'read ✓ (' + ecHex(K.seed) + ') · carries to fight 1\'s banner'); });
}
/* fight 1's banner against Kolorado's seed: the banner's seeds within KOL.WIN draws of his are kept (the rest dropped when some are in);
 * none or too many from the banner alone: every seed in the window is tried at the banner's anchor (verify, as the search's hits are) */
function ecKolWindow(C, cons) {
  const K = EC.kol, out = []; if (!K || K.seed == null) return out;
  const eq = Array.from({ length: ECM.BAN.NG }, () => [false, false]); let s = K.seed >>> 0;
  for (let d = 0, n = ECM.KOL.WIN + 60 * (cons.A + 1); d <= n && out.length <= 16; d++, s = ECM.adv(s)) for (const x of SHK.verify(s, C, cons.A, 0, eq, 1, EC_FR.GMAX, 4, ECM.BAN.NG + 1, true, 2)) out.push(x);
  return out;
}
function ecKolCarry(sols, C, cons) {
  const K = EC.kol; if ((EC.step || 1) !== 1 || !K || K.st !== 'read' || K.seed == null) return sols;
  const dist = sols.map(x => ECM.stepsTo(K.seed, x.s[0], ECM.KOL.WIN)), near = sols.filter((x, i) => dist[i] >= 0);
  let out = sols, via = 'banner';
  if (!sols.length || sols.length > 16) { const w = ecKolWindow(C, cons); if (w.length) { out = w; via = 'window'; } }
  else if (near.length && near.length < sols.length) { out = near; via = 'filtered'; }
  const d = out.length ? ECM.stepsTo(K.seed, out[0].s[0], ECM.KOL.WIN) : -1;
  K.carry = { via, draws: d, banner: sols.length, kept: out.length }; ecLog('ecKolCarry', Object.assign({ kol: ecHex(K.seed) }, K.carry));
  kolRow(d >= 0 ? 'ok' : 'watch', 'read ✓ (' + ecHex(K.seed) + ') · ' + (d >= 0 ? 'fight 1\'s banner ' + d + ' draws on' + (via === 'window' ? ' (found from his seed)' : ' ✓') : 'fight 1\'s banner not within ' + ECM.KOL.WIN + ' draws: not used'));
  return out;
}
/* ---------- v337: Kolorado's jungle shout (the row above his "Yaaaah!!!", the optional pre-lock's pre-lock; ECM.JUN) ----------
 * The runner (v333's clips): "you would come from the blue pipe, lzs to get oob, then immediately enter the volcano and kolorado would speak
 * again". His shout when the Spear Guys hold him (US MSG 0x1000BC: page 1 "Yaaaaaaargh!!", page 2 "Yeeeeek! / H---E---L---P... HELP!!") is
 * read off each glyph's centroid (ECM.junLook) once a page has K frames: page 2 first from page 1's end (a window of P12WIN draws, on this
 * thread), else the 2^32 search in the workers, its hits chained through the page's frames (ECM.junChain: one must fit them all); each later
 * frame then moves the seed on (ECM.junExtend). His "Yaaaah!!!" is then looked for within JUN.WIN draws of the last page's end (ECM.scanWin,
 * a few ms) before the 2^32 search (the 09:16 / 09:18 attempt: 2739 draws from page 2's end; 5.1 s for the search). Nothing depends on it:
 * no read, or a seed out of the window, and his line is searched as before. window.__ecJun = false: off. */
const EC_JUN_WATCH = 'watching for his "Yaaaaaaargh!!" (optional: his "Yaaaah!!!" reads without it)';
function junNew() { return { st: 'watch', cur: null, pages: {}, last: null, miss: 0, seed: null, src: 0, row: { cls: 'watch', text: EC_JUN_WATCH }, used: null }; }
function junRow(cls, text) { const J = EC.jun; if (J) J.row = { cls, text }; ecShow(); }
const junOn = () => !(typeof window !== 'undefined' && window.__ecJun === false);
function junSample(w, h) { const R = ECM.JUN.region; return typeof shkSample === 'function' ? shkSample(ecBox(R[0], R[1], R[2], R[3]), w, h) : null; }
function ecJunStep(t) {
  const J = EC.jun; if (!J || !junOn() || J.st === 'off') return;
  const s = junSample(149, 26); if (!s) return; let br = 0; for (let i = 0; i < s.length; i++) if (s[i] > 200) br++;
  if (br < 0.6 * s.length) { if (J.cur && ++J.miss >= 8) junPageEnd(); return; }
  const g = junSample(ECM.JUN.SW, ECM.JUN.SH); if (!g || !shkChanged(g, J.last)) return; J.last = g;
  const r = ECM.junLook(g); if (!r.ok) { if (J.cur && ++J.miss >= 8) junPageEnd(); return; }
  J.miss = 0; if (!J.cur || J.cur.p !== r.page) { if (J.cur) junPageEnd(); J.cur = { p: r.page, F: [], st: 'collect', t0: t }; ecLog('ecJunSeen', { page: r.page, score: +r.score.toFixed(3) }); if (J.st !== 'read') { J.st = 'reading'; junRow('read', 'reading his shout (page ' + r.page + ')…'); } }
  const P = J.cur; if (ECM.junSame(r, P.F[P.F.length - 1])) return;
  r.t = t; P.F.push(r);
  if (P.st === 'collect' && P.F.length >= ECM.JUN.K) junAnalyse(P);
  else if (P.st === 'read' && !P.lost) junMove(P, r);
}
// the page's box closed (or another picture): a page still collecting with 4+ frames is read as it is
function junPageEnd() { const J = EC.jun, P = J.cur; J.cur = null; J.miss = 0; if (P && P.st === 'collect') { if (P.F.length >= 4) junAnalyse(P); else ecLog('ecJunFallback', { page: P.p, why: 'a false start (' + P.F.length + ' frames)' }); }
  if (P && P.st === 'read') ecLog('ecJunEnd', { page: P.p, frames: P.n, end: ecHex(P.end), lost: !!P.lost }); }
function junMove(P, f) { const x = ECM.junExtend(P.end, ECM.junBits(f, P.fit)); if (!x) { P.lost = true; ecLog('ecJunLost', { page: P.p, frames: P.n }); return; }
  P.end = x.end; P.n++; junSeedSet(P); }
function junSeedSet(P) { const J = EC.jun; if (P.p >= J.src) { J.seed = P.end; J.src = P.p; J.t = P.F[P.F.length - 1].t; } }
function junAnalyse(P) {
  const J = EC.jun, fit = ECM.junFit(P.F); let a = -1, nb = -1;
  for (let j = 0, good = 0; j < P.F.length && good < 4; j++) { if (!fit.use[j]) continue; good++;     // the first 4 frames at rest (page 1 rises into place first)
    const n = ECM.junBits(P.F[j], fit).filter(b => b >= 0).length; if (n > nb) { nb = n; a = j; } }
  if (a < 0 || nb < 20) { P.st = 'failed'; ecLog('ecJunFallback', { page: P.p, why: 'too few bits (' + nb + ')' }); if (J.st !== 'read') junRow('watch', 'not read (too few bits): optional, his "Yaaaah!!!" reads without it'); return; }
  P.fit = fit; P.a = a; P.st = 'search'; const cons = ECM.junCons(ECM.junBits(P.F[a], fit), ecAC), t1 = performance.now();
  ecLog('ecJunFrames', { page: P.p, frames: P.F.length, anchor: a, bits: cons.nAbs, bad: fit.use.filter(u => !u).length });
  const take = (hits, via) => {     // the hits chained through every frame the page has so far: one must fit
    const R = P.F.slice(a).map(f => ECM.junBits(f, fit)), ok = new Map();
    for (const h of hits) { const c = ECM.junChain(h, R); if (c) ok.set(c.end, { s0: h >>> 0, c }); }
    ecLog('ecJunSearch', { page: P.p, via, hits: hits.length, seeds: [...ok.values()].map(x => ecHex(x.s0)), frames: R.length, ms: Math.round(performance.now() - t1) });
    if (ok.size !== 1) return false;
    const [x] = ok.values(); P.st = 'read'; P.s0 = x.s0; P.end = x.c.end; P.n = R.length; junSeedSet(P); J.st = 'read';
    ecLog('ecJunRead', { page: P.p, via, seed: ecHex(P.s0), end: ecHex(P.end), frames: R.length, bits: cons.nAbs });
    junRow('ok', 'read ✓ (' + ecHex(J.seed) + ') · carries to his "Yaaaah!!!"'); return true;
  };
  const p1 = J.pages[1]; J.pages[P.p] = P;
  if (P.p === 2 && p1 && p1.end != null && take(ECM.scanWin(cons, p1.end, ECM.JUN.P12WIN, 64), 'page 1')) return;
  const job = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 1024 }) : null;
  if (!job) { P.st = 'failed'; return; }
  P.job = job; if (J.st !== 'read') junRow('read', 'searching its seed…');
  job.done.then(hits => { P.job = null; if (hits == null || EC.jun !== J || P.st !== 'search') return;
    if (!take(hits, 'search')) { P.st = 'failed'; if (J.st !== 'read') { J.st = 'watch'; junRow('watch', 'not read (' + (hits.length ? 'no single seed fits' : 'no seed fits') + '): optional, his "Yaaaah!!!" reads without it'); } } });
}
/* his "Yaaaah!!!" frames against the jungle's seed: the kolCheck bases within JUN.WIN draws of it -> his seed (one, or null) */
function ecJunWindow(F, cons) {
  const J = EC.jun; if (!junOn() || !J || J.seed == null) return null; const t1 = performance.now();
  const ok = []; for (const b of ECM.scanWin(cons, J.seed, ECM.JUN.WIN, 16)) { const e = ECM.kolCheck(b, F); if (e != null) ok.push([b, e]); }
  const d = ok.length === 1 ? ECM.stepsTo(J.seed, ok[0][0], ECM.JUN.WIN) : -1;
  J.used = { draws: d, hits: ok.length, frames: F.length, ms: Math.round(performance.now() - t1) }; ecLog('ecJunCarry', Object.assign({ jun: ecHex(J.seed), page: J.src }, J.used));
  junRow(d >= 0 ? 'ok' : 'watch', 'read ✓ (' + ecHex(J.seed) + ') · ' + (d >= 0 ? 'his "Yaaaah!!!" ' + d + ' draws on ✓' : 'his "Yaaaah!!!" not within ' + ECM.JUN.WIN + ' draws: not used'));
  return d >= 0 ? ok[0][1] : null;
}
/* v321: the frame strip (#ec-strip): the planned fight's final-A ticks from STRIP_BACK before the beeped one to STRIP_AHEAD after it, each
 * coloured by its all-flee chance with the press spread (green: the Aim, amber: half of it, red: under), the beeped tick boxed in gold,
 * the white line now (the tick the console shows, the press offset counted: press when it reaches the gold box, on the last beep) */
function ecStrip() {
  if (typeof document === 'undefined') return; if (typeof ecStripGH === 'function' && ecStripGH()) return; /* v334: the scrolling time box */ const cv = document.getElementById('ec-strip'); if (!cv || !cv.getContext) return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = 56; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const css = k => (typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement).getPropertyValue(k).trim() : '') || null;
  const P = EC.plan, muted = css('--muted') || '#888';
  x.font = '600 11px ' + (css('--mono') || 'monospace');
  if (!P || !P.s || !['planned', 'pressed'].includes(EC.st)) { x.fillStyle = muted; x.fillText(EC.st === 'search' || EC.st === 'reading' ? 'reading the banner…' : 'the frames show here once a fight is planned', 8, 32); EC.stripDraw = null; return; }
  const aim = ecAim(), a0 = P.A - EC_FR.STRIP_BACK, n = EC_FR.STRIP_BACK + EC_FR.STRIP_AHEAD + 1, cw = W / n, Y = 14, CH = 28;
  const good = css('--run3') || '#2e9b4f', mid = css('--lock-doubt') || '#d9a400', bad = css('--bad') || '#c0392b', gold = css('--gold') || '#f2b600';
  for (let k = 0; k < n; k++) { const a = a0 + k, i = a - P.from, q = i >= 0 && i < P.s.length ? P.s[i] : 0;
    x.fillStyle = q >= aim ? good : q >= 0.5 * aim ? mid : bad; x.globalAlpha = a < P.from ? 0.25 : 1; x.fillRect(k * cw + 0.5, Y, Math.max(1, cw - 1), CH); }
  x.globalAlpha = 1; const xa = (P.A - a0) * cw; x.strokeStyle = gold; x.lineWidth = 3; x.strokeRect(xa - 1.5, Y - 4, cw + 3, CH + 8);
  // now: the tick whose picture is up, on the beep's clock (the press offset counted, as pressTime)
  const D = P.D != null ? P.D : 0, off = typeof num === 'function' ? num('off') : 0, tick = (performance.now() - P.t0) / P.rate + 0.5 - off - D;
  if (tick >= a0 - 1 && tick <= a0 + n + 1) { const xn = (tick - a0) * cw; x.fillStyle = css('--cursor') || '#fff'; x.fillRect(xn - 1.5, 2, 3, H - 4); }
  x.fillStyle = muted; x.textAlign = 'left'; x.fillText(Math.round(100 * P.p) + '% at the gold frame', 4, H - 2); x.textAlign = 'right';
  const left = (P.tPress - performance.now()) / 1000; x.fillText(left > 0 ? 'press in ' + left.toFixed(1) + ' s' : 'pressed?', W - 4, H - 2); x.textAlign = 'left';
  EC.stripDraw = { a0, n, A: P.A, tick: +tick.toFixed(2), at: performance.now() };
}
/* ---------- the panel and the route column ---------- */
function ecBadge() {
  if (['reading', 'search'].includes(EC.st)) return { state: 'reading', text: 'READING LINE', why: 'First Strike banner' };
  if (['carried', 'planned', 'pressed'].includes(EC.st) && EC.states) { const W = ecWeights(); return W.top >= 0.9 ? { state: 'ok', text: 'LOCKED', why: 'one state (' + Math.round(100 * W.top) + '%)' } : { state: 'doubt', text: 'NARROWING', why: W.n + ' coin phases, ' + (W.n50 === 1 ? 'one holds ' + Math.round(100 * W.top) + '%' : W.n50 + ' hold half') }; }
  if (EC.st === 'failed') return { state: 'no', text: 'NOT LOCKED', why: 'no read' };
  return { state: 'no', text: 'NOT LOCKED', why: 'watching for the banner' };
}
const EC_HEADS = ['Kolorado: Yeowch (kzn_02)', 'Fight 1: top-left Spike Top: jump First Strike → T1 Fright Jar', 'Fight 2: top-right Spike Top: hammer First Strike → T1 Fright Jar'];
function ecRowHtml(i) { const r = EC.rows[i], cur = (EC.step || 1) === i;
  return '<li class="ecrow shkrow shk-' + r.cls + (cur ? ' shk-cur' : '') + '" data-ec="' + i + '" role="button" tabindex="0" title="' + r.text.replace(/[<>&"]/g, '') + '"><span class="shkt">' + r.text.replace(/[<>&]/g, '') + '</span></li>'; }
function ecShow(light) {
  if (typeof document === 'undefined') return; const el = document.getElementById('ec-route'); if (!el) return;
  if (!EC.rows) EC.rows = EC_ROWS0();
  if (!light || !EC._shown) {
    const kolOn = (EC.step || 1) === 1 && EC.kol && ['watch', 'reading', 'search'].includes(EC.kol.st) && EC.st === 'watch';
    el.innerHTML = EC_HEADS.map((h, i) => '<li class="echead' + ((EC.step || 1) === i || (i === 0 && kolOn) ? ' on' : '') + '" data-ec="' + i + '" role="button" tabindex="0" title="' + h + '"><b>' + (i + 1) + '. ' + h + '</b>' + (i === 0 ? ' <i class="note">optional pre-lock</i>' : '') + '</li>' + ecRowHtml(i)).join(''); EC._shown = true; }
  ecJunShow();
  ecStrip();
  const B = ecBadge(), bb = document.getElementById('ec-badge'); if (bb) { bb.className = 'lockb ' + B.state; bb.dataset.state = B.state; const a = bb.querySelector('b'), s = bb.querySelector('small'); if (a.textContent !== B.text) a.textContent = B.text; if (s.textContent !== B.why) s.textContent = B.why; }
  const st = document.getElementById('ec-status'); if (st) { const txt = 'Fight ' + (EC.step || 1) + ': ' + EC.rows[EC.step || 1].text + (EC.msg ? '\n' + EC.msg : ''); if (st.textContent !== txt) st.textContent = txt; }
  const pl = document.getElementById('ec-plan'); if (pl) { const P = EC.plan; let txt = P ? ecPlanText(P) : '–';
    if (P) { const left = (P.tPress - performance.now()) / 1000; txt += left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : ''; if (!P.beeped) txt += ' · no beeps (too soon)'; }
    if (pl.textContent !== txt) pl.textContent = txt; }
  const rb = document.getElementById('ec-result'); if (rb) rb.hidden = !(EC.plan && ['pressed', 'planned'].includes(EC.st));
}
/* v337: his jungle shout's own list (#ec-pre, above the route column: the route's rows keep their numbers) */
const EC_JUN_HEAD = 'Kolorado: held by the Spear Guys';
function ecJunShow() {
  const el = typeof document !== 'undefined' && document.getElementById('ec-pre'); if (!el) return; const J = EC.jun || junNew(), r = J.row;
  const on = (EC.step || 1) === 1 && EC.st === 'watch' && EC.kol && EC.kol.st === 'watch' && ['watch', 'reading'].includes(J.st);
  const html = '<li class="echead' + (on ? ' on' : '') + '" data-ec="j" role="button" tabindex="0" title="' + EC_JUN_HEAD + '"><b>' + EC_JUN_HEAD + '</b> <i class="note">optional, before 1</i></li>' +
    '<li class="ecrow shkrow shk-' + r.cls + '" data-ec="j" role="button" tabindex="0" title="' + r.text.replace(/[<>&"]/g, '') + '"><span class="shkt">' + r.text.replace(/[<>&]/g, '') + '</span></li>';
  if (el._h !== html) { el.innerHTML = html; el._h = html; }
}
function ecClick(i) {
  if (i === 'j') {     // v337: his jungle shout watched again (its read, and his "Yaaaah!!!" read and carry, cleared; the route back on fight 1)
    ecLog('ecRoute', { row: 'jungle' }); const J = EC.jun; if (J) for (const P of Object.values(J.pages).concat(J.cur ? [J.cur] : [])) if (P.job) { try { P.job.stop(); } catch (e) {} }
    if (EC.kol && EC.kol.job) { try { EC.kol.job.stop(); } catch (e) {} } EC.jun = junNew(); EC.jun.row = { cls: 'watch', text: 'watching for his "Yaaaaaaargh!!" again (clicked: his reads cleared)' };
    EC.kol = kolNew(); EC.step = 1; ecReset('jungle', true); EC.rows[0] = { cls: 'watch', text: EC_KOL_WATCH }; EC.rows[1] = { cls: 'watch', text: 'watching for the banner…' }; EC._shown = false; ecShow(); return; }
  i = +i; ecLog('ecRoute', { row: i });
  /* v321 (the runner: "it doesn't seem like I can click on 1. Kolorado"): the click was taken (08:39 logs ecRoute row 0) but changed nothing you
   * could see while his row already watched, and with the route on fight 2 his line was never looked at. Now it starts the attempt over at
   * row 1: his read and carry cleared, the route back on fight 1 (its banner watched), the row says so and its head lights up. */
  if (i === 0) { if (EC.kol && EC.kol.job) { try { EC.kol.job.stop(); } catch (e) {} } EC.kol = kolNew(); EC.step = 1; ecReset('kolorado', true);
    EC.rows[0] = { cls: 'watch', text: 'watching for his "Yaaaah!!!" again (clicked: his read and carry cleared)' }; EC.rows[1] = { cls: 'watch', text: 'watching for the banner…' }; EC._shown = false; }
  if (i === 1 || i === 2) { EC.step = i; ecReset('clicked', true); }
  ecShow();
}
/* ---------- v334 (console 12-20 09:18, the runner: "it comes a bit too slow. this run is very short and needs this nearly instantly"):
 * Kolorado's search took 5146 ms, fight 1's 5530 ms (with his seed 600 draws before the banner), fight 2's 5205 ms: every read swept all 2^32
 * seeds in the workers (shared/shake_search.js, about 6 s of kernel on the runner's machine) after the frames were in. Now:
 *  1. the narrow windows first, on the page's thread (ECM.scanWin, the kernel's own bit): fight 1's anchor within Kolorado's KOL.WIN draws
 *     (+ PER a chain frame), fight 2's within CARRY_WIN of fight 1's seed after its banner (09:18: 1560 draws to its first frame read; 08:39 / 18:29: 3191 / 3121 frame 38 to frame 38);
 *     the window's hits go through ecSolve as the sweep's would (the same seeds, states and plans), the plan in the next task. window.__ecFast
 *     = false: off.
 *  2. no window (no Kolorado, fight 1 not read): the sweep starts on the banner's EARLY_PICS-th picture (the chain so far without its last
 *     frame, EARLY_BITS sure bits), 1.2 s before the banner is gone; its hits (the seed at that frame) are carried to the final anchor by a
 *     window of +-EARLY_BACK draws; nothing there: the full sweep as before. window.__ecEarly = false: off.
 *  3. Kolorado's sweep starts on his 4th frame (36 bits; ecKolEarlyTake: used when the final frames begin with the same 4), checked
 *     against all 5 as before. window.__ecKolEarly = false: off.
 *  4. ECM.table without the pairs (ECM tableFast, the same tables): 57 ms -> ~15 ms for 528 states; after a window the tables are made in
 *     slices of TAB_SLICE states (ecTablesPre), so the seeds -> plan task is the plan alone. */
var EC_CARRY = null;     // the last banner's seeds after its last frame (fight 1 -> fight 2's window)
const EC_FAST = { PER: 80, CARRY_WIN: 40000, EARLY_PICS: 6, EARLY_BITS: 40, EARLY_BACK: 2700, EARLY_SPAN: 5400, KOL_EARLY_F: 4, KOL_EARLY_BITS: 36, TAB_SLICE: 120 };
function ecCarrySet(seeds) { EC_CARRY = { fight: ecFight(), seeds: seeds.map(x => x.s >>> 0) }; }
function ecPriors(A) {
  const out = [], K = EC.kol, n = (A || 0) + 1;
  if ((EC.step || 1) === 1 && K && K.st === 'read' && K.seed != null) out.push({ via: 'kolorado', s: K.seed >>> 0, n: ECM.KOL.WIN + EC_FAST.PER * n });
  if (EC.step === 2 && EC_CARRY && EC_CARRY.fight === 'f1') for (const s of EC_CARRY.seeds) out.push({ via: 'carry', s, n: EC_FAST.CARRY_WIN + EC_FAST.PER * n });
  return out;
}
// the windows' kernel hits -> verified now; the seeds, states and plan in the next task (true), or nothing there (false)
function ecFastSolve(C, cons, t1, wins, via) {
  const t2 = performance.now(), seen = new Set(), hits = [];
  for (const w of wins) for (const h of ECM.scanWin(cons, w.s, w.n, 64)) if (!seen.has(h)) { seen.add(h); hits.push(h); }
  const sols = hits.length ? ecSolve(hits, C, cons) : [];
  ecLog('ecFast', { fight: ecFight(), via, windows: wins.length, seeds: wins.reduce((a, w) => a + w.n + 1, 0), hits: hits.length, sols: sols.length, ms: Math.round(performance.now() - t2) });
  if (!sols.length) return false;
  EC.msg = 'seed found (' + via + '), planning…'; ecShow(true);
  // the states' tables in slices of TAB_SLICE (the read stays 'search': no picture plans meanwhile), then the seeds, states and plan
  const seeds = []; for (const sol of sols) seeds.push(...ECM.seedsOf([sol], ECM.fixFrames(C, sol)));
  const S = sols.length <= 16 ? ECM.statesOf(seeds) : [], fid = ecFight(), from = ecFrom(), T = [], pre = EC.pre = { fight: fid, from, keys: S.map(x => x.key).join(), T: null };
  const slice = () => { if (EC.st !== 'search' || EC.chain !== C || EC.pre !== pre) return;
    for (let k = 0; k < EC_FAST.TAB_SLICE && T.length < S.length; k++) T.push(ECM.table(S[T.length], fid, from, EC_FR.HORIZON));
    if (T.length < S.length) return setTimeout(slice, 0);
    pre.T = T; setTimeout(() => { if (EC.st === 'search' && EC.chain === C) ecSolved(hits, C, cons, t1, via, sols); }, 0); };
  setTimeout(slice, 0);
  return true;
}
// the tables made in slices for these states (ecFastSolve), once
function ecTablesPre(from) { const P = EC.pre; EC.pre = null; return P && P.T && P.fight === ecFight() && P.from === from && P.keys === EC.states.map(x => x.key).join() ? P.T : null; }
function ecEarlyStop() { const E = EC.early; if (!E) return; EC.early = null; try { E.J.stop(); } catch (e) {} if (EC.job === E.J) EC.job = null; }
function ecFastRead(C, cons, t1) {
  if (typeof window !== 'undefined' && window.__ecFast === false) return false;
  const pri = ecPriors(cons.A);
  if (pri.length && ecFastSolve(C, cons, t1, pri, pri[0].via)) { ecEarlyStop(); return true; }
  const K = EC.kol;
  if (!pri.length && (EC.step || 1) === 1 && K && K.st === 'search' && K.job) {     // his sweep still under way: his seed first
    ecLog('ecFastWait', { fight: ecFight(), on: 'kolorado' });
    K.job.done.then(() => { if (EC.st !== 'search' || EC.chain !== C) return; const p2 = ecPriors(cons.A); if (p2.length && ecFastSolve(C, cons, t1, p2, 'kolorado')) { ecEarlyStop(); return; } ecEarlyOrFull(C, cons, t1); });
    return true;
  }
  if (!EC.early) return false;
  ecEarlyOrFull(C, cons, t1); return true;
}
function ecEarlyOrFull(C, cons, t1) {
  const E = EC.early; if (!E) return ecFull(C, cons, t1);
  const go = eh => { if (EC.st !== 'search' || EC.chain !== C || EC.early !== E) return; EC.early = null; if (EC.job === E.J) EC.job = null;
    if (eh && eh.length && eh.length <= 64 && ecFastSolve(C, cons, t1, eh.map(h => ({ s: SHK.backN(h, EC_FAST.EARLY_BACK), n: EC_FAST.EARLY_SPAN })), 'early')) return;
    ecFull(C, cons, t1); };
  if (E.hits) go(E.hits); else E.J.done.then(go);
}
// the sweep on the banner's first frames (no window for this banner): the chain so far without its last frame (a later picture may replace it)
function ecEarlyMaybe() {
  if ((typeof window !== 'undefined' && (window.__ecEarly === false || window.__ecFast === false)) || EC.st !== 'reading' || EC.early || EC.fr.length < EC_FAST.EARLY_PICS || EC.earlyAt === EC.fr.length) return;
  EC.earlyAt = EC.fr.length;
  if (ecPriors(0).length || ((EC.step || 1) === 1 && EC.kol && EC.kol.st === 'search')) return;     // a window will do (or his seed is on its way)
  if (typeof SHKSEARCH === 'undefined') return;
  const C = ECM.chainOf(EC.fr, ECD.ban.tb); if (C.length < 3) return;
  const Cp = C.slice(0, -1), cons = ECM.anchorCons(Cp, ecAC); if (cons.nAbs < EC_FAST.EARLY_BITS) return;
  const J = SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 200000 }); if (!J) return;
  const E = EC.early = { J, A: cons.A, hits: null }; EC.job = J;
  J.done.then(h => { if (EC.early === E) E.hits = h; });
  ecLog('ecEarly', { fight: ecFight(), pictures: EC.fr.length, frames: C.length, anchor: cons.A, nAbs: cons.nAbs });
}
const ecKolSig = F => F.map(f => f.r.bots.join(',')).join('|');
function ecKolEarly() {
  const K = EC.kol; if ((typeof window !== 'undefined' && window.__ecKolEarly === false) || !K || K.st !== 'reading' || K.early || typeof SHKSEARCH === 'undefined') return;
  const F = ECM.kolFrames(K.P); if (F.length < EC_FAST.KOL_EARLY_F) return;
  const cons = ECM.kolCons(F, ecAC); if (cons.nAbs < EC_FAST.KOL_EARLY_BITS) return;
  const Jn = EC.jun; if (junOn() && Jn && Jn.seed != null) { let n = 0; for (const b of ECM.scanWin(cons, Jn.seed, ECM.JUN.WIN, 4)) if (ECM.kolCheck(b, F) != null) n++; if (n === 1) { K.early = { win: true }; return; } }     // v337: his jungle seed finds him (the window again on all his frames)
  const J = SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 64 }); if (!J) return;
  K.early = { J, n: F.length, nAbs: cons.nAbs, sig: ecKolSig(F) }; K.job = J; ecLog('ecKolEarly', { frames: F.length, bits: cons.nAbs });
}
function ecKolEarlyTake(F, cons) {
  const K = EC.kol, E = K && K.early; if (!E) return null; K.early = null;
  if (F.length >= E.n && ecKolSig(F.slice(0, E.n)) === E.sig && cons.nAbs >= E.nAbs) return E.J;
  try { E.J.stop(); } catch (e) {} if (K.job === E.J) K.job = null; return null;
}
/* ---------- v334 (the runner: "the layout is weird compared to no ace. do a guitar hero style time box instead"): #ec-strip as the No ACE
 * Hit Line: the frames scroll right to left past the fixed now-line (NOW_AT, the Zoom's span), each final-A tick coloured as there (green by
 * how many in a row reach the Aim, the run's length on it; amber half the Aim, red under), the window's gold bars, the gold aim marker in the
 * middle of the beeped tick (press when it reaches the now-line, on the last beep), "window in N s ▶" while it is past the right edge, the
 * time ticks from the press, and the beeps as dots on the time row (the last, bigger one is the press). A new D / retime is eased in (6
 * ticks a second); a moved plan's marker slides over 250 ms. Drawn every animation frame while a plan is up. Fixed 132 px (nothing
 * moves the page). window.__ecGH = false: v321's strip. */
const EC_GH = { H: 132, Y0: 26, CH: 56, EASE: 6, SLIDE_MS: 250, raf: 0, corr: 0, key: null, prev: null, pn: 0, mark: null, runsOf: null, runs: null };
// now in ticks, as No ACE's (frame + 1 - offset): at the press (pressTime) it is the beeped tick's middle, where the marker is
const ecGHTick = (P, t, k) => (t - (k ? k.t0 : P.t0)) / (k ? k.rate : P.rate) + 1 - (typeof num === 'function' ? num('off') : 0) - ((k ? k.D : P.D) || 0);
function ecGHKick() { if (!EC_GH.raf && typeof requestAnimationFrame === 'function') EC_GH.raf = requestAnimationFrame(() => { EC_GH.raf = 0; ecStrip(); }); }
function ecStripGH() {
  const cv = document.getElementById('ec-strip'); if (!cv || !cv.getContext) return true;
  if (typeof window !== 'undefined' && window.__ecGH === false) { if (cv.style.height !== '56px') cv.style.height = '56px'; return false; }
  if (cv.style.height !== EC_GH.H + 'px') cv.style.height = EC_GH.H + 'px';
  const W = cv.clientWidth; if (!W) { EC.stripDraw = null; return true; }     // another category: hidden, no loop
  const dpr = window.devicePixelRatio || 1, H = EC_GH.H, Y0 = EC_GH.Y0, CH = EC_GH.CH;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const cs = getComputedStyle(document.documentElement), css = k => cs.getPropertyValue(k).trim() || null, mono = css('--mono') || 'monospace';
  const muted = css('--muted') || '#888', bg = css('--panel') || '#111', gold = css('--gold') || '#f2b600', ink = css('--cursor') || '#fff';
  const P = EC.plan, pn = performance.now();
  if (!P || !P.s || !['planned', 'pressed'].includes(EC.st)) {
    x.font = '700 14px ' + mono; x.textAlign = 'center'; x.fillStyle = muted;
    x.fillText(EC.st === 'reading' ? 'reading the banner…' : EC.st === 'search' || EC.st === 'carried' ? 'finding the seed…' : 'the frames scroll here once a fight is planned', W / 2, Y0 + CH / 2 + 5); x.textAlign = 'left';
    EC.stripDraw = null; EC_GH.key = null; EC_GH.prev = null; EC_GH.mark = null; return true;
  }
  // now, on the beep's clock (pressTime's), and the ease of a clock change
  const key = P.t0 + '|' + P.rate + '|' + P.D, raw = ecGHTick(P, pn);
  if (EC_GH.prev && EC_GH.key !== key) { const was = ecGHTick(P, pn, EC_GH.prev); EC_GH.corr += was - raw; if (Math.abs(EC_GH.corr) > 30) EC_GH.corr = 0; }
  else if (EC_GH.corr) { const k = EC_GH.EASE * Math.min(0.1, Math.max(0, (pn - EC_GH.pn) / 1000)); EC_GH.corr = Math.abs(EC_GH.corr) <= k ? 0 : EC_GH.corr - Math.sign(EC_GH.corr) * k; }
  EC_GH.key = key; EC_GH.prev = { t0: P.t0, rate: P.rate, D: P.D }; EC_GH.pn = pn;
  const nowD = raw + EC_GH.corr, zoom = typeof num === 'function' ? num('zoom') : 1.5, tps = 1000 / P.rate, span = Math.max(30, Math.round((zoom || 1.5) * tps));
  const NA = typeof NOW_AT !== 'undefined' ? NOW_AT : 0.25, cw = W / span, v0 = nowD - span * NA, X = a => (a - v0) * cw;
  // the marker: a moved plan slides from its old tick
  const M = EC_GH.mark; if (!M || M.P !== P) EC_GH.mark = { P, from: M && M.P && M.P.fight === P.fight && M.A !== P.A ? M.A : P.A, A: P.A, at: pn };
  const mk = EC_GH.mark, u = Math.min(1, (pn - mk.at) / EC_GH.SLIDE_MS), Ash = mk.from + (P.A - mk.from) * (u >= 1 ? 1 : 1 - Math.pow(1 - u, 3)); mk.A = P.A;
  const aim = ecAim(), RUN = [null, css('--run1'), css('--run2'), css('--run3'), css('--run4'), css('--run5')], bad = css('--bad') || '#c0392b', mid = css('--lock-doubt') || '#d9a400';
  if (EC_GH.runsOf !== P.s || EC_GH.runsAim !== aim) { const r = new Uint16Array(P.s.length); for (let i = 0; i < P.s.length;) { if (!(P.s[i] >= aim)) { i++; continue; } let k = i; while (k < P.s.length && P.s[k] >= aim) k++; for (let m = i; m < k; m++) r[m] = k - i; i = k; } EC_GH.runs = r; EC_GH.runsOf = P.s; EC_GH.runsAim = aim; }
  const runs = EC_GH.runs, gap = cw >= 5 ? Math.min(2, cw * 0.15) : 0.2, fa = Math.floor(v0);
  for (let a = fa; a <= fa + span + 1; a++) { const i = a - P.from, q = i >= 0 && i < P.s.length ? P.s[i] : 0;
    x.globalAlpha = i < 0 ? 0.25 : 1; x.fillStyle = q >= aim ? RUN[Math.min(5, runs[i] || 1)] || '#2e9b4f' : q >= 0.5 * aim ? mid : bad; x.fillRect(X(a) + gap / 2, Y0, Math.max(1, cw - gap), CH); }
  x.globalAlpha = 1; x.font = '600 12px ' + mono; x.textAlign = 'center';
  for (let a = fa - 8; a <= fa + span + 1; a++) { const i = a - P.from; if (i < 0 || i >= P.s.length || !(P.s[i] >= aim) || (i > 0 && P.s[i - 1] >= aim)) continue;
    const n = runs[i]; if (n * cw < 14) continue; x.fillStyle = n === 2 ? '#1a1a1a' : '#ffffff'; x.fillText(String(n), X(a + 0.5), Y0 + CH / 2 + 4); }
  x.textAlign = 'left';
  if (P.win) { const xw = X(P.win[0]) + gap / 2, ww = (P.win[1] - P.win[0] + 1) * cw - gap; x.fillStyle = gold; x.fillRect(xw, Y0 - 8, ww, 5); x.fillRect(xw, Y0 + CH + 3, ww, 5); }
  // the aim marker (press when it reaches the now-line); past the right edge: pointed at, with the time to it
  const xm = X(Ash + 0.5); let ahead = null;
  if (xm >= -4 && xm <= W - 4) { x.fillStyle = bg; x.fillRect(xm - 3, Y0 - 2, 6, CH + 4); x.fillStyle = gold; x.fillRect(xm - 1.5, Y0 - 12, 3, CH + 24);
    x.beginPath(); x.moveTo(xm - 7, Y0 - 20); x.lineTo(xm + 7, Y0 - 20); x.lineTo(xm, Y0 - 11); x.closePath(); x.fill(); }
  else if (xm > W - 4) { const sec = Math.max(0, (P.tPress - pn) / 1000); ahead = 'window in ' + (sec >= 10 ? Math.round(sec) : sec.toFixed(1)) + ' s \u25B6';
    x.fillStyle = gold; x.beginPath(); x.moveTo(W - 2, Y0 + CH / 2); x.lineTo(W - 14, Y0 + CH / 2 - 10); x.lineTo(W - 14, Y0 + CH / 2 + 10); x.closePath(); x.fill();
    x.font = '700 12px ' + mono; x.textAlign = 'right'; x.fillText(ahead, W - 4, Y0 - 4); x.textAlign = 'left'; }
  // time ticks from the press
  x.fillStyle = muted; x.font = '11px ' + mono; const ref = P.A + 0.5, step = [0.25, 0.5, 1, 2, 4].find(k => k * tps * cw >= 64) || 4; let lastX = -1e9;
  for (let s = Math.ceil((v0 - ref) / tps / step) * step; ref + s * tps - v0 < span; s += step) { const xs = (ref + s * tps - v0) * cw; if (xs < 0) continue;
    const lab = Math.abs(s) < 1e-9 ? 'press' : (s > 0 ? '+' : '') + (Math.round(s * 100) / 100) + ' s', tw = x.measureText(lab).width, lx = Math.max(0, Math.min(xs + 3, W - tw - 1));
    x.fillRect(Math.min(xs, W - 1), Y0 + CH + 12, 1, 5); if (lx > lastX + 6) { x.fillText(lab, lx, Y0 + CH + 28); lastX = lx + tw; } }
  // the beeps: the series this plan scheduled (the page's beep times), else where they would be
  const nB = typeof nBeeps === 'function' ? nBeeps() : 3, gms = typeof num === 'function' ? num('gapms') : 500;
  let bt = typeof beepT !== 'undefined' && Array.isArray(beepT) ? beepT.filter(t => t >= P.tPress - (nB - 1) * gms - 40 && t <= P.tPress + 40) : [];
  if (!bt.length && P.beeped) bt = Array.from({ length: nB }, (_, k) => P.tPress - (nB - 1 - k) * gms);
  const bx = bt.map(t => (ecGHTick(P, t) - raw + nowD - v0) * cw);
  bt.forEach((t, k) => { const xb = bx[k], last = k === bt.length - 1; if (xb < -8 || xb > W + 8) return; x.globalAlpha = t < pn ? 0.35 : 1;
    x.beginPath(); x.arc(xb, Y0 + CH + 15, last ? 6 : 4, 0, 2 * Math.PI); x.fillStyle = last ? gold : ink; x.fill(); x.strokeStyle = gold; x.lineWidth = 1.5; x.stroke(); });
  x.globalAlpha = 1;
  // now: the line, with a halo so it reads on every cell colour
  const xn = X(nowD); x.fillStyle = bg; x.fillRect(xn - 2.5, Y0 - 14, 5, CH + 28); x.fillStyle = ink; x.fillRect(xn - 1, Y0 - 14, 2, CH + 28);
  x.fillStyle = muted; x.font = '600 11px ' + mono; x.fillText(Math.round(100 * P.p) + '% at the gold frame', 4, H - 3); x.textAlign = 'right';
  const left = (P.tPress - pn) / 1000; x.fillText(left > 0 ? 'press in ' + left.toFixed(1) + ' s' : 'pressed?', W - 4, H - 3); x.textAlign = 'left';
  EC.stripDraw = { gh: true, a0: fa, n: span, A: P.A, Ashown: +Ash.toFixed(2), tick: +nowD.toFixed(3), raw: +raw.toFixed(3), corr: +EC_GH.corr.toFixed(3), v0: +v0.toFixed(3), cw, W, H, nowX: +xn.toFixed(1), xA: +xm.toFixed(1), ahead, beeps: bx.map(v => +v.toFixed(1)), at: pn };
  if (!(EC.st === 'pressed' && pn > P.tPress + 3000)) ecGHKick();
  return true;
}
if (typeof window !== 'undefined') {
  window.__ec = { jun: () => EC.jun, junWindow: (F, c) => ecJunWindow(F, c), strip: () => EC.stripDraw, kol: () => EC.kol, box: (x, y, w, h) => ecBox(x, y, w, h), kolWindow: (C, k) => ecKolWindow(C, k), E: () => EC, frame: (t, p) => ecFrame(t, p), reset: w => ecReset(w), click: i => ecClick(i), mark: r => ecMark(r), plan: w => ecPlan(w), weigh: () => ecCoinWeigh(), show: () => ecShow(), badge: () => ecBadge(), solve: (h, C, k) => ecSolve(h, C, k) };
  try {
    for (const R of [document.getElementById('ec-route'), document.getElementById('ec-pre')]) if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-ec]'); if (x) ecClick(x.dataset.ec); });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-ec]'); if (x) { e.preventDefault(); ecClick(x.dataset.ec); } }); }
    document.querySelectorAll('#ec-result [data-res]').forEach(b => b.addEventListener('click', () => ecMark(b.dataset.res)));
    const A = document.getElementById('ec-aim'); if (A) { try { const v = localStorage.getItem('tot-ec-aim'); if (v && [...A.options].some(o => o.value === v)) A.value = v; } catch (e) {}
      A.addEventListener('change', () => { try { localStorage.setItem('tot-ec-aim', A.value); } catch (e) {} ecLog('ecAim', { aim: +A.value }); if (EC.plan && !(typeof beepsInFlight === 'function' && beepsInFlight())) { EC.plan = null; ecPlan('aim'); } }); }
  } catch (e) {}
}
