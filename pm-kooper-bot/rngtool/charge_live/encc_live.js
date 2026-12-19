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
const EC_FR = { MINP: 12, DOWN: 3, MAXF: 48, DET: 0.3, HORIZON: 1800, LAT: 5.2, PLAN_LOCK_MS: 1500, GMAX: 16, KOL_GONE: 6, KOL_MINBITS: 27 };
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
  const kol = EC.kol || kolNew();
  EC = { st: 'watch', step, kol, why: why || null, rows, msg: 'watching for the First Strike banner (' + (step === 2 ? 'fight 2: hammer' : 'fight 1: jump') + ').', fr: [], last: null, lastSmall: null, down: 0,
    states: null, tables: null, plan: null, tL: null, cph: 0, result: null };
  EC.rows[step] = { cls: 'watch', text: 'watching for the banner…' };
  ecShow();
}
/* ---------- every picture (onFrame0, this category only) ---------- */
function ecFrame(t, present) {
  if (EC.st === 'off') { ecReset('on'); ecLog('ecOn', { fight: ecFight() }); }
  const L = ecLine(); if (!L) return;
  if (EC.st === 'watch' && (EC.step || 1) === 1) ecKolStep(t);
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
function ecAdd(t, r) { EC.fr.push({ t, pres: r.pres, det: r.det }); EC.down = 0; if (EC.fr.length >= EC_FR.MAXF) ecAnalyse('held'); }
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
  const t1 = performance.now(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 200000 }) : null;
  if (!J) return ecFail('no worker / kernel for the search');
  EC.job = J;
  J.done.then(hits => { if (EC.job === J) EC.job = null; if (hits == null || EC.st !== 'search') return; ecSolved(hits, C, cons, t1); });
}
function ecSolve(hits, C, cons) {
  const eq = Array.from({ length: ECM.BAN.NG }, () => [false, false]), sols = [];
  for (const h of hits) { for (const s of SHK.verify(h, C, cons.A, 0, eq, 1, EC_FR.GMAX, 4, ECM.BAN.NG + 1, true, 2)) sols.push(s); if (sols.length > 32) break; }
  return sols;
}
function ecSolved(hits, C, cons, t1) {
  let sols = ecSolve(hits, C, cons);
  ecLog('ecSearch', { fight: ecFight(), hits: hits.length, seeds: sols.length, first: sols.slice(0, 4).map(s => ecHex(s.s[0])), gaps: sols.slice(0, 2).map(s => s.gaps.join(',')), ms: Math.round(performance.now() - t1) });
  sols = ecKolCarry(sols, C, cons);
  if (!sols.length) return ecFail('no seed fits the frames read');
  if (sols.length > 16) return ecFail(sols.length + ' seeds fit');
  const seeds = []; for (const sol of sols) seeds.push(...ECM.seedsOf([sol], ECM.fixFrames(C, sol)));
  const S = ECM.statesOf(seeds), x = seeds[0], Cf = ECM.fixFrames(C, sols[0]);
  // the banner's last frame L: the last chain frame's picture + the frames left (pre), each a frame on the console's clock
  EC.tL = Cf[Cf.length - 1].t + x.pre * EC.rate; EC.states = S; EC.seeds = seeds;
  ecLog('ecCands', { fight: ecFight(), seeds: seeds.map(s => ecHex(s.s)), F: x.F, pre: x.pre, states: S.length, strong: x.ncs.filter(q => q.w >= 1).map(q => q.nc) });
  EC.st = 'carried'; EC.rows[EC.step] = { cls: 'ok', text: 'read ✓ (' + seeds.map(s => ecHex(s.s)).join(', ') + ') · working out the odds…' };
  EC.msg = 'banner read: ' + S.length + ' coin phases; planning the Fright Jar…'; ecShow();
  ecTable(); ecPlan('read');
}
function ecFail(why) { EC.st = 'failed'; ecLog('ecFallback', { fight: ecFight(), why }); EC.rows[EC.step] = { cls: 'bad', text: 'not read (' + why + '): press as usual' }; EC.msg = 'banner not used: ' + why + '. Click the fight row to watch again.'; ecShow(); }
/* the outcome table: every state, A ticks from the earliest the menus allow (the fight's menu + menuMin) for HORIZON ticks */
function ecFrom() { const F = ECM.FIGHTS[ecFight()]; return F.menu + F.menuMin; }
function ecTable() { const t1 = performance.now(), from = ecFrom(); EC.tables = EC.states.map(x => ECM.table(x, ecFight(), from, EC_FR.HORIZON));
  ecLog('ecTable', { fight: ecFight(), states: EC.states.length, from, ticks: EC_FR.HORIZON, ms: Math.round(performance.now() - t1) }); }
/* the battle coin's spin starts (CPH, from the banner's end on): each a picture from L (minus the read's latency) against each state's coin
 * ticks + D */
