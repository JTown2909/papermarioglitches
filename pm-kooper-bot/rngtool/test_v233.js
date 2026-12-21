/* v233 (emulator replay of console 2026-12-03 16:11): the Do Nothing carry spread FB14_SHIFTS_S keeps presses 2-4 frames before the
 * reading (the true T2 press 938 against c 940.58, F 941: -3) with real weight. usage: PAGE=... node test_v233.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => { const ev = window.__tot.v111.ev, S = ev('FB14_SHIFTS_S'); const w = d => (S.find(x => x[0] === d) || [0, 0])[1];
    return { v: ev('VERSION'), sum: S.reduce((a, x) => a + x[1], 0), w4: w(-4), w3: w(-3), w2: w(-2), w0: w(0), max: Math.max(...S.map(x => x[1])) }; });
  console.log('     ' + JSON.stringify(r));
  ok(r.v >= 'v233', 'page version v233+');
  ok(Math.abs(r.sum - 1) < 1e-9, 'the spread sums to 1');
  ok(r.w4 > 0 && r.w3 >= 0.05 && r.w2 >= 0.1, 'a press 2-4 frames before the reading keeps real weight (-4 ' + r.w4 + ', -3 ' + r.w3 + ', -2 ' + r.w2 + ')');
  ok(r.w0 === r.max, 'the reading itself is still the most likely frame');
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
