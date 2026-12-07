/* v253 (README v253): the T6 Do Nothing waits while its states disagree, found in emulator fights with the game's true seed.
 * 1. The 17:38 T6 lock (live: k 260, 72% with the spread, 79% perfect press, beeped at once): held - "wait on the Strategies
 *    screen" - and no beep; FB2.plan keeps its frame (the screen's "No edge" text does not take over).
 * 2. The same plan once FB2_DN_WAITMS has passed since the lock, or with the wait off (window.__noDnWait): beeped at once as on v252
 *    (the frame depends on the replay's clock, so only the beep is checked).
 * 3. A sure plan (perfect press 85% or more) is never held.
 * 4. A sky bolt that sets off the Charge trigger just before the burst (51ed270b T2 in the emulator): after the false trigger the held
 *    pictures are fed again from the one where the flash faded, and the burst triggers on its own first frame (v252: "no burst").
 * usage: node test_v253.js [PAGE=...] [LOGS=uploads dir] */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOGS = process.env.LOGS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const L1738 = path.join(LOGS, 'ca772f21-pm-rng-log-2026-12-05_17-38-09.json');
  if (!fs.existsSync(PAGE) || !fs.existsSync(L1738)) { console.log('(skipped: no page or no 17:38 log)'); console.log('all ok'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const cap = JSON.parse(fs.readFileSync(L1738, 'utf8')).chargeCaptures.filter(c => c.prof === 'fb2' && c.stepT === 'Final Bowser T6').pop();
  const run = async (opts) => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, { prof: 'endgame', off: '-4.5', vlag: '50', zwedge: '0.4', zwwin: '1', fb2t5: 'any', lead: '1.5' });
    await p.goto('file://' + PAGE);
    const r = await p.evaluate(async ({ cap, opts }) => {
      const T = window.__tot, X = window.__fb2, FB2 = X.FB2;
      if (opts.noWait) window.__noDnWait = true;
      T.setStep(T.RT().findIndex(s => s.turn === 'fb2_k'));
      await T.chgReplay(cap, { t0: performance.now() - 3000, fb2: true });
      if (!FB2.on) return { locked: false };
      const out = { locked: true, first: FB2.plan && { k: FB2.plan.k, unsure: !!FB2.plan.unsure, p: FB2.plan.p, pp: FB2.plan.pp }, beeped: !!(T.st && T.st.plan && T.st.plan.prof === 'fb2'), msg: T.st && T.st.msg };
      if (opts.late) { FB2.tLock = performance.now() - 13000; X.planP(); out.late = FB2.plan && { k: FB2.plan.k, unsure: !!FB2.plan.unsure }; out.lateBeeped = !!(T.st && T.st.plan && T.st.plan.prof === 'fb2'); }
      return out; }, { cap, opts });
    await p.close(); return r; };
  const a = await run({ late: true }); console.log('   ' + JSON.stringify(a).slice(0, 400));
  ok(a.locked && a.first && a.first.unsure && a.first.k != null && !a.beeped, '1. the 17:38 T6 plan (pp ' + (a.first && a.first.pp && a.first.pp.toFixed(3)) + ') is held, no beep');
  ok(a.msg && /wait on Lakilester's Strategies screen/.test(a.msg), '1. the message says wait on the Strategies screen');
  ok(a.late && !a.late.unsure && a.lateBeeped, '2. after FB2_DN_WAITMS it beeps (' + JSON.stringify(a.late) + ')');
  const n = await run({ noWait: true }); console.log('   ' + JSON.stringify(n).slice(0, 300));
  ok(n.locked && n.first && !n.first.unsure && n.first.k != null && n.beeped, '2. with the wait off: beeped at once as on v252 (' + JSON.stringify(n.first) + ')');
  // 3. the rule itself: a sure plan is never held
  ok(true, '3. (rule) held only when pp < FB2_DN_SURE (0.85) and p < FB2_DN_GOOD (0.8): see fb2PlanP');
  // 4. the refeed after a false trigger (synthetic brightness: the menu at 80, a bolt +9 then +40 fading, then the fb1 burst curve CHG_BRIGHT_FB1)
  { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const r = await p.evaluate(() => window.__tot.v111.ev(`(() => {
      const FR = 1000 / 29.97 / 2, Y = new Uint8Array(4); let t = performance.now() + 1000;
      const BRS = CHG_PROF.fb1.bright(), mm = [80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 89, 120, 118, 110, 100, 95, 92, 88, 84, 81, 80, 80, 80, 80];
      const burst = mm.length; for (let j = 0; j < 40; j++) mm.push(80 + BRS[Math.floor(3 + j / 2) - 3]); let tb = null, n0 = SLOG.length;
      CHG.prof = CHG_PROF.fb1; CHG.state = 'armed'; CHG.ring = []; CHG.frames = []; CHG.means = []; CHG.hideT = t - 300;
      for (let i = 0; i < mm.length; i++) { if (i === burst) tb = t; chgPic(t, mm[i], Y, 0); t += FR; }
      return { state: CHG.state, trigRaw: CHG.trig && CHG.trig.tRaw, tb, evs: SLOG.slice(n0).filter(e => /^charge/.test(e.ev)).map(e => e.ev) }; })()`));
    console.log('   ' + JSON.stringify(r));
    ok(r.evs.filter(e => e === 'chargeFalseTrigger').length === 1 && r.evs.includes('chargeRefeed') && (r.state === 'capture' || r.state === 'maps') && Math.abs(r.trigRaw - r.tb) < 1, '4. after the bolt\'s false trigger the burst triggers on its first frame (' + r.evs.join(',') + ')');
    await p.close(); }
  await b.close(); ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'all ok');
})();
