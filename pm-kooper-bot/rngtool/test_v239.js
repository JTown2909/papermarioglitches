/* v239 (console 2026-12-04 17:27 / 17:33):
 * 1. the final Power Bounce's beeps take the runner's learned press correction ('fb2pb'): it starts from the five bounce presses since
 *    v225 (mean 0.87 early -> about +0.48 frame) and a bounce press on the beeps goes into its record net of the correction shown;
 * 2. T1's shift -1 re-read (17:27: 6.6 s, the lock after Cloud Nine) scores its best-ranked candidates first and stops on a clear lock:
 *    the kept capture locks the same seed (404d80e8) with the early stop taken.
 * usage: node test_v239.js [PAGE] [LOG] (the 17:27 log; part 2 skipped without it) */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/9cdc1089-pm-rng-log-2026-12-04_17-29-54.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE); return p; };
  let p = await page();
  ok(await p.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v239', 'page version v239+');
  // 1
  const r1 = await p.evaluate(() => window.__tot.v111.ev(`(() => {
    const b0 = leverBias('fb2pb'), pb = fb2PbBias();
    const now = performance.now(), rate = 33.43, P = { tLast: now - 500 * rate, rate, target: 520, bias: b0, w: { start: 519, end: 521 }, tab: [1, 1, 1], first: 519, prof: 'fb2' };
    const tObs = P.tLast + num('vlag') + (520.3 + VAN.B() + num('pfix')) * rate;     // a press read 0.3 frame late against the target
    V.closeUnc = null; fb2PbPress(P, tObs, { b8: false });
    return { b0, pb, rec: JSON.parse(localStorage.getItem('tot-lever-fb2pb-v239') || 'null') }; })()`));
  ok(r1.b0 > 0.4 && r1.b0 < 0.55 && Math.abs(r1.pb - r1.b0) < 1e-9, '1. the bounce correction starts at +' + r1.b0.toFixed(2) + ' frame (the runner pressed 0.87 early on the last five)');
  ok(r1.rec && r1.rec.length === 6 && Math.abs(r1.rec[5] - (0.3 - r1.b0)) < 0.02, '1. the bounce press goes into its own record net of the correction (' + JSON.stringify(r1.rec) + ')');
  await p.close();
  // 2
  if (!fs.existsSync(LOG)) console.log('skip part 2: the 17:27 log is not on this machine');
  else {
    const cap = JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures[0];
    p = await page();
    const r2 = await p.evaluate(async cap => { const T = window.__tot, ev = T.v111.ev;
      const e = document.getElementById('s-boots'); e.value = 'ultra'; e.dispatchEvent(new Event('change'));
      T.setStep(T.RT().findIndex(s => s.fb14 && s.chg === 'fb1')); ev("CHG.state = 'idle'"); window.__fb1EarlyLog = [];
      const rr = await T.chgReplay(cap, { fb1: true });
      return { state: rr.state, seed: rr.best && rr.best.seed, shift: rr.info.shift, early: window.__fb1EarlyLog, stage: rr.info.stage }; }, cap);
    ok(r2.state === 'locked' && r2.seed === '404d80e8' && r2.shift === -1, '2. the 17:27 T1 capture locks 404d80e8 on the shift -1 re-read (' + r2.state + ' ' + r2.seed + ')');
    ok(r2.early.length >= 1 && r2.early[r2.early.length - 1].stop === true && r2.early[r2.early.length - 1].seed === '404d80e8', '2. its stage 2 stopped after the first batch (' + JSON.stringify(r2.early) + ', stage ' + JSON.stringify(r2.stage) + ')');
    await p.close();
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
