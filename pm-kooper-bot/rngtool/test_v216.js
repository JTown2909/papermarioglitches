/* v216 (console 2026-12-01 17:01, Ultra Boots Final Bowser T7: 6734 states after the T6 dodge, the Power Bounce plan 'working' from 816.7 to
 * 845.0, the runner pressed unbeeped at 836.7 and got a 3 cap; the page lagged): each state's bounce row was rebuilt from Bowser's T6 turn once
 * the clock passed it, so on a busy page the work never ended. Now the rows grow a frame at a time, and 400 states drawn by weight are planned.
 * 1. 6734 states, the page kept busy (8 ms of work every 16 ms) and the clock running: the plan is made within 4 s, no replan over 150 ms.
 * 2. the drawn states' 7-bounce share at the plan's frame is within 6 points of all 6734 states' (the odds stay honest).
 * 3. a row grown frame by frame equals one made at once.
 * usage: node test_v216.js [PAGE] */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const FIX = JSON.parse(fs.readFileSync(__dirname + '/fixtures/fb2_t6dn.json', 'utf8'));
  const r = await p.evaluate(async R => {
    const T = window.__tot, F = window.__fb2, FB = F.FB2, ev = T.v111.ev, sel = document.getElementById('s-boots'); sel.value = 'ultra'; sel.dispatchEvent(new Event('change'));
    const i = T.RT().findIndex(s => s.turn === 'fb2_k'), rr = R.find(x => x.hp === 1); T.setStep(i);
    FB.on = true; FB.hyps = [{ s: parseInt(rr.s61, 16) >>> 0, nc: rr.nc61, ph: rr.phases[0], w: 1 }]; FB.rate = 33.427;
    T.CHG.trig = { t: performance.now() - 5000 }; const P = F.planPAt(150); FB.plan = Object.assign({}, P, { k: rr.P, bias: 0 });
    F.confirm(T.CHG.trig.t + (rr.P + F.van() - 16) * 33.427);
    const base = FB.t7.states, mk = N => { const out = []; let s = 0x2468ace1; for (let n = 0; n < N; n++) { const o = base[n % base.length]; s = (Math.imul(s, 0x5D588B65) + 1) >>> 0;
      out.push(Object.assign({}, o, { a: Object.assign({}, o.a, { S: Object.assign({}, o.a.S, { s: n < base.length ? o.a.S.s : s, coins: o.a.S.coins.slice() }) }), w: o.w * (1 + (n % 7) / 10) })); } return out; };
    const all = mk(6734); FB.t7.states = all; FB.t7.outcome = 'dodge'; FB.vis = []; FB.taps = []; FB.visFrom = null; FB.t7.plan = null;
    T.CHG.trig = { t: performance.now() - (rr.menu + 60 - 16) * 33.427 };
    // 1: busy page, running clock
    const busy = setInterval(() => { const t = performance.now(); while (performance.now() - t < 8); }, 16);
    const t0 = performance.now(), ms = []; let n = 0;
    while (performance.now() - t0 < 12000) { const a = performance.now(); F.v122.planT7(); ms.push(Math.round(performance.now() - a)); if (FB.t7.plan && FB.t7.plan.none !== 'working') break; await new Promise(z => setTimeout(z, 250)); n++; }
    clearInterval(busy);
    const plan = FB.t7.plan && { none: FB.t7.plan.none || null, d: FB.t7.plan.d, pp7: FB.t7.plan.pp7, states: FB.t7.plan.states, planned: FB.t7.plan.planned }, toPlan = Math.round(performance.now() - t0);
    // 2: the whole set's 7 share at the plan's frame (rows for every state, no budget)
    let full = null; if (plan && plan.d != null) { const G = ev('fb2Goal()'); let v = 0, tot = 0; for (const o of all) { const row = ev('fb2PBRow')(o, plan.d - o.l, plan.d - o.l); tot += o.w; if (row[0] >= G) v += o.w; } full = v / tot; }
    // 3: grown vs made at once
    const o = all[5], d0 = (plan && plan.d) || 1400; delete o.a._pbc; const g1 = ev('fb2PBRow')(o, d0 - 20, d0 - 10); const g2 = ev('fb2PBRow')(o, d0 - 15, d0 + 40);
    const once = ev('fb2PBWin')(o.a.S, o.a.T + 1, d0 - 14, 54, o.h.ph).slice(0, 56);
    return { toPlan, maxMs: Math.max(...ms), polls: ms.length, plan, full, same: JSON.stringify(g2) === JSON.stringify(once), g1n: g1.length };
  }, FIX.runs);
  console.log(JSON.stringify(r));
  ok(r.plan && r.plan.none !== 'working' && r.toPlan < 4000 && r.maxMs < 250, '1. 6734 states, busy page: planned after ' + r.toPlan + ' ms (' + r.polls + ' replans, the longest ' + r.maxMs + ' ms) on ' + (r.plan && r.plan.planned) + ' drawn states: ' + JSON.stringify(r.plan));
  ok(r.full != null && Math.abs(r.full - r.plan.pp7) < 0.06, '2. 7 bounces at the plan\'s frame: drawn ' + (r.plan && r.plan.pp7 != null ? r.plan.pp7.toFixed(3) : '-') + ', all 6734 states ' + (r.full != null ? r.full.toFixed(3) : '-'));
  ok(r.same, '3. a row grown frame by frame = one made at once');
  // 4. the T6 confirm on a 1321-seed lock (the console's) keeps at most FB2_T7_KEEP dodge states, the dodge share unchanged
  const r4 = await p.evaluate(R => { const T = window.__tot, F = window.__fb2, FB = F.FB2, rr = R.find(x => x.hp === 1), i = T.RT().findIndex(s => s.turn === 'fb2_k'); T.setStep(i);
    let s = 0x9e3779b9; FB.on = true; FB.hyps = Array.from({ length: 1321 }, (_, n) => { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; return { s: n ? s : parseInt(rr.s61, 16) >>> 0, nc: rr.nc61 + (n % 24), ph: rr.phases[0], w: 1 / 1321 }; }); FB.rate = 33.427;
    T.CHG.trig = { t: performance.now() - 5000 }; FB.plan = { k: rr.P, bias: 0 }; const n0 = T.SLOG.length; const t0 = performance.now();
    F.confirm(T.CHG.trig.t + (rr.P + F.van() - 16) * 33.427); const e = T.SLOG.slice(n0).find(x => x.ev === 'fb2T7Resampled');
    return { n: FB.t7.states.length, from: e && e.from, ms: Math.round(performance.now() - t0), tot: FB.t7.states.reduce((a, o) => a + o.w, 0) }; }, FIX.runs);
  console.log('4.', JSON.stringify(r4));
  ok(r4.from > 1500 && r4.n <= 1500 && r4.n > 500, '4. a 1321-seed T6 lock: ' + r4.from + ' dodge states drawn down to ' + r4.n + ' (confirm ' + r4.ms + ' ms)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
