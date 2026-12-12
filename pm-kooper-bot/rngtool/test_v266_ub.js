/* v266 (README v266): console 2026-12-12 13:33, Ultra Boots Final Bowser phase 2 on v265, checked against its video.
 * The runner: "turns 1-5 were amazing. but what happened on t6 and t7? they were soooo slow".
 * T6: the carried narrow pick (f67afd78, 6125) had no runner-up, so the full search checked it (4.8 s, its best 1747: chargeNarrowWeakFull) -
 *     the lock 8.6 s after the Charge - then the Do Nothing plan held 5.2 s on the Strategies screen (fb2DnUnsure, v253) until 87%. Both are
 *     v125 / v253 / v254 rules on this read's data; no v265 code ran there (no barBreak, no fbStreamHistFirst, the T2 / T4 background reads
 *     ended at 283.9 / 314.1 s). Not changed.
 * T7: the first later pick (1445, 65-68% with the spread) came 20 s ahead; as the clock ran the look-ahead slid with it, a bolt read's replan
 *     dropped the plan (nothing in the near second, no look-ahead: 380.5 s), and the next took 1781 (92%), 11 s later: 31.5 s on the target
 *     screen. 1. The first later pick fixes the look-ahead's end (FB2.t7.laterH); 2. while it is ahead, an empty near window still looks ahead.
 * usage: node test_v266_ub.js [13:36 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/1d85ba8b-ChargeTime-v265-2026-12-12_13-36-29.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  if (!Lg) { console.log('(skipped: no log at ' + LOG + ')'); process.exit(77); }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const newPage = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, Lg.settings); await p.goto('file://' + PAGE); return p; };
  const p = await newPage();
  ok(await p.evaluate(() => window.__tot.VERSION) >= 'v266', 'page v266+');

  // ---- 0. the log
  const E = Lg.events, f = (k, pr) => E.find(e => e.ev === k && (!pr || pr(e))), fa = (k, pr) => E.filter(e => e.ev === k && (!pr || pr(e)));
  const tr6 = f('chargeTrigger', e => e.t > 344000), nc = f('chargeCheck') || f('chargeNarrowCheck'), lk6 = f('fb2Lock'), pl6 = f('fb2PlanP'), un = fa('fb2DnUnsure');
  ok(Lg.tool === 'ChargeTime' && Lg.page === 'ChargeTime v265', '0. a v265 log (' + Lg.page + ')');
  ok(nc && !nc.agree && nc.nScore === 6125 && f('chargeNarrowWeakFull') && lk6.t - tr6.t === 8613 && un.length === 7 && pl6.t - lk6.t === 5223,
    '0. T6: the narrow pick ' + nc.narrow + ' (' + nc.nScore + ', no runner-up) checked by the full search (' + nc.fScore + '), the lock ' + (lk6.t - tr6.t) + ' ms after the Charge; the plan held ' + (pl6.t - lk6.t) + ' ms (fb2DnUnsure x' + un.length + ')');
  ok(!E.some(e => /^(barBreak|fb14NewAttempt|fbStreamHistFirst)$/.test(e.ev)) && fa('fb14CarryFreshHeld').every(e => e.t < 320000), '0. no v265 rule ran on T6 / T7 (no break, no new attempt, no history pass; the background reads ended by 314 s)');
  const lp = fa('fb2T7LaterPick'), ne = f('fb2NoEdge', e => e.t > 380000 && e.t < 381000), pr = f('press', e => e.prof === 'fb2'), c6 = f('fb2Confirm');
  ok(lp[0].to === 1445 && ne && ne.p7 === 0 && f('fb2PlanT7', e => e.d === 1781).t - ne.t < 700 && pr.err === -0.32 && pr.t - c6.t === 39827,
    '0. T7: 1445 first (' + lp[0].pTo + '), the plan dropped at ' + ne.t + ' (nothing in the near second), then 1781; the press ' + Math.round((pr.t - c6.t) / 1000) + ' s after T6\'s confirm (+' + pr.err + ', 6 bounces on video)');

  // ---- 1 / 2. the T7 look-ahead's horizon: T6's capture replayed, confirmed on 590.36, the states kept that give 6+ on both 1445 and 1781 (the
  // live plan's states did), planned along the clock
  const run = async (slide) => { const q = await newPage(); const cap = Lg.chargeCaptures.find(c => c.prof === 'fb2');
    const r = await q.evaluate(async ({ cap, slide }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      await ev('chgReplay')(cap, { t0: performance.now() - 9500, fb2: true }); ev('fb2Confirm(performance.now(), 590.36)'); ev('cancelBeeps()');
      window.__t7WaitTest = true; if (slide) window.__fb2T7Slide = true;
      const keep = ev(`(() => { const L0 = FB2.t7.states; FB2.t7.states = L0.filter(o => { if (!o.a.lucky || o.a.atk !== 'fire') return false; const b = d => fb2PB(o.a.S, o.a.T + 1, d - (o.l || 0) - fb2PbD(), o.h.ph); return b(1445) >= 6 && b(1781) >= 6; }); return FB2.t7.states.length; })()`);
      const picks = []; for (const c of [853, 900, 1000, 1043, 1106, 1150, 1200, 1300, 1380]) { const pl = ev(`fb2PlanT7(${c})`); picks.push([c, pl && pl.d]); }
      return { keep, picks, log: window.__fb14.slogTail(400).filter(e => /^fb2T7Horizon/.test(e.ev)).map(e => e.ev + ':' + (e.horizon || '') + (e.pIn != null ? ' in ' + e.pIn + ' past ' + e.pPast : '') + (e.pKept != null ? ' kept ' + e.kept + '@' + e.pKept + ' past ' + e.past + '@' + e.pPast : '')) }; }, { cap, slide });
    await q.close(); return r; };
  const o = await run(true), n = await run(false), at = (r, c) => (r.picks.find(x => x[0] === c) || [])[1];
  ok(o.keep > 0 && at(o, 900) === 1445 && at(o, 1106) === 1781, '1. v265 (__fb2T7Slide): 1445 first, then 1781 from frame 1106 on (the live switch at ~1106): ' + JSON.stringify(o.picks));
  ok(at(n, 900) === 1445 && [1106, 1150, 1200, 1300, 1380].every(c => at(n, c) === 1445) && n.log.some(x => /^fb2T7Horizon:/.test(x)), '1. v266: the horizon set at the first later pick keeps 1445 to its press (11 s sooner than 1781): ' + JSON.stringify(n.picks) + ' ' + n.log.join(' '));

  // ---- 2. an empty near window while the horizon is ahead: the plan is not dropped
  { const q = await newPage(); const cap = Lg.chargeCaptures.find(c => c.prof === 'fb2');
    const r = await q.evaluate(async ({ cap }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      await ev('chgReplay')(cap, { t0: performance.now() - 9500, fb2: true }); ev('fb2Confirm(performance.now(), 590.36)'); ev('cancelBeeps()'); window.__t7WaitTest = true;
      ev(`(() => { const L0 = FB2.t7.states; FB2.t7.states = L0.filter(o => { if (!o.a.lucky || o.a.atk !== 'fire') return false; const b = d => fb2PB(o.a.S, o.a.T + 1, d - (o.l || 0) - fb2PbD(), o.h.ph); return b(1445) >= 6 && b(1781) >= 6; }); })()`);
      const a = ev('fb2PlanT7(900)'); const H = ev('FB2.t7.laterH');
      // the near second emptied (as the 380.5 s bolt read did): every state's rows say 0 bounces from now to now + 40 frames
      ev(`(() => { window.__nearEmpty = c => { const g = fb2PBRow; fb2PBRow = (o, x0, x1) => { const r = g(o, x0, x1).slice(); for (let i = 0; i < r.length; i++) if (x0 + o.l + i <= c + 90) r[i] = 0; return r; }; return () => { fb2PBRow = g; }; }; })()`);
      const undo = ev('window.__nearEmpty(1043)'); const z = ev('fb2PlanT7(1043)'); undo(); window.__fb2T7Slide = true;
      ev('FB2.t7.laterH = null'); const undo2 = ev('window.__nearEmpty(1043)'); const y = ev('fb2PlanT7(1043)'); undo2();
      return { a: a && a.d, H, z: z && { d: z.d, none: z.none || null }, y: y && { d: y.d, none: y.none || null } }; }, { cap });
    await q.close();
    ok(r.a === 1445 && r.H > 1445 && r.z && r.z.d === 1445, '2. the near second empty at 1043: v266 still plans 1445 (horizon ' + r.H + '): ' + JSON.stringify(r.z) + '; v265: ' + JSON.stringify(r.y)); }

  ok(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
