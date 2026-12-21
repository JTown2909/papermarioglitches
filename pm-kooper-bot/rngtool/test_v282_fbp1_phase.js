/* v282 (console 12-13 10:08, log ChargeTime-v279-2026-12-13_10-16-30, fixtures/console_1213_1008_fbp1.json.gz = its phase 1 capture; seed watch on
 * the clip): the lock eff17da7 was right, but its fits within FB14_TOL all put the coin on q 17 (draws 30 / 54 / 78 ...), while the clip's coin drew
 * on 43 / 67 / 91 ... (q 30, a fit 23.5 under the best, the tolerance 22), and every shine after the Spiny Flip sits on that phase. Phase 1's fits are
 * taken FBP1_FIT_TOL wide (the extra ones wait in FBP1.pre); the first shine after the Spiny Flip splits the waiting states on its phase (fbp1Resplit).
 *   1. the lock; the q 30 fits are built (wide), not split at the Spiny Flip;
 *   2. the shine at 240 re-splits the on-phase states (none of the split ones is on it);
 *   3. the doubt stays over FBP1_GIVEUP to 939 (v282: the model still misses the run's later shines; v287: under it by 939, the coin-phase alternatives).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v282_fbp1_phase.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_1008_fbp1.json.gz'))).toString('utf8'));
const X = { T0L: 444588, tapF: 240.4, hide: 440473, shines: [444588, 452638, 456671, 459088, 462271, 467871, 470271, 471888, 473521], vis: [[434955, 436638], [439317, 440473], [443500, 473754]] };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v282', 'page version v282+');
  const rr = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); return { state: r.state, best: r.best }; }, Object.assign({}, FX.chargeCaptures[0], { prof: 'fbp1' }));
  ok(rr.state === 'locked' && rr.best && rr.best.seed === 'eff17da7', '1. the 10:08 Phase 1 Charge locks eff17da7 (the seed watch)');
  const s = JSON.parse(await E(`(() => { const X = ${JSON.stringify(X)}, rate = FBP1.rate, T0L = X.T0L - X.tapF * rate, map = x => FBP1.t0 + (x - T0L);
    const on19 = S => (S.nc + S.l) % 24 === 19, out = { n: FBP1.states.length, wide: FBP1.states.filter(S => S.wide).length, wide19: FBP1.states.filter(S => S.wide && on19(S)).length, core19: FBP1.states.filter(S => !S.wide && on19(S)).length };
    out.alt = FBP1.states.some(S => S.wide && S.ph[0] === 18 && S.ph[1] === 148 && S.nc === 67);
    FBP1V.taps = X.shines.map(map); FBP1V.vis = X.vis.map(([a, b]) => [map(a), map(b)]); FBP1V.visFrom = null;
    fbp1SpinyInput(map(X.hide)); out.spun19 = FBP1.states.filter(on19).length; out.pre = FBP1.pre.length;
    out.r0 = fbp1Resplit(200); out.r1 = fbp1Resplit(245); out.after19 = FBP1.states.filter(on19).length; out.again = fbp1Resplit(500); out.seq = [];
    for (const h of [300, 500, 700, 939]) { fbp1Advance(h); const W = fbp1Weigh(h); out.seq.push([h, W.list.length, +W.doubt.toFixed(3)]); if (W.list.length && W.list.length < FBP1.states.length) { const K = new Set(W.list); let g = 0; for (const S of FBP1.states) if (!K.has(S)) g += S.w; FBP1.wGone += g; FBP1.states = W.list; } }
    return JSON.stringify(out); })()`));
  console.log('    ', JSON.stringify(s));
  ok(s.core19 === 0 && s.wide19 > 0 && s.alt, '1. no fit within FB14_TOL is on the clip\'s coin phase; the wide fits are (the q 30 state on ph [18, 148] among them)');
  ok(s.spun19 === 0 && s.pre > 0, '1. the Spiny Flip splits the core fits only; the rest wait');
  ok(s.r0 === 0 && s.r1 > 0 && s.after19 > 0 && s.again === 0, '2. no re-split before a shine; the 240 shine re-splits the waiting states on its phase, once');
  ok(s.seq[s.seq.length - 1][2] < 0.5, '3. v287: the doubt is under FBP1_GIVEUP by 939 (v282: over it, no plan; the coin-phase alternatives, test_v287_fbp1_qalt)');
  const src = fs.readFileSync(path.join(__dirname, 'charge_live', 'fb14_live.js'), 'utf8');
  ok(/tol: narrow \? FB14_NTOL : fbp1FitTol\(\)/.test(src), 'fb1Hyps takes Phase 1\'s fits FBP1_FIT_TOL wide (phase 2 keeps FB14_TOL)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
})();
