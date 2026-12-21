/* v240 (the runner's T6 Close Calls: plans 70%, 47% came off over 74 Ultra Boots T6 presses): T6's Do Nothing plans spread the press
 * over the runner's own Do Nothing presses (leverList('fb14'), after the learned correction) instead of PRESS_ERR's +-1 frame.
 * 1. a fresh page (no presses) keeps the prior spread (v338: psPD since v255, was PRESS_ERR); 8 presses with a 1.2-frame spread give a -4..+4 spread of sd ~1.2;
 * 2. the 17:29 T6 capture (log 9cdc1089, capture 3): the plan's odds with that spread are lower than with +-1 (the old 78%) and the
 *    plan logs the spread it used. Skipped without the log.
 * usage: node test_v240.js [PAGE] [LOG] */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/9cdc1089-pm-rng-log-2026-12-04_17-29-54.json';
const WIDE = [1.4, -1.1, 0.2, -1.6, 0.9, 1.5, -0.4, -0.9];     // sd ~1.1 around a mean near 0
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async L => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(L => { localStorage.clear(); if (L) localStorage.setItem('tot-fb14press-v246', JSON.stringify(L)); }     /* v338: the Final Bowser store since v246 */, L || null); await p.goto('file://' + PAGE); return p; };
  let p = await page();
  ok(await p.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v240', 'page version v240+');
  // v338: since v255 (press_spread.js) a fresh page plans on the spread learned from the runner's presses (psPD: sd 0.96), not PRESS_ERR
  const f0 = await p.evaluate(() => window.__tot.v111.ev('JSON.stringify(fb2PressErr()) === JSON.stringify(psPD()) && JSON.stringify(psPD()) !== JSON.stringify(PRESS_ERR)'));
  ok(f0, '1. a fresh page plans T6 on the learned prior spread (psPD, v255; v240: PRESS_ERR)');
  await p.close();
  p = await page(WIDE);
  const f1 = await p.evaluate(() => window.__tot.v111.ev('(() => { const PE = fb2PressErr(); return { n: PE.length, sd: fb2PressSd(PE), sum: PE.reduce((a, x) => a + x[1], 0) }; })()'));
  ok(f1.n === 9 && f1.sd > 0.95 && f1.sd < 1.35 && Math.abs(f1.sd - 0.96) > 0.03 && Math.abs(f1.sum - 1) < 1e-9,     /* v338: and not the 0.96 prior (the v93 store it read is gone since v246) */ '1. 8 presses spread 1.1 frames: -4..+4, sd ' + f1.sd.toFixed(2));
  await p.close();
  if (!fs.existsSync(LOG)) console.log('skip part 2: the 17:29 log is not on this machine');
  else {
    const cap = JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures[3];
    const plan = async L => { const q = await page(L); const r = await q.evaluate(async cap => { const T = window.__tot, ev = T.v111.ev;
      const e = document.getElementById('s-boots'); e.value = 'ultra'; e.dispatchEvent(new Event('change'));
      T.setStep(T.RT().findIndex(s => s.turn === 'fb2_k')); ev('FB2HP5 = { v: 3, d: 3, run: 15, vT: performance.now() + 1 };'); ev("CHG.state = 'idle'");
      const rr = await T.chgReplay(cap, { fb2: true }); if (rr.state !== 'locked') return { state: rr.state };
      const pl = window.__fb2.planPAt(138); return { state: rr.state, seed: rr.best && rr.best.seed, k: pl.k, p: pl.p, pp: pl.pp, sd: pl.sd, none: pl.none }; }, cap); await q.close(); return r; };
    const a = await plan(null), w = await plan(WIDE);
    ok(a.state === 'locked' && w.state === 'locked' && a.seed === 'f6898b41' && w.seed === a.seed, '2. the 17:29 T6 capture locks f6898b41 (' + a.seed + ' / ' + w.seed + ')');
    ok(a.k != null && w.k != null && w.p < a.p - 0.03, '2. its plan on the runner\'s spread is honest: ' + Math.round(100 * w.p) + '% on ' + w.k + ' (sd ' + w.sd + ') against ' + Math.round(100 * a.p) + '% on ' + a.k + ' with +-1 (sd ' + a.sd + ')');
    ok(w.pp <= 1 && w.p <= w.pp + 1e-9, '2. the realistic odds stay under the perfect-press odds (' + w.p.toFixed(3) + ' <= ' + w.pp.toFixed(3) + ')');
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
