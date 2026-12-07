/* v256 (12-07 15:39 Ultra Boots run, fp seed watch of gRandSeed): T4's wave hit Mario on a 93% plan (window 2417-2422, press read
 * 2419.42). The seed watch settles it: the page's model is right. Fitting the watch's per-frame RNG steps in the T4 menu gives the aura
 * pattern 1 0 2 1 1 2 0 0 0 0 0 2 2 0 0 0 1 3 0 1 (window-relative); among the log's T1 fresh fits that is the family
 * 21120000021010130110 / ...21100130110, lightning phases [38, 108]. Pushed through the logged inputs (T2 Charge 592, Do Nothing 785,
 * Jelly 1021, T3 Do Nothing 1350, T4 Charge 1857, lag 0) it reaches both true Charge seeds (T2 8b62bab0, T4 dea552ee) with the true
 * T1-T3 outcomes and tracks all 364 watch reads from the T4 Charge to the miss test within a frame. Its T4 outcome by press frame:
 * miss on 2417, 2418, 2420-2422, a HIT on 2419 (v 92) - a 1-frame hole inside the window, where the press landed.
 * The sibling pattern 21111000021010130110 (one aura draw moved from slot 3 to slot 4) misses on 2419 (v 30). The two never differ in a
 * coin shine or a T1-T3 outcome; the page's T1 fit weighted the sibling ~7.6x higher (and the T4 Charge's fit ~2x), so it planned 93%.
 * This test pins that: both variants on the true stream, the true one hits on 2419, the sibling misses. Skipped without the log.
 * usage: node test_v256_t4wave.js [page] */
const { chromium } = require('playwright'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.env.LOG || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/2a6f5405-pm-rng-log-2026-12-07_15-39-40.json';
(async () => {
  if (!fs.existsSync(LOG)) { console.log('skip: no 15:39 log'); console.log('all ok'); return; }
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')); const cap = Lg.chargeCaptures.filter(c => c.stepT === 'Final Bowser T1')[1];
  await p.evaluate(async ({ cap }) => { const T = window.__tot, X = window.__fb14; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1));
    await T.chgReplay(cap, { fb14: true, t0: performance.now() - 5000 }); T.v111.ev(`window.__S0 = FB14.states.map(S => fbClone(S)); 1`); }, { cap });
  const r = JSON.parse(await p.evaluate(() => window.__tot.v111.ev(`(() => { const o = {};
    for (const S0 of window.__S0) { const c = Array.from(S0.c).join(''); if (c !== '21120000021010130110' && c !== '21111000021010130110') continue; if (S0.ph[0] !== 38 || S0.ph[1] !== 108 || o[c]) continue;
      const B = fbClone(S0); B.l = 0; B.shroom = B.shroom == null ? 2 : B.shroom;
      fbInputEv(B, 'cn', 126, 1); fbInputEv(B, 'skip', 404, 1); B.mk = 592; fbInputEv(B, 'chg', 592, 2); fbInputEv(B, 'nothing', 785, 2); fbInputEv(B, 'jelly', 1021, 3); fbInputEv(B, 'nothing', 1350, 3); fbRun(B, 606);
      const a2 = (B.ca.a >>> 0).toString(16); fbRun(B, 1857); B.mk = 1857; fbInputEv(B, 'chg', 1857, 4); const B4 = fbClone(B); fbRun(B4, 1871);
      const R = {}; for (let P = 2417; P <= 2422; P++) { const V = fbClone(B); fbInputEv(V, 'nothing', P, 4); fbRun(V, P + 100); R[P] = V.out[4].atk + (V.out[4].miss ? 'm' : 'h'); }
      o[c] = { a2, a4: (B4.ca.a >>> 0).toString(16), t: [1, 2, 3].map(t => B4.out[t].atk + (B4.out[t].miss ? 'm' : 'h')).join(' '), R }; }
    return JSON.stringify(o); })()`)));
  const T = r['21120000021010130110'], S = r['21111000021010130110'];
  ok(T && S, 'both aura variants are in the T1 fresh fits');
  if (T && S) {
    ok(T.a2 === '8b62bab0' && T.a4 === 'dea552ee' && S.a2 === '8b62bab0' && S.a4 === 'dea552ee', 'both reach the true T2 / T4 Charge seeds');
    ok(T.t === 'clawm firem fireh' && S.t === 'clawm firem fireh', 'both give the true T1-T3 outcomes (claw miss, fire miss, fire hit): ' + T.t);
    ok(T.R[2419] === 'waveh' && ['2417', '2418', '2420', '2421', '2422'].every(k => T.R[k] === 'wavem'), 'the watch-fitted state: the wave hits only on 2419 in 2417-2422 ' + JSON.stringify(T.R));
    ok(Object.values(S.R).every(v => v === 'wavem'), 'its sibling (one aura draw a frame later) misses on every frame of the window ' + JSON.stringify(S.R));
  }
  // v258: a split's score against its fit's best split weighs at FB14_SIG_ALT x FB14_SIG: the sibling's lead over the true split at T1
  // falls from ~7.6x (v257: binomial 2.14 x the rays' 33.4-point lead) to under 3.5x (the binomial and ~1.4x)
  const sh = JSON.parse(await p.evaluate(() => window.__tot.v111.ev(`(() => { const o = {}; for (const S of window.__S0) { const c = Array.from(S.c).join(''); o[c] = (o[c] || 0) + S.w; }
    return JSON.stringify({ T: o['21120000021010130110'] || 0, S: o['21111000021010130110'] || 0 }); })()`)));
  ok(sh.T > 0 && sh.S / sh.T < 3.5 && sh.S / sh.T > 1.5, 'T1 fresh fits: sibling / true weight ' + (sh.S / sh.T).toFixed(2) + ' (v257 7.6)');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
