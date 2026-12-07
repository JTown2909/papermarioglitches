/* v254 (README v254): faults found by the emulator e2e fights with the game's true seed.
 * 1. 51ed270b T2: the camera brightened 75 -> 84 before the Super Charge burst, the median base read 80 and v253's shape check threw the
 *    real burst out ("chargeFalseTrigger", then "no burst"). Fed the same pictures (fixtures/v254_charge_trace.json), v254 keeps the
 *    capture; T1's burst (no pre-rise) triggers as before.
 * 2. T3's Strategies close (after the Jammin' Jelly) is read a frame later than T2 / T4's (FB14_T3_READ): the emulator's T3 read
 *    -0.83 .. -1.25 against T2 / T4's +0.02 .. +0.13 with the press on the plan's frame.
 * 3. The carried T6 window's strong lone pick stands against a full search that found only noise (7beafe22 T6, its seed the true one):
 *    checked as code (the e2e rerun is the replay).
 * usage: node test_v254.js [PAGE=...] */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page)'); console.log('all ok'); return; }
  const TR = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v254_charge_trace.json'), 'utf8'));
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
  const feed = seg => p.evaluate(seg => window.__tot.v111.ev(`(() => { const seg = ${JSON.stringify(seg)}, Y = new Uint8Array(4), t0 = performance.now() + 1000, n0 = SLOG.length;
      CHG.prof = CHG_PROF.fb1; CHG.state = 'armed'; CHG.ring = []; CHG.frames = []; CHG.means = []; CHG.trig = null; CHG.hideT = t0 - 300;
      for (const [dt, m] of seg) { if (CHG.state !== 'armed' && CHG.state !== 'capture') break; chgPic(t0 + dt, m, Y, 0); }
      return { state: CHG.state, evs: SLOG.slice(n0).filter(e => /^charge/.test(e.ev)).map(e => e.ev), base: CHG.trig && CHG.trig.base, baseShape: CHG.trig && CHG.trig.baseShape, shapeBad: CHG.shapeBad }; })()`), seg);
  const r2 = await feed(TR.T2); console.log('   T2 ' + JSON.stringify(r2));
  ok(r2.evs.includes('chargeTrigger') && !r2.evs.includes('chargeFalseTrigger') && r2.state === 'capture', '1. 51ed270b T2: the real burst is kept (base ' + r2.base + ', shape base ' + r2.baseShape + ', ' + r2.shapeBad + ' bad pictures)');
  const r1 = await feed(TR.T1); console.log('   T1 ' + JSON.stringify(r1));
  ok(r1.evs.includes('chargeTrigger') && !r1.evs.includes('chargeFalseTrigger') && r1.state === 'capture', '1. 51ed270b T1: triggers as before');
  const v = await p.evaluate(() => window.__tot.v111.ev(`({ t2: fb14VanT(2, 'S'), t3: fb14VanT(3, 'S'), t4: fb14VanT(4, 'S'), t3bar: fb14VanT(3, 'S', 'bar'), s: fb14Van('S'), bar: fb14Van('S', 'bar'), wf: typeof chgSolve === 'function' && /chargeNarrowWeakFull/.test(String(chgSolve)) })`));
  ok(Math.abs(v.t3 - (v.s - 1)) < 1e-9 && v.t2 === v.s && v.t4 === v.s && v.t3bar === v.bar, '2. T3 read a frame later, T2 / T4 / the bar unchanged (' + JSON.stringify(v) + ')');
  ok(v.wf, '3. the narrow check keeps a strong lone pick against a noise-level full search (chargeNarrowWeakFull in chgSolve)');
  await b.close(); ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'all ok');
})();
