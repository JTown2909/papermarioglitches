/* v246 (console 12-05 10:21 T4: planned +2364, 100% wave with a perfect press; the true state, seed exact on the stream from T2, breathed
 * fire only on 2360 and the press landed there). (1) The Strategies panel reading sat ~2.4 frames late (FB14_READX.S 3.4 -> 1.0) and the
 * press bias learned off it starts over (LEVER_STORE.fb14 v246). (2) T4 plans score over a press spread of sd 1.5 or more (fb14PD), so a
 * frame with fire 3-4 frames away is not claimed 100%. (3) A Final Bowser phase 2 full search takes its runner-up off the best one's
 * stream, 64 steps either way (chgFb1Rival, CHG_NEAR_STEPS). usage: node test_v246.js [page] */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v246', 'page version v246');
  const r1 = JSON.parse(await E(`JSON.stringify({ S: fb14ReadX('S'), bar: fb14ReadX('M', 'bar'), K: fb14ReadX('K'), store: LEVER_STORE.fb14, d: fb14ReadX('S') - 3.4 })`));
  ok(r1.S === 1.0 && r1.bar === 2.5 && r1.K === 3.4, '1. the panel reading 2.4 earlier (S ' + r1.S + '), the bar and the box unchanged');
  ok(r1.store === 'tot-fb14press-v246', '1. the learned press bias starts over (' + r1.store + ')');
  const c = 2363.12 + r1.d; ok(c >= 2359.5 && c <= 2361.5, '1. 10:21 T4’s reading 2363.12 is now ' + c.toFixed(2) + ' (the true press 2360 / 2361)');
  const r2 = JSON.parse(await E(`(() => { const sd = P => { const m = P.reduce((a, [d, q]) => a + d * q, 0); return Math.sqrt(P.reduce((a, [d, q]) => a + q * (d - m) ** 2, 0)); };
    const P4 = fb14PD(PRESS_ERR, 4, false), P2 = fb14PD(PRESS_ERR, 2, false), Ps = fb14PD(PRESS_ERR, 4, true);
    const wide = [[-4, 0.1], [-2, 0.2], [0, 0.4], [2, 0.2], [4, 0.1]];
    // the 10:21 T4 true state: wave on 2361 .. 2370, fire on 2360 (and before 2350)
    const wave = f => f >= 2361 && f <= 2370 ? 1 : 0, at = (P, t) => P.reduce((a, [d, q]) => a + q * wave(t + d), 0);
    return JSON.stringify({ sd4: sd(P4), sum: P4.reduce((a, x) => a + x[1], 0), lo: P4[0][0], P2same: P2 === PRESS_ERR, skSame: Ps === PRESS_ERR, wideSame: fb14PD(wide, 4, false) === wide,
      p2364: at(P4, 2364), p2363: at(P4, 2363), p2365: at(P4, 2365), old2364: at(PRESS_ERR, 2364) }); })()`));
  ok(r2.sd4 >= 1.45 && Math.abs(r2.sum - 1) < 1e-9 && r2.lo === -4, '2. T4: a press spread of sd ' + r2.sd4.toFixed(2) + ' over -4 .. +4');
  ok(r2.P2same && r2.skSame && r2.wideSame, '2. T2 / T3, the skip and a wider spread of the runner’s own are unchanged');
  ok(r2.old2364 === 1 && r2.p2364 < 0.995 && r2.p2365 > r2.p2364 && r2.p2363 < r2.p2364, '2. 10:21 T4 (fire on 2360): +2364 ' + (100 * r2.p2364).toFixed(1) + '% (was 100%), +2363 ' + (100 * r2.p2363).toFixed(1) + '%, +2365 ' + (100 * r2.p2365).toFixed(1) + '% (later is safer)');
  const r3 = JSON.parse(await E(`(() => { const a = 0x29b7ee50, T = [{ seed: a, sc: 3800 }, { seed: chgFwd(a, 55), sc: 2400 }, { seed: 0x12345678, sc: 1500 }], r = { fb1: true, top: T };
    const nw = chgLockOk(r, true), rv = chgFb1Rival(T).sc; window.__noFb1Rival = true; const old = chgLockOk(r, true), rvo = chgFb1Rival(T).sc; delete window.__noFb1Rival;
    const far = chgFb1Rival([{ seed: a, sc: 3800 }, { seed: chgFwd(a, 70), sc: 2400 }]).sc;
    return JSON.stringify({ nw, old, rv, rvo, far, steps: CHG_NEAR_STEPS }); })()`));
  ok(r3.steps === 64 && r3.rv === 1500 && r3.rvo === 2400 && r3.nw && !r3.old, '3. fb1: a runner-up 55 steps on the best one’s stream is not a rival (3800 at 2.53x locks; was 1.58x)');
  ok(r3.far === 2400, '3. a seed 70 steps on is still a rival');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
