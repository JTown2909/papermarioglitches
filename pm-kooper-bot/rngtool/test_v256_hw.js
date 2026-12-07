/* v256 (console 12-07 16:01): the Hallway's battle-menu levers (Time Out, the Power Bounces) look 6 s ahead for a likelier window */
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const k = await p.evaluate(() => { const E = c => window.__tot.v111.ev(c); return { to: E('KEY_LATER_S.timeout'), h4: E('KEY_LATER_S.hwpb4'), h6: E('KEY_LATER_S.hwpb6n'), jr: E('KEY_LATER_S.jrpb5') }; });
  ok(k.to === 6 && k.h4 === 6 && k.h6 === 6, 'Time Out and the Hallway Power Bounces look 6 s ahead');
  ok(k.jr === 3, 'the Jr. Power Bounce keeps 3 s');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
