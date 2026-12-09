/* v260 (README v260): console 2026-12-09 14:45 (Ultra Boots, page v258) and 14:52 (Normal Boots Goombario) phase 2, checked against their videos.
 * The runner (14:45): "the timer didnt show for some of them, and it was certainly off on the post-input judge for some of them".
 * 1. The press judge, T2 (read -2.2; the video: the press on the planned frame): a long task inside the frame callback, between the picture's
 *    time and the target screen's sample, made the sample a later picture under the old time. The target box is now sampled before the
 *    readers' work: a picture that changes during that work (as the video moved on) no longer closes the screen early.
 * 2. The press judge, T1 (skip A read +7.23, so no check at all; the video: about +0.9): the box gone across a 213 ms gap between pictures
 *    is read at the gap's middle, marked uncertain (no learned bias), and carried on the gap's frames.
 * 3. The timer, T2 / T4: a bolt read dropped the plan while the new one waited on the share worker (0.9 / 2.2 s of no countdown, no strip):
 *    the plan whose beeps are still scheduled stays up (fbbReplan). The log's gaps are counted.
 * 4. The timer, T1-T4: the plan's frames start just before now (shown, never beeped), so the strip is not empty for the 2-6 s from the plan
 *    to its window (replays the log's T1 Charge, Cloud Nine on the beep).
 * 5. The timer, T6 (Ultra Boots; 14:52 Normal Boots T5 / T6 / T8 the same): the Do Nothing plan's frames start before now too, and a plan held
 *    back ("wait on the Strategies screen") is shown dimmed instead of the last turn's press (replays the T6 Charge of each log).
 * usage: node test_v260_ub.js [UB log] [NBG log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const UP = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const LOG = process.argv[2] || UP + 'c54f25d0-pm-rng-log-2026-12-09_14-47-57.json';
const LOG2 = process.argv[3] || UP + '263154fd-pm-rng-log-2026-12-09_14-57-09.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null, Lg2 = fs.existsSync(LOG2) ? JSON.parse(fs.readFileSync(LOG2, 'utf8')) : null;
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const newPage = async (s) => { const p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, s); await p.goto('file://' + PAGE); return p; };
  const S0 = Lg ? Lg.settings : { prof: 'endgame', boots: 'ultra' };
  const p = await newPage(Object.assign({}, S0, { fbc9: 'skip' }));
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') === 'v260', 'page v260');

  // ---- 1. the target screen's sample is the picture's own
  const r1 = JSON.parse(await ev(`(() => { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const c = cv.getContext('2d');
    const paint = on => { c.fillStyle = '#202030'; c.fillRect(0, 0, 1280, 720); if (on) { c.fillStyle = '#e8dcc0'; c.fillRect(380, 180, 345, 185); c.fillStyle = '#6a9a8a'; c.fillRect(420, 190, 260, 30); } };
    const run = late => { paint(true); V.src = cv; V.boxes.target = { x: 0.2946, y: 0.2584, w: 0.2741, h: 0.2474 }; const g = sample(V.boxes.target, 24, 16), ref = []; for (let i = 0; i < g.length; i += 4) ref.push((g[i] + g[i + 1] + g[i + 2]) / 3); V.ref = ref;
      window.__targetSampleLate = late || undefined; const t0 = performance.now(); V.wasOn = true; V.onFor = 5000; V.lastT = t0 - 17; V.closeCand = null;
      const ch = chgFrame; chgFrame = function () { paint(false); return ch.apply(this, arguments); };     // the video moves on during the callback's work (the bolt read's long task)
      try { onFrame(t0); } finally { chgFrame = ch; } const on = V.wasOn, cand = !!V.closeCand; V.src = null; V.ref = null; V.closeCand = null; V.wasOn = false; window.__targetSampleLate = undefined; return { on, cand }; };
    return JSON.stringify({ now: run(false), old: run(true) }); })()`));
  ok(r1.now.on && !r1.now.cand, '1. T2 press judge: a picture whose pixels change during the frame\'s work still reads the screen up at its own time (on ' + r1.now.on + ', close ' + r1.now.cand + ')');
  ok(!r1.old.on, '1. (the v259 order, sampled after the work: the screen read closed under the old time: on ' + r1.old.on + ')');
  if (Lg) { const E = Lg.events, c2 = E.find(e => e.ev === 'fb14Confirm' && e.turn === 2), sc = E.find(e => e.ev === 'screenClosed' && e.step === 17), lt = E.find(e => e.ev === 'longTask' && e.t > sc.at && e.t <= c2.t + 5);
    ok(c2 && Math.abs(c2.err + 2.2) < 0.01 && lt && lt.after === 'boltOnset', '1. the log: T2 read ' + c2.err + ', its close (' + sc.at + ') inside a ' + (lt && lt.ms) + ' ms long task after a bolt onset; the video\'s close is 71 ms (2.1 frames) later: about ' + (c2.err + 71 / 33.43).toFixed(2)); }

  // ---- 2. the T1 skip read across a gap
  const r2 = JSON.parse(await ev(`(() => { FB14.on = false; FB14.t0 = 0; FB14.rate = 33.43; FB14.P = { 1: 125 }; FB14.pT = { 1: 1 }; FB14.box = { P: 124, t: 1, c: 379.37 }; FB14.sk = null; FB14.plans = [];
    const r = fbRate(), tab = []; for (let F = 383; F <= 460; F++) tab.push(F === 417 || F === 418);
    const out = {}; for (const gap of [213, 17]) { FB14.sk = null; const P = { sk: true, fb14: 1, target: 418, first: 383, tab, chance: tab.map(x => (x ? 0.6 : 0.1)), w: { start: 417, end: 418, length: 2 }, tMade: 0, bias: 0, rate: r }; P.tPress = fbPressT(418, 'fb14sk'); st.plan = P; FB14.plans = [{ sk: true, target: 418, tMade: 0, tPress: P.tPress }];
      V.closeUnc = null; const n = SLOG.length; fb14SkipConfirm((425.23 + fb14Van('K')) * r, gap); const L = SLOG.slice(n); const cf = L.find(e => e.ev === 'fb14Confirm'), ps = L.find(e => e.ev === 'pressShow'), lp = L.find(e => e.ev === 'leverPressNote');
      out[gap] = { err: cf && cf.err, mid: cf && cf.errMid, gapLog: !!L.find(e => e.ev === 'fb14SkipGap'), shown: ps ? ps.c : null, skipped: !!L.find(e => e.ev === 'pressBiasSkipped'), label: lp ? lp.label : null }; }
    st.plan = null; V.closeUnc = null; return JSON.stringify(out); })()`));
  ok(r2[213].gapLog && Math.abs(r2[213].err - 7.23) < 0.01 && r2[213].mid != null && Math.abs(r2[213].mid - (7.23 - (213 / 33.43 - 1) / 2)) < 0.05, '2. T1 skip across a 213 ms gap: read +7.23 at its late end, judged at the gap\'s middle ' + r2[213].mid);
  ok(r2[213].shown != null && r2[213].skipped && /uncertain/.test(r2[213].label || ''), '2. ... shown (c ' + r2[213].shown + '), labelled uncertain, kept out of the learned bias: ' + (r2[213].label || '').slice(-70));
  ok(!r2[17].gapLog && r2[17].mid == null, '2. no gap (17 ms): read as before (err ' + r2[17].err + ', no press check beyond 5 frames)');

  // ---- 3. a bolt read's replan keeps the plan whose beeps are scheduled
  const r3 = JSON.parse(await ev(`(() => { const out = {}; for (const off of [false, true]) { window.__noBoltKeep = off || undefined; const P = { tPress: performance.now() + 5000, target: 999, tMade: performance.now(), w: { start: 999, end: 999, length: 1 } };
      cancelBeeps(); playBeeps(P.tPress); st.plan = P; const mk = makePlan; makePlan = function () {}; const n = SLOG.length; try { fbbReplan(); } finally { makePlan = mk; }
      out[off ? 'off' : 'on'] = { kept: st.plan === P, log: !!SLOG.slice(n).find(e => e.ev === 'planKeptBolt') }; cancelBeeps(); st.plan = null; }
    window.__noBoltKeep = undefined; return JSON.stringify(out); })()`));
  ok(r3.on.kept && r3.on.log && !r3.off.kept, '3. a bolt read whose new plan waits on the worker keeps the beeping plan up (' + JSON.stringify(r3) + ')');
  if (Lg) { const E = Lg.events, gaps = []; let plan = null;
    for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.ev === 'fb14Plan') plan = e; if (/^(fb14Confirm|step)$/.test(e.ev)) plan = null;
      if (e.ev === 'boltRead' && e.states && plan && plan.tPress - e.t > 1500) { const nx = E.slice(i + 1).find(x => x.ev === 'fb14Plan' || x.ev === 'fb14Confirm'); if (nx && nx.ev === 'fb14Plan' && nx.t - e.t > 500) gaps.push([plan.turn, Math.round(nx.t - e.t)]); } }
    ok(gaps.length >= 2 && gaps.some(g => g[0] === 4 && g[1] > 2000), '3. the log: bolt reads that left no plan up for more than 0.5 s (turn, ms): ' + JSON.stringify(gaps)); }

  // ---- 4. the fb14 plan's frames from just before now (the log's T1 Charge, Cloud Nine on the beep, the share worker off)
  if (!Lg) console.log('(4, 5 skipped: no 14:45 log at ' + LOG + ')');
  else {
    const p4 = await newPage(Object.assign({}, S0, { fbc9: 'bar' })), ev4 = s => p4.evaluate(x => window.__tot.v111.ev(x), s);
    const cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T1');
    const r4 = await p4.evaluate(async ({ cap }) => { const T = window.__tot, X = window.__fb14, ev = T.v111.ev; window.__fbsSync = true; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
      await T.chgReplay(cap, { fb14: true, t0: performance.now() - 3000 }); if (!ev('FB14.on')) return { on: false };
      T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'lever')); const out = {};
      for (const past of [false, true]) { window.__noStripPast = past || undefined; ev('cancelBeeps(); st.plan = null; st.pressShow = null; FB14.plan = null; FB14.anchor = {}; FB14.cu = null; fb14Advance(fb14Horizon(performance.now()))'); X.plan();
        for (let i = 0; i < 40 && !ev('st.plan') && !ev('FB14.plan && FB14.plan.none'); i++) { await new Promise(r => setTimeout(r, 250)); ev('fb14Advance(fb14Horizon(performance.now()))'); X.plan(); }
        const P = ev('st.plan'), nowF = ev('fbPic(performance.now())'); ev('drawStrip()'); const G = ev('V.stripGeom'), d = ev('stripData()');
        let drawn = 0; for (let f = Math.floor(G.v0); f <= Math.floor(G.v0) + G.span; f++) { const i = f - d.first; if (i >= 0 && i < d.tab.length) drawn++; }
        out[past ? 'v259' : 'v260'] = P ? { first: P.first, from: P.from, target: P.target, now: +nowF.toFixed(1), drawn, span: G.span + 1, msg: null } : { msg: ev('st.msg'), none: ev('FB14.plan && FB14.plan.none') }; }
      window.__noStripPast = undefined; ev('cancelBeeps()'); return out; }, { cap });
    if (r4.on === false) ok(false, '4. the T1 capture did not lock in replay');
    else {
      const a = r4.v260, o = r4.v259;
      ok(a && a.first != null && a.first <= Math.floor(a.now) && a.drawn >= 0.8 * a.span, '4. T1 plan (Cloud Nine on the beep): frames from ' + (a && a.first) + ' (now ' + (a && a.now) + ', beeps from ' + (a && a.from) + ', aim ' + (a && a.target) + '): the strip draws ' + (a && a.drawn) + ' of ' + (a && a.span) + (a && a.msg ? ' msg ' + a.msg : ''));
      ok(o && o.first != null && o.first > Math.floor(o.now), '4. (v259, window.__noStripPast: frames from ' + (o && o.first) + ', after now ' + (o && o.now) + ': the strip drew ' + (o && o.drawn) + ' of ' + (o && o.span) + ')');
      ok(a && a.target >= a.from && o && o.target >= o.from, '4. the aim is still a beepable frame (v260 ' + (a && a.target) + ' >= ' + (a && a.from) + '; v259 ' + (o && o.target) + ' >= ' + (o && o.from) + '; the two plans are made at different times)');
    }
    await p4.close();
  }

  // ---- 5. the fb2 Do Nothing plan (T6) from before now, and a held plan shown dimmed
  const t6 = async (L, sets, stepSrc, label) => {
    const p5 = await newPage(sets), cap = L.chargeCaptures.filter(c => c.prof === 'fb2' && /T6|T8/.test(c.stepT)).pop();
    if (!cap) { console.log('(' + label + ': no fb2 capture)'); await p5.close(); return; }
    const r = await p5.evaluate(async ({ cap, stepSrc }) => { const T = window.__tot, X = window.__fb2, ev = T.v111.ev;
      T.v106.setStep(ev(stepSrc)); await ev('chgReplay')(cap, { t0: performance.now() - 2500, fb2: true }); if (!X.FB2.on) return { on: false };
      const out = {};
      for (const past of [false, true]) { window.__noStripPast = past || undefined; ev('cancelBeeps(); st.plan = null; st.pressShow = { src: "press", tab: [true], first: 0, t: performance.now() - 30000, rate: 33.4, tLast: null }; st.planHold = null; FB2.plan = null; FB2.dnBest = null');
        ev('fb2PlanP()'); const P = ev('st.plan'), H = ev('st.planHold'), nowF = ev('fb2Pic(performance.now())'); ev('drawStrip()'); const G = ev('V.stripGeom'), d = ev('stripData()');
        let drawn = 0; for (let f = Math.floor(G.v0); f <= Math.floor(G.v0) + G.span; f++) { const i = f - d.first; if (i >= 0 && i < d.tab.length) drawn++; }
        out[past ? 'v259' : 'v260'] = { plan: !!P, hold: !!H, src: d.src, first: P ? P.first : H ? H.first : null, from: P ? P.from : null, target: P ? P.target : H ? H.target : null, now: +nowF.toFixed(1), drawn, span: G.span + 1, none: ev('FB2.plan && FB2.plan.none') }; }
      window.__noStripPast = undefined; ev('cancelBeeps()'); return out; }, { cap, stepSrc });
    if (r.on === false) { ok(false, '5. ' + label + ': the capture did not lock in replay'); await p5.close(); return; }
    const a = r.v260, o = r.v259;
    if (!a.plan && !a.hold) { ok(!!a.none, '5. ' + label + ': no plan in replay (' + a.none + ')'); await p5.close(); return; }
    ok(a.src !== 'press' && a.first != null && a.first <= Math.floor(a.now) + 1 && a.drawn >= 0.8 * a.span, '5. ' + label + ': ' + (a.plan ? 'plan' : 'held plan (' + a.none + '), shown dimmed') + ' with frames from ' + a.first + ' (now ' + a.now + ', aim ' + a.target + '), strip ' + a.src + ' ' + a.drawn + ' of ' + a.span);
    ok(o.src === 'press' || o.first > Math.floor(o.now) + 1 || o.drawn < a.drawn, '5. (v259: strip ' + o.src + ', frames from ' + o.first + ', ' + o.drawn + ' of ' + o.span + ')');
    await p5.close(); };
  if (Lg) await t6(Lg, Object.assign({}, S0), "RT().findIndex(s => s.turn === 'fb2_k')", '14:45 Ultra Boots T6 Do Nothing');
  if (!Lg2) console.log('(5 NBG skipped: no 14:52 log at ' + LOG2 + ')');
  else {
    // the Normal Boots Goombario judges: T4 / T7 "fails at the edge" are the reads the video gives (the bar hide on its own frame; T7's box dims
    // 9 video frames after the A, as every other Do Nothing) - not changed; T4's Fire Breath was dodged all the same (Mario stayed on 3 HP)
    const E2 = Lg2.events, j4 = E2.find(e => e.ev === 'fb2Confirm' && e.planned === 147), h4 = E2.find(e => e.ev === 'fb2NbgHide' && Math.abs(e.c - 146.28) < 0.01);
    ok(j4 && h4 && j4.c === h4.c && j4.t === h4.t, '5. 14:52 T4 Headbonk judged off the bar hide (c ' + (j4 && j4.c) + ' = hide ' + (h4 && h4.c) + '): unchanged by v260');
    await t6(Lg2, Object.assign({}, Lg2.settings), 'RT().findIndex(s => s.nbg === 8)', '14:52 Normal Boots T8 Do Nothing');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