function ecCoinWeigh() {
  if (typeof CPH === 'undefined' || !EC.states || EC.tL == null) return 0;
  const E = CPH.ev.filter(e => e.t > EC.tL).map(e => ({ f: (e.t - EC.tL) / EC.rate - EC_FR.LAT, d: e.draw, c: e.c })).filter(e => e.d != null);
  if (E.length === EC.cph) return E.length; EC.cph = E.length; if (!E.length) return 0;
  ECM.weigh(EC.states, EC.tables, E, ecFight());
  return E.length;
}
function ecWeights() { const W = EC.states.reduce((a, x) => a + x.w, 0), ws = EC.states.map(x => x.w / W).sort((a, b) => b - a); let c = 0, k = 0; for (const w of ws) { c += w; k++; if (c >= 0.5) break; } return { top: ws[0] || 0, n50: k, n: ws.length }; }
function ecAim() { const el = typeof document !== 'undefined' && document.getElementById('ec-aim'); const v = el ? parseFloat(el.value) : 0.95; return v > 0 && v < 1 ? v : 0.95; }
/* the plan: the chances now (the coin's weights), the press spread (+-1 frame of doubt on the tick -> picture offset D) -> the A tick; beeps on
 * it (playBeeps: the page's beep path, the beep offset and the video lag as in Any%); a series under way is kept */
function ecPlan(why) {
  if (!EC.tables || !EC.states) return;
  const fid = ecFight(), D = ECM.envOf(fid).D, rate = EC.rate, t0 = EC.tL - (typeof num === 'function' ? num('vlag') : 0) - rate;     // t0: L's picture (a picture shows its frame a frame late), the video lag
  const p = ECM.chances(EC.states, EC.tables), PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], from = EC.tables[0].from;
  const now = performance.now(), eF = typeof earliestFrame === 'function' ? earliestFrame(t0, rate, now) - D : Math.ceil((now + 2000 - t0) / rate) - D, earliest = Math.max(from, eF);
  const P = ECM.plan(p, from, earliest, PD, { aim: ecAim() }); if (!P) return;
  const Wt = ecWeights(), plan = Object.assign(P, { why, fight: fid, states: EC.states.length, top: +Wt.top.toFixed(3), n50: Wt.n50, cph: EC.cph, tPress: typeof pressTime === 'function' ? pressTime(t0, rate, P.A + D) : t0 + (P.A + D - 0.5) * rate });
  const old = EC.plan, begun = typeof beepsInFlight === 'function' && beepsInFlight(now);
  if (old && old.A === plan.A) { EC.plan = Object.assign(old, { p: plan.p, raw: plan.raw, top: plan.top, n50: plan.n50, cph: plan.cph, win: plan.win }); EC.rows[EC.step] = { cls: EC.rows[EC.step].cls, text: ecPlanText(EC.plan) }; ecShow(); return; }
  if (old && (begun || old.tPress - now < EC_FR.PLAN_LOCK_MS)) return;
  EC.plan = plan; EC.st = 'planned'; EC.rows[EC.step] = { cls: plan.aimed ? 'ok' : 'read', text: ecPlanText(plan) };
  const top = EC.states.slice().sort((a, b) => b.w - a.w)[0], r = top ? ECM.rollsAt(top, fid, plan.A) : null;
  ecLog('ecPlan', { fight: fid, A: plan.A, p: +plan.p.toFixed(3), raw: +plan.raw.toFixed(3), win: plan.win, aimed: plan.aimed, later: !!plan.later, wait: plan.wait, states: plan.states, top: plan.top, n50: plan.n50, cph: plan.cph, why, tPress: Math.round(plan.tPress), earliest, topRolls: r });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'any-en-cc replan' });
  const ok = typeof playBeeps === 'function' ? playBeeps(plan.tPress) : false; plan.beeped = !!ok;
  ecLog('ecBeep', { fight: fid, A: plan.A, ok: !!ok, inMs: Math.round(plan.tPress - now) });
  ecShow();
}
function ecPlanText(P) {
  if (!P) return ''; const s = (Math.max(0, P.tPress - (EC.tL || 0)) / 1000).toFixed(1), w = P.win ? P.win[1] - P.win[0] + 1 : 1;
  return 'A at +' + s + ' s after the banner: all flee ~' + Math.round(100 * P.p) + '% (' + w + '-frame window)' + (P.aimed ? '' : ' (no frame reaches the aim in 60 s: the best)');
}
function ecBattleStep(t) {
  const n = ecCoinWeigh();
  if (n && n !== EC.planCph) { EC.planCph = n; const W = ecWeights(); ecLog('ecCoin', { fight: ecFight(), starts: n, top: +W.top.toFixed(3), n50: W.n50 }); ecPlan('coin'); }
  if (EC.plan && performance.now() > EC.plan.tPress + 400) { EC.st = 'pressed'; ecLog('ecPressed', { fight: ecFight(), A: EC.plan.A, p: +EC.plan.p.toFixed(3) }); EC.rows[EC.step] = { cls: 'ok', text: ecPlanText(EC.plan) + ' · pressed?' }; EC.msg = 'Fright Jar done? Mark the result below (logged).'; ecShow(); }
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
    K.P.push({ t, r }); K.miss = 0; if (K.P.length >= 40) ecKolAnalyse(); return; }     // his line is 5 frames: a bubble that stays this long is read as it is
  if (K.st === 'reading' && ++K.miss >= EC_FR.KOL_GONE) ecKolAnalyse();
}
function kolFail(why, quiet) { const K = EC.kol; K.st = quiet ? 'watch' : 'failed'; K.P = []; ecLog('ecKolFallback', { why, watchAgain: !!quiet });
  if (quiet) kolRow('watch', EC_KOL_WATCH); else kolRow('watch', 'not read (' + why + '): optional, the banners read without it. Click to watch again'); }
