/* v229 (console 2026-12-03 18:49, Normal Boots Hallway T1: "didnt lock turn 1?" - the lock came 6.8 s after the rays, the maps 3.8 s and
 * the search 3.0 s where every other read took 0.17 s and 1.5 s): the reader yielded with setTimeout(0), which Chrome stretches to 1 s
 * on a hidden page or a covered window. The yields are MessageChannel messages now. This test replays the read and checks that no
 * zero-delay timer is set from the reader on the way to the lock, and that a visibility change is logged. usage: PAGE=... node test_v229.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1849_hwt1.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, FX.settings);
  await p.goto('file://' + PAGE);
  ok(await p.evaluate(() => window.__tot.VERSION) >= 'v229', 'page version v229+');
  const r = await p.evaluate(async cap => { const T = window.__tot; T.setStep(cap.step);
    const st0 = window.setTimeout, hits = []; window.setTimeout = function (f, ms, ...a) { if (!ms) { const s = new Error().stack || ''; if (/chg(MapsA|Solve|Retry|Early)|chargeRead|fb2BoxPrep/.test(s)) hits.push(s.split('\n').slice(1, 3).join(' / ')); } return st0.call(window, f, ms, ...a); };
    let res; try { res = await T.chgReplay(cap, { maxAlts: 0 }); } finally { window.setTimeout = st0; }
    return { state: res.state, seed: res.best && res.best.seed, hits: hits.slice(0, 3), n: hits.length, yieldFn: typeof T.v111.ev('chgYield') }; }, FX.cap);
  console.log('     ' + JSON.stringify(r).slice(0, 400));
  ok(r.state === 'locked' && r.seed === 'f442bc75', 'the 18:49 Hallway T1 read locks f442bc75');
  ok(r.yieldFn === 'function' && r.n === 0, 'no zero-delay timer from the reader on the way (' + r.n + ')');
  const v = await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); return window.__tot.v111.ev("SLOG.filter(e => e.ev === 'pageVisibility').length"); });
  ok(v >= 1, 'a visibility change is logged');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
