/* v273 (README v273): console 2026-12-12 17:57 and 18:04 on v272 ("it seems like it got worse at reading charge", "this version very
 * clearly has issues", "t7 does not show a timer countdown still").
 * 0. The logs: T1's first Charge placement found nothing in both (ratio 1.02 / 1.00), the one-frame-earlier retry locked (2.15-2.53), at
 *    14.4 / 11.5 s after the Charge, after Cloud Nine's skip window (fb14ConfirmBeforeLock, "skip window over"); T2-T6 locked first time.
 *    The T1 bursts' levels are the same sequence as runs whose first placement was right (no picture tells the two apart).
 * 1. T7 / T8 plans re-render and return true (v253 had put "fb2Show(); render(); return true" inside a comment): the countdown shows.
 * 2. T6's hold plans a held frame that may be out of reach by the next recheck (18:04: 214 at 77% held, then 397 at 64%).
 * usage: node test_v273_ub.js   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const L57 = U + '6cea5c35-ChargeTime-v272-2026-12-12_17-57-53.json', L04 = U + '2d3665b3-ChargeTime-v272-2026-12-12_18-07-11.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  if (!fs.existsSync(PAGE) || !fs.existsSync(L57) || !fs.existsSync(L04)) { console.log('(skipped: no page or logs)'); process.exit(77); }
  const A = JSON.parse(fs.readFileSync(L57, 'utf8')), B = JSON.parse(fs.readFileSync(L04, 'utf8'));
  // ---- 0. the logs
  for (const [n, Lg, lockS] of [['17:57', A, 14.4], ['18:04', B, 11.5]]) {
    const E = Lg.events, c1 = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T1'), at = c1.attempts, tr = E.find(e => e.ev === 'chargeTrigger'), lk = E.find(e => e.ev === 'chargeLock');
    const others = Lg.chargeCaptures.filter(c => c !== c1).every(c => c.attempts.length === 1 && c.attempts[0].locked);
    ok(at.length === 2 && !at[0].locked && at[0].best.ratio <= 1.02 && at[1].locked && at[1].shift === -1 && at[1].n0 === at[0].n0 + 1 && Math.abs((lk.t - tr.t) / 1000 - lockS) < 0.1 && !!E.find(e => e.ev === 'fb14ConfirmBeforeLock') && others,
      '0. ' + n + ' T1: placement n0 ' + at[0].n0 + ' no lock (' + at[0].best.ratio + '), retry n0 ' + at[1].n0 + ' locked (' + at[1].best.ratio + ') ' + ((lk.t - tr.t) / 1000).toFixed(1) + ' s after the Charge; Cloud Nine confirmed before it; the other Charges locked first time');
  }
  { const lv = c => { const F = c.F, i = c.trig.i; return [0, 2, 4, 6, 8, 10].map(k => +(F[i + k][1] - c.trig.base).toFixed(0)); };
    const b1 = lv(B.chargeCaptures.find(c => c.stepT === 'Final Bowser T1')), o = JSON.parse(fs.readFileSync(U + '6f9a79a4-ChargeTime-v270-2026-12-12_16-35-20.json', 'utf8')), o1 = o.chargeCaptures.find(c => c.stepT === 'Final Bowser T1');
    ok(b1.every((x, i) => Math.abs(x - lv(o1)[i]) <= 1) && o1.attempts[0].locked && o1.attempts[0].n0 === 3 && B.chargeCaptures[0].attempts[1].n0 === 4, '0. 18:04 T1 burst levels ' + b1.join(' ') + ' = 16:35\'s ' + lv(o1).join(' ') + ' (n0 3 right there, n0 4 here)'); }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const page = async Lg => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(s => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); }, Lg.settings); await p.goto('file://' + PAGE); return p; };
  const E = B.events, cap = B.chargeCaptures.find(c => c.prof === 'fb2'), cf = E.find(e => e.ev === 'fb2Confirm') || { c: 396.91, t: E.find(e => e.ev === 'pressShow' && /T6/.test(e.label)).t };
  const tr6 = E.filter(e => e.ev === 'chargeTrigger' && e.t < cf.t).pop(), lk6 = E.find(e => e.ev === 'fb2Lock'), c6 = E.find(e => e.ev === 'pressShow' && /T6/.test(e.label)).c;
  // ---- 1. a T7 plan shows the countdown
  { const p = await page(B); const r = await p.evaluate(async ({ cap, dt, c6, D }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      const now0 = performance.now(); await ev('chgReplay')(cap, { t0: now0 - D - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      const now = performance.now(); ev(`fb2Confirm(${now - D}, ${c6})`); ev('cancelBeeps()');
      JSON.parse(ev(`(() => { const T7 = FB2.t7; T7.outcome = 'dodge'; T7.outT = ${now - D + 4467}; T7.atkSeen = false; for (const o of T7.states) if (o.a.atk === 'fire') o.w *= FB2_ATKW;
        if (FB2.kSeen == null || FB2.kSeen < 0) FB2.kSeen = 78; $('s-zwedge').value = '0.05'; window.__noT7Wait = true; $('count').hidden = true; st.plan = null; window.__t7WaitTest = undefined;
        const ret = fb2PlanT7(); return JSON.stringify({ ret: ret === undefined ? 'undefined' : ret }); })()`));
      // the plan is worked out in slices (v264): wait for it
      let out = null; for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 100)); out = JSON.parse(ev(`JSON.stringify({ plan: st.plan ? { prof: st.plan.prof, target: st.plan.target, s: +((st.plan.tPress - performance.now()) / 1000).toFixed(1) } : null, hidden: $('count').hidden, t7: FB2.t7.plan && (FB2.t7.plan.none || FB2.t7.plan.d), ret: FB2.t7.plan && !FB2.t7.plan.none ? 1 : 0 })`)); if (out.plan) break; }
      return out; }, { cap, dt: lk6.t - tr6.t, c6, D: 11200 });
    await p.close(); console.log(JSON.stringify(r));
    ok(r.plan && r.plan.prof === 'fb2' && r.hidden === false, '1. T7 plan (edge setting 5% so this replay\'s states beep) ' + JSON.stringify(r.plan) + ' (T7 ' + r.t7 + '): the countdown shown (hidden ' + r.hidden + ')'); }
  // ---- 2. T6's hold: the best frame about to pass is planned
  const hold = async old => { const p = await page(B); const r = await p.evaluate(async ({ cap, dt, old }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')")); if (old) window.__fb2DnHoldOld = true;
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      const seq = []; for (let i = 0; i < 24; i++) { ev('fb2PlanP()'); const x = JSON.parse(ev('JSON.stringify(FB2.plan && { k: FB2.plan.k, p: +(FB2.plan.p || 0).toFixed(3), unsure: !!FB2.plan.unsure, none: FB2.plan.none || null })')); seq.push(x); if (x && !x.unsure && !x.none) break; await new Promise(r => setTimeout(r, 300)); }
      return { seq, last: JSON.parse(ev('JSON.stringify(SLOG.filter(e => e.ev === "fb2DnHoldLast").map(e => e.k))')) }; }, { cap, dt: lk6.t - tr6.t, old });
    await p.close(); return r; };
  const h0 = await hold(true), h1 = await hold(false); console.log(JSON.stringify({ h0, h1 }));
  const held = q => q.seq.filter(x => x && x.unsure).map(x => x.k), end = q => q.seq[q.seq.length - 1], passed = q => { const H = held(q), e = end(q); return H.filter(k => k < (e && !e.unsure ? e.k : Infinity) && H.indexOf(k) < H.length - 1 && k !== H[H.length - 1]); };
  ok(held(h0).length >= 2 && held(h0)[0] !== held(h0)[held(h0).length - 1], '2. v272 (window.__fb2DnHoldOld): the held frame moves on as each one passes (' + held(h0).join(' -> ') + '), ends ' + JSON.stringify(end(h0)));
  ok(h1.last.length >= 1 && end(h1) && !end(h1).unsure && !end(h1).none && h1.last.includes(end(h1).k), '2. v273: the held frame planned before it passes: ' + JSON.stringify(end(h1)) + ' (held ' + held(h1).join(' -> ') + '; fb2DnHoldLast ' + h1.last.join(',') + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