function ecKolAnalyse() {
  const K = EC.kol, F = ECM.kolFrames(K.P), cons = ECM.kolCons(F, ecAC);
  ecLog('ecKolFrames', { frames: F.length, bits: cons.nAbs, bots: F.map(f => f.r.bots), levels: F.filter(f => !f.r.bits).length });
  if (F.length < 3) return kolFail('a false start (' + F.length + ' frames)', true);
  if (cons.nAbs < EC_FR.KOL_MINBITS) return kolFail('too few bits (' + cons.nAbs + ')');
  const J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), cons, { cap: 64 }) : null;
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
    el.innerHTML = EC_HEADS.map((h, i) => '<li class="echead' + ((EC.step || 1) === i ? ' on' : '') + '" data-ec="' + i + '" role="button" tabindex="0" title="' + h + '"><b>' + (i + 1) + '. ' + h + '</b>' + (i === 0 ? ' <i class="note">optional pre-lock</i>' : '') + '</li>' + ecRowHtml(i)).join(''); EC._shown = true; }
  const B = ecBadge(), bb = document.getElementById('ec-badge'); if (bb) { bb.className = 'lockb ' + B.state; bb.dataset.state = B.state; const a = bb.querySelector('b'), s = bb.querySelector('small'); if (a.textContent !== B.text) a.textContent = B.text; if (s.textContent !== B.why) s.textContent = B.why; }
  const st = document.getElementById('ec-status'); if (st) { const txt = 'Fight ' + (EC.step || 1) + ': ' + EC.rows[EC.step || 1].text + (EC.msg ? '\n' + EC.msg : ''); if (st.textContent !== txt) st.textContent = txt; }
  const pl = document.getElementById('ec-plan'); if (pl) { const P = EC.plan; let txt = P ? ecPlanText(P) : '–';
    if (P) { const left = (P.tPress - performance.now()) / 1000; txt += left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : ''; if (!P.beeped) txt += ' · no beeps (too soon)'; }
    if (pl.textContent !== txt) pl.textContent = txt; }
  const rb = document.getElementById('ec-result'); if (rb) rb.hidden = !(EC.plan && ['pressed', 'planned'].includes(EC.st));
}
function ecClick(i) {
  i = +i; ecLog('ecRoute', { row: i });
  if (i === 0) { if (EC.kol && EC.kol.job) { try { EC.kol.job.stop(); } catch (e) {} } EC.kol = kolNew(); if (EC.rows) EC.rows[0] = { cls: 'watch', text: EC_KOL_WATCH }; }
  if (i === 1 || i === 2) { EC.step = i; ecReset('clicked', true); }
  ecShow();
}
if (typeof window !== 'undefined') {
  window.__ec = { kol: () => EC.kol, box: (x, y, w, h) => ecBox(x, y, w, h), kolWindow: (C, k) => ecKolWindow(C, k), E: () => EC, frame: (t, p) => ecFrame(t, p), reset: w => ecReset(w), click: i => ecClick(i), mark: r => ecMark(r), plan: w => ecPlan(w), weigh: () => ecCoinWeigh(), show: () => ecShow(), badge: () => ecBadge(), solve: (h, C, k) => ecSolve(h, C, k) };
  try {
    const R = document.getElementById('ec-route');
    if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-ec]'); if (x) ecClick(x.dataset.ec); });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-ec]'); if (x) { e.preventDefault(); ecClick(x.dataset.ec); } }); }
    document.querySelectorAll('#ec-result [data-res]').forEach(b => b.addEventListener('click', () => ecMark(b.dataset.res)));
    const A = document.getElementById('ec-aim'); if (A) { try { const v = localStorage.getItem('tot-ec-aim'); if (v && [...A.options].some(o => o.value === v)) A.value = v; } catch (e) {}
      A.addEventListener('change', () => { try { localStorage.setItem('tot-ec-aim', A.value); } catch (e) {} ecLog('ecAim', { aim: +A.value }); if (EC.plan && !(typeof beepsInFlight === 'function' && beepsInFlight())) { EC.plan = null; ecPlan('aim'); } }); }
  } catch (e) {}
}
