/* v258 (README v258): Ultra Boots Final Bowser T6 / T7 after the 12-07 17:09 console fight with the fp seed watch on screen.
 * 1. The fb2 clock on Ultra Boots: a live trigger (with its bar hide) takes FB2_UB_D0 = 1 frame (window.__fb2UbD0 = 0: the v257 clock);
 *    NBG keeps the bar-hide anchor; replays without a bar hide stay on the trigger.
 * 2. The T7 strip ("the timeline did not show anything on T7"): replaying the fight's T6 capture with the page clock held at the T7 plan's
 *    time, the plan's frames start before now (fromD), so the strip draws cells across its whole span from now on, not only past the beeps'
 *    lead; a window past the strip's right edge is pointed at with the time to it (V.stripAhead).
 * usage: node test_v258_ub.js [PAGE=...] [LOGS=uploads dir] */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOGS = process.env.LOGS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  const LOG = fs.existsSync(LOGS) ? fs.readdirSync(LOGS).filter(f => /pm-rng-log-2026-12-07_17-11-52\.json$/.test(f)).map(f => path.join(LOGS, f))[0] : null;
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, { prof: 'endgame', off: '-4.5', vlag: '50', zwedge: '0.4', zwwin: '1', fb2t5: 'any', lead: '1.5', zoom: '1.5' });
  await p.goto('file://' + PAGE);
  // ---- 1. the Ultra Boots clock offset
  const r1 = await p.evaluate(() => { const ev = window.__tot.v111.ev;
    ev("CHG.trig = { t: 100000, hideT: 100000 - 14 * fb2Rate() }"); const a = ev('fb2D0()');
    window.__fb2UbD0 = 0; const b0 = ev('fb2D0()'); window.__fb2UbD0 = null;
    ev("CHG.trig = { t: 100000, hideT: null }"); const c = ev('fb2D0()');
    return { a, b0, c, ub: ev('FB2_UB_D0') }; });
  ok(r1.a === 1 && r1.b0 === 0 && r1.c === 0 && r1.ub === 1, '1. Ultra Boots live trigger: fb2D0 ' + r1.a + ' (FB2_UB_D0), __fb2UbD0 = 0 -> ' + r1.b0 + ', no bar hide (replay) -> ' + r1.c);
  // ---- 2. the T7 strip
  if (!LOG) { console.log('(2 skipped: no 12-07 17:11 log in ' + LOGS + ')'); }
  else {
    const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = Lg.chargeCaptures.filter(c => c.prof === 'fb2').pop();
    const r2 = await p.evaluate(async (a) => {
      const { cap } = a, T = window.__tot, X = window.__fb2, FB2 = X.FB2, ev = T.v111.ev, real = performance.now.bind(performance);
      let FAKE = real(); performance.now = () => FAKE;     // the page clock held (the T7 rows are made in one pass; no budget runs out)
      T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_pb')"));
      const TRIG = FAKE - 1000; await ev('chgReplay')(cap, { t0: TRIG, fb2: true });
      if (!FB2.on) return { on: false };
      FB2.pObs = 209.93; X.setP(209.93); X.v108.outcome('dodge', { test: true });
      const T0 = ev('CHG.trig.t'); FB2.t7.outT = T0 + (236117 - 224959);
      FAKE = T0 + (241729 - 224959) - 466.9 + 500;     // the last plan of the fight (16.8 s after the trigger; trig.t is the trigger picture)
      const res = { cNow: +X.pic(FAKE).toFixed(1) };
      ev('st.plan = null; st.pressShow = null'); for (let i = 0; i < 5 && !ev('st.plan'); i++) ev('fb2PlanT7()');
      const P = ev('st.plan'); res.plan = P ? { first: P.first, from: P.from, target: P.target, w: P.w, len: P.tab.length } : null; res.msg = ev('st.msg');
      ev('drawStrip()'); const G = ev('V.stripGeom'), d = ev('stripData()');
      let drawn = 0; for (let f = Math.floor(G.v0); f <= Math.floor(G.v0) + G.span; f++) { const i = f - d.first; if (i >= 0 && i < d.tab.length) drawn++; }
      res.geom = { v0: +G.v0.toFixed(1), nowD: G.nowD != null ? +G.nowD.toFixed(1) : null, span: G.span }; res.drawn = drawn; res.ahead = ev('V.stripAhead');
      performance.now = real; return res; }, { cap });
    if (r2.on === false) ok(false, '2. the T6 capture did not lock in replay');
    else {
      ok(r2.plan && r2.plan.first <= Math.floor(r2.cNow), '2a. the T7 plan\'s frames start before now (first ' + (r2.plan && r2.plan.first) + ', now ' + r2.cNow + ', beeps from ' + (r2.plan && r2.plan.from) + ', aim ' + (r2.plan && r2.plan.target) + ')' + (r2.plan ? '' : ' msg: ' + r2.msg));
      ok(r2.drawn >= 0.8 * (r2.geom.span + 1), '2b. the strip draws ' + r2.drawn + ' of ' + (r2.geom.span + 1) + ' frames of its span (v0 ' + r2.geom.v0 + ', now ' + r2.geom.nowD + ')');
      ok(!r2.plan || r2.plan.target - r2.geom.v0 < r2.geom.span ? true : !!(r2.ahead && r2.ahead.sec > 0), '2c. an aim past the strip\'s edge is pointed at: ' + JSON.stringify(r2.ahead));
    }
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok');
})();
