/* v257 (console 2026-12-07 16:01, Normal Boots Goombario phase 2 with the fp seed watch (gRandSeed) on screen; the seeds read off the
 * video, every frame, scratchpad nbgp2/seedtrack.py):
 * 1. the fb2 clock anchors on the bar hide that armed the trigger: the four 16:01 presses (T2 / T3 box A, T4 Headbonk, T7 Do Nothing),
 *    true frames from the seeds and the input display, read within 1.2 frames (they read 2.8-4.1 early on the trigger alone);
 *    no bar hide, or a gap off 9-21 frames: the trigger as before;
 * 2. the item turns (T5 Repel Gel / T6 Jelly) plan no Do Nothing frame before the item's A + 110 / + 165 (Goombario's menu);
 * 3. the phase 1 holding step moves to phase 2 T2 on a Super Charge read 2 hides after the break (1 hide: phase 1's T1 Charge);
 * 5. T6 with the wave still to come (Settings "Bowser's wave" on T6) plans the wave itself; none good enough: "no Star Shield";
 * 6. Bowser's vars chain from T7 (deviations carried); a Super Charge on the bounce step is an extra T8-type turn (read kept);
 * 4. the true seeds at T7: Bowser's AI on the true press (confirm + 256.5, AI + 13) is the Star Rod (what the video shows), and on the
 *    planned frame (253) a Lightning Blast - the goal ("no Star Shield") was on the planned frame; the press was 3.5 frames late.
 * usage: node test_v257_nbg.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const R = require('./pmrng_core.js'), NBG = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const nbgSetup = `(() => { for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); } })()`;
(async () => {
  // 4 (node, no page)
  const v7 = NBG.vars(7, null, 0);
  const aTrue = R.fbnbAi(0x68049d42, v7), aPlan = R.fbnbAi(0xf31f021f, v7);
  ok(aTrue.atk === 'starrod' && aPlan.atk === 'lightning', '4. T7: the true AI frame gives ' + aTrue.atk + ', the planned one ' + aPlan.atk);
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v255', 'page version v255+');
  await ev(nbgSetup); await ev(`setStep(RT().findIndex(s => s.nbg === 7))`);
  // 1: [gap trigger - bar hide (frames), the page's v255 read, the true frame]
  const rate = 33.37, C = [[15.43, 247.31, 251.2], [15.28, 232.36, 235.2], [15.97, 141.63, 145.75], [16.36, 253.81, 256.75]];
  const r1 = JSON.parse(await ev(`(() => { FB2.rate = ${rate}; const out = []; for (const [g, c] of ${JSON.stringify(C)}) { CHG.trig = { t: 100000, hideT: 100000 - g * ${rate} }; const d = fb2D0(); out.push([+d.toFixed(2), +(c + d).toFixed(2)]); }
    CHG.trig = { t: 100000, hideT: null }; const none = fb2D0(); CHG.trig = { t: 100000, hideT: 100000 - 30 * ${rate} }; const far = fb2D0();
    CHG.trig = { t: 100000, hideT: 100000 - 15.5 * ${rate} }; const pic = fb2Pic(100000), pt = fb2PressT(pic + 20) - fb2PressT(pic);
    return JSON.stringify({ out, none, far, pic: +pic.toFixed(2), pt: +pt.toFixed(1) }); })()`));
  const res = r1.out.map(([d, c], i) => +(c - C[i][2]).toFixed(2));
  ok(res.every(x => Math.abs(x) <= 1.2), '1. the four presses read on the bar-hide anchor within 1.2 frames of the truth: ' + JSON.stringify(res) + ' (offsets ' + JSON.stringify(r1.out.map(x => x[0])) + ')');
  ok(r1.none === 0 && r1.far === 0, '1. no bar hide / a 30-frame gap: no offset (' + r1.none + ', ' + r1.far + ')');
  ok(Math.abs(r1.pic - (16 + 15.5 - 12.3)) < 0.01 && Math.abs(r1.pt - 20 * rate) < 0.5, '1. the trigger picture is frame ' + r1.pic + ', the beeps on the same clock (' + r1.pt + ' ms for 20 frames)');
  { const ub = await ev(`(() => { const j = routeStep; setStep(0); CHG.trig = { t: 100000, hideT: 100000 - 15.5 * ${rate} }; const d = fb2D0(); setStep(j); return d; })()`);
    ok(ub === 1, '1. off the Normal Boots Goombario route (Ultra Boots T6 / T7): v258\'s fixed FB2_UB_D0, not the bar-hide anchor (' + ub + ')'); }
  // 6: Bowser's vars chained from T7 (the 16:01 T7 Star Rod, T8 wave) and an extra Super Charge turn on the bounce step
  const r6 = JSON.parse(await ev(`(() => { const L = RT(), j7 = L.findIndex(s => s.nbg === 7), j8 = L.findIndex(s => s.nbg === 8), j9 = L.findIndex(s => s.nbg === 9);
    FB2N = { vc: null, extra: 0 }; setStep(j7); fb2NbgChain(L[j7], { starrod: 0.6, lightning: 0.4 }); setStep(j8); const v8 = fb2NbgVars(L[j8], true, true);
    fb2NbgChain(L[j8], { wave: 0.7, fire: 0.3 }); const v9 = fb2NbgVars(L[j8], true, true);
    setStep(j9); CHG.state = 'capture'; fb2TrigHook(); const after = { step: routeStep === j8, extra: FB2N.extra, keep: FB2.keepRead, state: CHG.state };
    return JSON.stringify({ v8, v9, after, prof: chgProfNow() && chgProfNow().id, j9prof: (setStep(j9), chgProfNow() && chgProfNow().id) }); })()`));
  ok(r6.v8.enchanted === true && r6.v8.turn === 7 && r6.v9.sinceShock === 0 && r6.v9.turn === 8, '6. T8 on T7\'s Star Rod (enchanted), the next turn on T8\'s wave (counter 0): ' + JSON.stringify([r6.v8, r6.v9]));
  ok(r6.after.step && r6.after.extra === 1 && r6.after.state === 'capture' && r6.j9prof === 'fb2', '6. a Super Charge on the bounce step runs T8\'s step again with its read kept (' + JSON.stringify(r6.after) + ', bounce step reads: ' + r6.j9prof + ')');
  // 2
  const r2 = JSON.parse(await ev(`(() => { const L = RT(), out = {}; for (const n of [5, 6]) { const j = L.findIndex(s => s.nbg === n); setStep(j); FB2.nbgJ = 463.2; out[n] = fb2ItemKMin(); } return JSON.stringify(out); })()`));
  ok(r2[5] === 574 && r2[6] === 629, '2. the first Do Nothing frame: Repel Gel A 463.2 -> ' + r2[5] + ', Jelly -> ' + r2[6]);
  // 5: T6's goal with the wave still to come
  const r5 = JSON.parse(await ev(`(() => { const L = RT(), j = L.findIndex(s => s.nbg === 6), el = document.getElementById('s-nbgwave'); setStep(j); const z = RT()[j], out = [];
    for (const v of ['6', '0', '5']) { el.value = v; FB2.nbgWaveOff = false; out.push(fb2NbgGoalKey(z)); } el.value = '6'; FB2.nbgWaveOff = true; out.push(fb2NbgGoalKey(z)); FB2.nbgWaveOff = false;
    return JSON.stringify({ out, wave: fb2NbgGoal(z, 'wave'), fire: fb2NbgGoal(z, 'fire'), txt: fb2NbgTxt(z).goal }); })()`));
  ok(JSON.stringify(r5.out) === '["wave6","noshield","noshield","noshield"]' && r5.wave && !r5.fire && /wave/.test(r5.txt), '5. T6 plans the wave when it is still to come (' + JSON.stringify(r5) + ')');
  // 3
  const r3 = JSON.parse(await ev(`(() => { const L = RT(), j1 = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2), out = [];
    for (const n of [1, 2]) { setStep(j1); if (typeof fbnbReset === 'function') { fbnbReset(); CHG.trig = null; } Object.assign(FBNB, { last: 1, hides: n, gapAt: 2, p1At: 1 });     /* v262: a fresh count (the burst right after the hide) */ const r = fbnbHold(0.89); out.push([r, routeStep === j2]); }
    return JSON.stringify({ out, msg: (setStep(j1), Object.assign(FBNB, { last: 1, hides: 0, gapAt: 2, p1At: 1 }), fbnbMsg(), st.msg) }); })()`));
  ok(r3.out[0][0] === 'p1' && !r3.out[0][1] && r3.out[1][0] === 'p2' && r3.out[1][1], '3. 1 hide after the break: phase 1; 2 hides: phase 2 T2 (' + JSON.stringify(r3.out) + ')');
  ok(/no need to step/.test(r3.msg || ''), '3. the holding step says so: ' + r3.msg);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
