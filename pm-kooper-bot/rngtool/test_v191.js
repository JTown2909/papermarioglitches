/* v191 (console 11-29 16:13: no shine read all session on v190 though the clip shows them; Hallway T3's beeps stopped and nothing said why):
 * the coin steady on screen 15 s with no shine read shows the orange coin banner and logs coinNoShine (with the coin box and threshold); a
 * shine clears it; the session log carries the boxes. usage: PAGE=... node test_v191.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v191', 'page version v191+');
  const r = JSON.parse(await E(`(() => { V.hist = []; const t0 = 100000, ban = () => !document.getElementById('coin-banner').hidden;
    for (let t = t0; t <= t0 + 14000; t += 500) coinHealth(t, true); const a = ban();
    for (let t = t0 + 14500; t <= t0 + 16000; t += 500) coinHealth(t, true); const bb = ban(), lg = SLOG.filter(e => e.ev === 'coinNoShine').pop();
    V.hist.push(t0 + 16200); coinHealth(t0 + 16300, true); const c = ban();
    // a steady coin with shines every 4 s never warns
    V.hist = []; V.coinSteadyFrom = null; const n0 = SLOG.filter(e => e.ev === 'coinNoShine').length; for (let t = 300000; t < 360000; t += 500) { if ((t - 300000) % 4000 === 0) V.hist.push(t); coinHealth(t, true); }
    return JSON.stringify({ a, bb, c, box: lg && lg.box, n: SLOG.filter(e => e.ev === 'coinNoShine').length - n0 }); })()`));
  ok(!r.a, 'no banner before 15 s'); ok(r.bb && r.box, 'the banner and coinNoShine (with the box) after 15 s of a steady coin and no shine');
  ok(!r.c, 'a shine clears it'); ok(r.n === 0, 'shines every 4 s: no warning');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
