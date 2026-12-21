/* v193 (the runner: start the countdown before the target screen): the "Start the countdown at the menu" setting (off by default) and the
 * menu allowance; with it on and the battle menu seen on this step, the earliest press is lead + what is left of the allowance, none once
 * the target screen shows; off, nothing changes. A plan made from the menu is not cancelled for the target screen not being up yet.
 * usage: PAGE=... node test_v193.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v193', 'page version v193+');
  const r = JSON.parse(await E(`(() => { const now = performance.now(), lead = num('lead') * 1000, out = { def: $('s-menustart').value, ms: num('menums'), btn: !!$('cap-menu') && !!$('draw-menu') };
    out.off = earliestPress(now) - now;
    $('s-menustart').value = '1'; V.menuStep = routeStep; V.menuSeenT = now - 1000; V.wasOn = false; out.on = earliestPress(now) - now;
    V.wasOn = true; out.onScreen = earliestPress(now) - now; V.wasOn = false; V.menuSeenT = now - 10000; out.expired = earliestPress(now) - now;
    st.plan = { early: true, tMade: now - 500, tPress: now + 3000, prof: 'timeout', target: 1, w: { length: 1 } }; V.onAt = now - 600; V.lostSince = now - 3000; out.kept = planScreenLost(now, now) === false && !!st.plan;
    st.plan = null; $('s-menustart').value = '0'; out.lead = lead; return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(r));
  ok(r.def === '0' && r.ms === 3 && r.btn, 'off by default, a 3 s allowance, the menu box and its save button');
  ok(Math.abs(r.off - Math.max(r.lead, r.off)) < 1, 'off: the earliest press is the lead as before (' + Math.round(r.off) + ' ms)');
  ok(Math.abs(r.on - (r.lead + 2000)) < 60, 'on, 1 s after the menu: lead + the 2 s left of the allowance (' + Math.round(r.on) + ' ms)');
  ok(Math.abs(r.onScreen - r.off) < 1 && Math.abs(r.expired - r.off) < 1, 'none once the target screen shows or the allowance has run out');
  ok(r.kept, 'a menu plan is not cancelled before its target screen has shown');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
