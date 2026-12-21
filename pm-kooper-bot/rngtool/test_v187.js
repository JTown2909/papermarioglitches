/* v187 (console 11-29 14:00, the first full win: T4's carry lost, a 10 s fresh relock; the backup T7 with no state):
 * (1) a shine onset with fire on the game picture is not the coin on Final Bowser (T3's dodged Fire Breath read as a shine at its height:
 *     the coin ruled out every carried state that drew T4's rays); (2) the T6 narrow lock takes the placement where the proven seed scores
 *     best (fixtures/console_v187_t6.json: a62e5405 scored 5189 unshifted with no runner-up, 4413 at +1, 3670 at -1 with one; v186 kept -1,
 *     the plan's T6 attack Fire Breath 97%, Bowser's a Body Slam / Claw). usage: PAGE=... node test_v187.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_v187_t6.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(); const errs = [];
  let p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v187', 'page version v187+');
  // (1) a fire picture (a 32 x 24 grid, 30% Fire Breath orange) and a plain one
  const sh = JSON.parse(await E(`(() => { const T = window.__tot, i = T.RT().findIndex(s => s.fb14 === 3 && s.fb14role === 'lever'); T.setStep(i);
    const grid = f => { const g = new Uint8ClampedArray(32 * 24 * 4); for (let k = 0; k < 768; k++) { const o = k * 4; if (k < 768 * f) { g[o] = 240; g[o + 1] = 110; g[o + 2] = 30; } else { g[o] = 40; g[o + 1] = 40; g[o + 2] = 60; } g[o + 3] = 255; } return g; };
    const n0 = FB14.taps.length; window.__fbVisTest = () => grid(0.3); T.addShine(performance.now(), true); const n1 = FB14.taps.length;
    window.__fbVisTest = () => grid(0.02); T.addShine(performance.now() + 900, true); const n2 = FB14.taps.length; window.__fbVisTest = null;
    return JSON.stringify({ fire: n1 - n0, plain: n2 - n1, logged: SLOG.filter(e => e.ev === 'shineFire').length }); })()`));
  ok(sh.fire === 0 && sh.logged === 1, 'a shine over fire is dropped (shineFire)');
  ok(sh.plain === 1, 'a shine on a plain picture is the coin');
  await p.close();
  // (2) the T6 lock's placement
  for (const old of [true, false]) { p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    if (old) await p.evaluate(() => { window.__noNarrowBest = true; });
    const r = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fb2: true }); return { state: r.state, seed: r.best && r.best.seed, sc: r.best && r.best.score, shift: r.info && r.info.narrow && r.info.narrow.shift }; }, FX.cap);
    if (old) ok(r.state === 'locked' && r.seed === 'a62e5405' && r.shift === -1, 'the old pick: a62e5405 on the -1 pictures (' + JSON.stringify(r) + ')');
    else ok(r.state === 'locked' && r.seed === 'a62e5405' && r.shift === 0 && r.sc > 5000, 'v187: the same seed on its best pictures, unshifted (' + JSON.stringify(r) + ')');
    await p.close(); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
