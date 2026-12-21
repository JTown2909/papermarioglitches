/* v227 (console 2026-12-03 16:11, Ultra Boots Final Bowser: "turn 3 was flipping around, and turn 4 failed because he didnt wave, after
 * almost making me wait 10 seconds"): (1) a replan keeps the beeping frame when its perfect-press share fell under the cut but its
 * realistic chance is within FB14_KEEP_SLACK (T3: 1943 -> 1817 -> 1943); (2) T4 looks 6 s on, not 10; (3) the Phase 1 bounce cap is
 * two rows with a check under the Phase 1 fight, no dropdown. usage: PAGE=... node test_v227.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'ultra' })); } catch (e) {} });
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v227', 'page version v227+');
  // (1) the anchor 1817 (a 4-frame run at 0.70) and the beeping 1943 (a 2-frame run whose perfect-press share is 0.58, under the cut
  // 0.70 - 0.1, but its realistic chance with the press spread 0.69): the beeping frame stays
  const keep = (v1943, spread) => E(`(() => { const a = 1780, share = []; for (let c = a; c <= 1990; c++) share.push(c >= 1815 && c <= 1818 && !${spread} ? 0.70 : c === 1817 ? 0.70 : c >= 1942 && c <= 1944 ? ${v1943} : 0.05);
    FB14.anchor = { 3: 1817 }; const S0 = FB14.states; FB14.states = []; window.__fb14NoBroad = true; const P0 = st.plan; st.plan = { fb14: 3, target: 1943 };
    const PD = ${spread ? '[[-1, 0.25], [0, 0.5], [1, 0.25]]' : '[[0, 1]]'}; const C = { a, b: 1990, share, target: 1817, pp: 0.70, doubt: 0, p: 0.70 }; const n0 = SLOG.length; const R = fb14Anchor(C, 1800, 30, 3, PD, 0);
    FB14.states = S0; window.__fb14NoBroad = false; st.plan = P0; return JSON.stringify({ target: R.target, ev: SLOG.slice(n0).map(e => e.ev) }); })()`).then(JSON.parse);
  const k1 = await keep(0.69, false); ok(k1.target === 1943, 'T3: the beeping 1943 (0.69 against 0.70) stays (' + JSON.stringify(k1) + ')');
  const k3 = await keep(0.58, true); ok(k3.target === 1943 && k3.ev.includes('fb14ReplanKeptCurrent'), 'T3: a beeping 1943 under the cut (0.58 against 0.70, 1817 a lone frame) stays on its realistic chance (' + JSON.stringify(k3) + ')');
  const k2 = await keep(0.55, false); ok(k2.target === 1817, 'T3: a beeping frame 0.15 worse gives way to 1817 (' + JSON.stringify(k2) + ')');
  // (1b) a replan on new bolts (no refine: FB14.prevPlan null) on the beeping frame and press time keeps the beeps
  const src = await E(`fb14Plan.toString()`); ok(/FB14\.prevPlan \|\| \(st\.plan && st\.plan\.fb14 === turn/.test(src), 'a replan outside a refine compares with the beeping plan (same target keeps the beeps)');
  // (2) the T4 look-ahead
  ok(await E('FB14_KEY_S4') === 6, 'T4 looks 6 s on (' + await E('FB14_KEY_S4') + ')');
  // (3) the Phase 1 cap rows
  const cp = await p.evaluate(() => { const T = window.__tot; T.v111.ev('applyProfile()');
    const rows = () => [...document.querySelectorAll('#route-list [data-p1cap]')].map(x => x.dataset.p1cap + ':' + x.getAttribute('aria-checked'));
    const li = document.querySelector('#route-list li.p1cap'), next = li && li.nextElementSibling, prev = li && li.previousElementSibling;
    const r0 = rows(), sel = document.getElementById('s-fbp1cap'), hidden = sel.hidden && !sel.closest('label');
    document.querySelector('#route-list [data-p1cap="34"]').click(); const r1 = rows(), v1 = sel.value, goal1 = T.v111.ev('FB2_GOAL7()');
    document.querySelector('#route-list [data-p1cap="5"]').click(); const r2 = rows(), goal2 = T.v111.ev('FB2_GOAL7()');
    return { r0, r1, r2, v1, goal1, goal2, hidden, next: next && next.textContent, prev: prev && prev.textContent }; });
  console.log('     ' + JSON.stringify(cp));
  ok(cp.r0.join() === '5:true,34:false', 'two rows, 4 / 5 cap checked by default');
  ok(cp.r1.join() === '5:false,34:true' && cp.v1 === '34' && cp.goal1 === 7, 'a click on the 3 cap checks it and T7 needs 7');
  ok(cp.r2.join() === '5:true,34:false' && cp.goal2 === 6, 'back to 4 / 5: T7 needs 6');
  ok(cp.hidden, 'no dropdown on show');
  ok(/Phase 2/.test(cp.next || '') && /T\d/.test(cp.prev || ''), 'the rows sit under the Phase 1 turns, right before Phase 2 (' + cp.prev + ' | ' + cp.next + ')');
  const nb = await p.evaluate(() => { const sel = document.getElementById('s-boots'); sel.value = 'normal'; sel.dispatchEvent(new Event('change')); return document.querySelectorAll('#route-list [data-p1cap]').length; });
  ok(nb === 0, 'no cap rows on the Normal Boots route');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
