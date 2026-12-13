/* v274 (README v274): the T1 Charge read scores both frame placements in one stage-1 scan (kernel.c ALT, charge_live.js chgSearch opts.alt).
 * 1. 17:57 / 18:04 (v272): the first placement found nothing and the one-frame re-read locked 5 s later; now the first search locks the
 *    seed the seed watch shows (d0312ce6 / c269d626) on the second placement, one attempt.
 * 2. 16:35 (v270) and 15:43 (v268): the placement as read was right - the same seed, one attempt, the second placement unused; stage 1
 *    against window.__chgNoAlt274 (v273's search) printed (the scan's extra cost).
 * 3. A narrowed read (18:04 T4, carried candidates) does not use it.
 * usage: node test_v274_ub.js   (PAGE=... for another build; slow: ~2 min) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const RUNS = { '17:57': ['6cea5c35-ChargeTime-v272-2026-12-12_17-57-53.json', 'd0312ce6', -1], '18:04': ['2d3665b3-ChargeTime-v272-2026-12-12_18-07-11.json', 'c269d626', -1],
  '16:35': ['6f9a79a4-ChargeTime-v270-2026-12-12_16-35-20.json', 'ee04009c', null], '15:43': ['9ded28f4-ChargeTime-v268-2026-12-12_15-43-31.json', '0ec3706f', null] };
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE) || Object.values(RUNS).some(r => !fs.existsSync(U + r[0]))) { console.log('(skipped: no page or logs)'); process.exit(77); }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const replay = async (Lg, stepT, noAlt) => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(([s, na]) => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); if (na) window.__chgNoAlt274 = true; }, [Lg.settings, !!noAlt]); await p.goto('file://' + PAGE);
    const cap = Lg.chargeCaptures.find(c => c.stepT === stepT);
    const r = await p.evaluate(async ({ cap }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(T.RT().findIndex(x => x.fb14 && x.chg === 'fb1')); ev("CHG.state = 'idle'");
      const t0 = performance.now(), rr = await T.chgReplay(cap, { fb1: true, maxAlts: 2 }), st = rr.info && rr.info.stage || {};
      return { state: rr.state, seed: rr.best && rr.best.seed, ms: Math.round(performance.now() - t0), att: (rr.attempts || []).map(a => [a.shift, a.locked]), alt: rr.info && rr.info.altPlacement, s1: st.stage1, at: st.alt || null }; }, { cap });
    await p.close(); return r; };
  for (const [name, [f, seed, sh]] of Object.entries(RUNS)) { const Lg = JSON.parse(fs.readFileSync(U + f, 'utf8')), r = await replay(Lg, 'Final Bowser T1');
    if (sh != null) ok(r.state === 'locked' && r.seed === seed && r.att.length === 1 && r.att[0][1] && r.alt === sh, '1. ' + name + ' T1: ' + r.seed + ' on the first search, second placement (shift ' + r.alt + '), ' + r.ms + ' ms (stage 1 ' + r.s1 + ' ms; ' + JSON.stringify(r.at) + ')');
    else { const o = await replay(Lg, 'Final Bowser T1', true);
      ok(r.state === 'locked' && r.seed === seed && r.att.length === 1 && r.att[0][0] === 0 && r.alt == null && o.seed === seed, '2. ' + name + ' T1: ' + r.seed + ' as placed, ' + r.ms + ' ms (stage 1 ' + r.s1 + ' ms) against v273\'s ' + o.ms + ' ms (stage 1 ' + o.s1 + ' ms)'); } }
  { const Lg = JSON.parse(fs.readFileSync(U + RUNS['18:04'][0], 'utf8')), r = await replay(Lg, 'Final Bowser T4'), o = await replay(Lg, 'Final Bowser T4', true);
    ok(r.state === o.state && r.seed === o.seed && r.seed === '92017ec5' && r.alt == null, '3. 18:04 T4 (narrowed): ' + r.seed + ' both ways, no second placement (' + r.ms + ' / ' + o.ms + ' ms)'); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
