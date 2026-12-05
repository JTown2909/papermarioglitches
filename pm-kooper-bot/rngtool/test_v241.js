/* v241: the runner always guards T5, so Mario is on 3 (Body Slam or Claw guarded) or 1 (Fire Breath guarded) at T6; an HP read of 2
 * is a misread and plans T6 on any attack, as a 4, instead of Body Slam only.
 * usage: node test_v241.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(s => window.__tot.v111.ev(s), s);
  ok(await ev('VERSION') >= 'v241', 'page version v241+');
  const r = JSON.parse(await ev('JSON.stringify([1, 2, 3, 4].map(h => fb2T5Flags(h)))'));
  ok(JSON.stringify(r[0]) === '[[true,true,1]]', '1: Fire Breath guarded ' + JSON.stringify(r[0]));
  ok(r[1] === null && r[3] === null, '2 and 4: misreads, no flags ' + JSON.stringify([r[1], r[3]]));
  ok(Array.isArray(r[2]) && r[2].length === 2, '3: Body Slam or Claw guarded ' + JSON.stringify(r[2]));
  const f = JSON.parse(await ev('(() => { FB2HP5.v = 2; const f = fb2Flags(); FB2HP5.v = null; return JSON.stringify(f); })()'));
  ok(f.length === 3, 'an HP read of 2 plans T6 on any attack ' + JSON.stringify(f));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
