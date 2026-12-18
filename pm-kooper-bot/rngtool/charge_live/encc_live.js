//@ ChargeTime v307 (Any% English, Crooked Cartridge, US): the page glue for the two kzn_03 Spike Top fights. Included by page_template.html
//@ after gl_live.js; needs charge_live/encc_model.js (ECM), charge_live/encc_data.js (ECD: the banner's line), shared/shake_core.js (SHK),
//@ shared/shake_search.js (SHKSEARCH) and the page globals (shkGray / shkSmall / shkChanged / SHK_WASM from shake_live.js, CPH, consoleRate,
//@ psPD, playBeeps, cancelBeeps, beepsInFlight, pressTime, earliestFrame, num, slog).
/* The category "Any% (English, Crooked Cartridge)" (s-cat any-en-cc) runs only this, on the Glitchless capture path (GL_ON with EC_ON: onFrame0
 * hands every picture here right after the coin detector and returns; Any% and Glitchless never run it). The route column:
 *   1. "Kolorado: Yeowch (kzn_02)": the optional pre-lock. On US the line is "Yaaaah!!!" ([Shake][PrintRising], size 48, 9 glyphs) and with
 *      B held it rises into a box that clips it (2-4 glyphs whole on a picture): not read; the row only says so. Nothing depends on it.
 *   2. "Fight 1: top-left Spike Top: jump First Strike → T1 Fright Jar" and 3. "Fight 2: top-right Spike Top: hammer First Strike → T1
 *      Fright Jar": the First Strike banner "You made the First Strike!!" read off the capture (23 shaking glyphs, 36 frames at rest), the
 *      seed carried from the banner's last frame to the Fright Jar's rolls (ECM), the beep on the target screen's final A for "all flee"
 *      (fight 1: Spike Top < 60 and Lava Bubble < 50; fight 2: both Spike Tops < 60), the battle coin's spin phase (v284) weighing the coin's
 *      tick. README v307. */
var EC = { st: 'off', step: 1, rows: null, msg: '' };
const EC_FR = { MINP: 12, DOWN: 3, MAXF: 48, DET: 0.3, HORIZON: 1800, LAT: 5.2, PLAN_LOCK_MS: 1500 };
let EC_LINE = null;
function ecLine() { if (!EC_LINE && typeof SHK !== 'undefined' && typeof ECD !== 'undefined') EC_LINE = SHK.lineOf(ECD.ban); return EC_LINE; }
const ecRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const ecHex = s => (s >>> 0).toString(16).padStart(8, '0');
const ecFight = () => (EC.step === 2 ? 'f2' : 'f1');
function ecLog(ev, d) { if (typeof slog === 'function') slog(ev, Object.assign({ cat: 'any-en-cc' }, d || {})); }
const EC_ROWS0 = () => ({ 0: { cls: 'watch', text: 'optional pre-lock: not read on US (the banners read)' }, 1: { cls: 'watch', text: 'waiting for the First Strike banner' }, 2: { cls: 'watch', text: 'waiting for the First Strike banner' } });
function ecReset(why, keepRows) {
  if (EC.job) { try { EC.job.stop(); } catch (e) {} }
  const step = EC.step || 1, rows = keepRows && EC.rows ? EC.rows : EC_ROWS0();
  EC = { st: 'watch', step, why: why || null, rows, msg: 'watching for the First Strike banner (' + (step === 2 ? 'fight 2: hammer' : 'fight 1: jump') + ').', fr: [], last: null, lastSmall: null, down: 0,
    states: null, tables: null, plan: null, tL: null, cph: 0, result: null };
  EC.rows[step] = { cls: 'watch', text: 'watching for the banner…' };
  ecShow();
}
/* ---------- every picture (onFrame0, this category only) ---------- */
function ecFrame(t, present) {
  if (EC.st === 'off') { ecReset('on'); ecLog('ecOn', { fight: ecFight() }); }
  const L = ecLine(); if (!L) return;
  if (EC.st === 'watch' || EC.st === 'pressed' || EC.st === 'failed' || EC.st === 'done') return ecWatch(t, L);
  if (EC.st === 'reading') return ecReadStep(t, L);
  if (EC.st === 'planned' || EC.st === 'carried') return ecBattleStep(t);
}
function ecLook(L, start) {
  if (start) { const gs = shkSmall(L); if (!gs) return null; if (!shkChanged(gs, EC.lastSmall)) return { same: true }; EC.lastSmall = gs; if (SHK.detectSmall(L, gs) < EC_FR.DET) return null; }
  const g = shkGray(L); if (!g) return null;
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
  const g = shkGray(L); if (!g) return;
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
  for (const h of hits) { for (const s of SHK.verify(h, C, cons.A, 0, eq, 1, 3, 4, ECM.BAN.NG + 1, true, 2)) sols.push(s); if (sols.length > 32) break; }
  return sols;
}
function ecSolved(hits, C, cons, t1) {
  const sols = ecSolve(hits, C, cons);
  ecLog('ecSearch', { fight: ecFight(), hits: hits.length, seeds: sols.length, first: sols.slice(0, 4).map(s => ecHex(s.s[0])), gaps: sols.slice(0, 2).map(s => s.gaps.join('')), ms: Math.round(performance.now() - t1) });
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
  if (i === 1 || i === 2) { EC.step = i; ecReset('clicked', true); }
  ecShow();
}
if (typeof window !== 'undefined') {
  window.__ec = { E: () => EC, frame: (t, p) => ecFrame(t, p), reset: w => ecReset(w), click: i => ecClick(i), mark: r => ecMark(r), plan: w => ecPlan(w), weigh: () => ecCoinWeigh(), show: () => ecShow(), badge: () => ecBadge(), solve: (h, C, k) => ecSolve(h, C, k) };
  try {
    const R = document.getElementById('ec-route');
    if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-ec]'); if (x) ecClick(x.dataset.ec); });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-ec]'); if (x) { e.preventDefault(); ecClick(x.dataset.ec); } }); }
    document.querySelectorAll('#ec-result [data-res]').forEach(b => b.addEventListener('click', () => ecMark(b.dataset.res)));
    const A = document.getElementById('ec-aim'); if (A) { try { const v = localStorage.getItem('tot-ec-aim'); if (v && [...A.options].some(o => o.value === v)) A.value = v; } catch (e) {}
      A.addEventListener('change', () => { try { localStorage.setItem('tot-ec-aim', A.value); } catch (e) {} ecLog('ecAim', { aim: +A.value }); if (EC.plan && !(typeof beepsInFlight === 'function' && beepsInFlight())) { EC.plan = null; ecPlan('aim'); } }); }
  } catch (e) {}
}
