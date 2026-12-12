/* v267 (README v267): console 2026-12-12 14:17, Ultra Boots Final Bowser phase 2 on v266, checked against its video.
 * The runner: "this worked with 1 rng fail but felt a lot slower too".
 * The fail: T1 - the Cloud Nine skip planned at 56% (the coin doubting 48% of the fresh lock), pressed +0.23 on 427; Bowser's Fire Breath, KO,
 *     Life Shroom. The plan's odds, not a misread (T2's lock after it, by v265's history pass, 5.0 s after its Charge).
 * Slower: T4 - its 85% plan on 2224 was frozen 1.06 s before its first beep, then a bolt read 0.4 s later dropped it (fbbReplan clears st.plan,
 *     so fb14Plan's freeze saw none) and the replan, its earliest frame 2228 already past 2224, took 2418: the press 6.5 s later, T4 15.9 s
 *     after its Charge. 1. Within FB14_FREEZE_MS of a T1-T4 plan's first beep a bolt read keeps the plan.
 * T6 (lock 2.4 s, then 4.6 s on the Strategies screen) and T7 (12.5 s from T6's confirm; the horizon set, never in play; 7 bounces) as v266.
 * usage: node test_v267_ub.js [14:20 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/d422918c-ChargeTime-v266-2026-12-12_14-20-20.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, (Lg && Lg.settings) || { prof: 'endgame', boots: 'ultra' });
  await p.goto('file://' + PAGE); const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v267', 'page v267+');

  // ---- 0. the log
  if (Lg) { const E = Lg.events, f = (k, pr) => E.find(e => e.ev === k && (!pr || pr(e))), fa = (k, pr) => E.filter(e => e.ev === k && (!pr || pr(e)));
    const p1 = f('fb14Plan', e => e.turn === 1), c1 = f('fb14Confirm', e => e.turn === 1), h1 = f('fb14Hit', e => e.turn === 1);
    ok(Lg.page === 'ChargeTime v266' && p1.sk && p1.target === 427 && Math.abs(p1.p - 0.563) < 0.001 && p1.doubt === 0.478 && c1.err === 0.23 && h1 && h1.revive, '0. the fail: T1\'s skip planned ' + Math.round(100 * p1.p) + '% (doubt ' + p1.doubt + '), pressed +' + c1.err + ' on ' + c1.planned + '; Fire Breath, KO, Life Shroom');
    const tr = fa('chargeTrigger'), l2 = f('fb14Lock', e => e.turn === 2), hf = f('fbStreamHistFirst');
    ok(hf && l2.stream && l2.t - tr[1].t === 4965, '0. T2 after the hit: the history pass locks ' + (l2.t - tr[1].t) + ' ms after the Charge (v265)');
    const fz = f('fb14PlanFrozen'), mv = f('fb14Plan', e => e.turn === 4 && e.target === 2418), c4 = f('fb14Confirm', e => e.turn === 4), t4 = tr.find(e => e.t > 139000 && e.t < 141000);
    ok(fz.target === 2224 && fz.msToFirst === 1060 && mv.t - fz.t === 440 && mv.from === 2228 && c4.t - t4.t === 15900, '0. T4: 2224 frozen ' + fz.msToFirst + ' ms before its first beep, moved to 2418 ' + (mv.t - fz.t) + ' ms later by a bolt read (from ' + mv.from + '), the press ' + (c4.t - t4.t) + ' ms after the Charge');
    const t6 = tr.find(e => e.t > 184000), lk6 = f('fb2Lock'), pp = f('fb2PlanP'), c6 = f('fb2Confirm'), pr = f('press', e => e.prof === 'fb2');
    ok(lk6.t - t6.t === 2443 && pp.t - lk6.t === 4581 && pr.t - c6.t === 12457 && f('fb2T7Horizon') && !f('fb2T7HorizonKept') && !f('fb2T7HorizonOff'), '0. T6 lock ' + (lk6.t - t6.t) + ' ms, plan ' + (pp.t - lk6.t) + ' ms later; T7 pressed ' + (pr.t - c6.t) + ' ms after T6\'s confirm, the v266 horizon set and never in play (+' + pr.err + ', 7 bounces on video)');
  } else console.log('(0 skipped: no log at ' + LOG + ')');

  // ---- 1. a bolt read inside the freeze keeps the plan; outside it, or with __boltReplanFree, the plan is remade
  const run = async (msToPress, free) => JSON.parse(await ev(`(() => { window.__boltReplanFree = ${free ? 'true' : 'undefined'}; const mp = makePlan, now = performance.now();
      st.plan = { prof: 'fb14', fb14: 4, target: 2224, tPress: now + ${msToPress}, tMade: now - 3000 }; makePlan = () => { st.plan = { prof: 'fb14', fb14: 4, target: 2418, tPress: now + 8000, tMade: now }; };
      const n0 = SLOG.length; try { fbbReplan(); } finally { makePlan = mp; } const r = { target: st.plan && st.plan.target, frozen: SLOG.slice(n0).some(e => e.ev === 'boltReplanFrozen') }; st.plan = null; window.__boltReplanFree = undefined; return JSON.stringify(r); })()`));
  const a = await run(1620, false), o = await run(1620, true), c = await run(5000, false);
  ok(a.target === 2224 && a.frozen, '1. 14:17 T4\'s case (first beep 0.62 s off): the plan kept (' + JSON.stringify(a) + ')');
  ok(o.target === 2418 && !o.frozen, '1. v266 (__boltReplanFree): moved to 2418, as live ' + JSON.stringify(o));
  ok(c.target === 2418, '1. first beep 4 s off: the bolt read remakes the plan as before');
  ok(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
