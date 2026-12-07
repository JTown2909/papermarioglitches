/* Setup check (charge_live/setup_check.js): the per-setup Charge brightness gain (learned from locked reads, used only once 5+ agree),
 * the capture check's report, and the live warning on late frames.
 * usage: node test_setup_check.js [page] */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + PAGE); await p.waitForTimeout(300);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  // 1. one read's gain
  const g1 = JSON.parse(await ev(`JSON.stringify(scReadGain(CHG_BRIGHT, CHG_BRIGHT.map((v, i) => [i + 3, v * 1.05])))`));
  ok(Math.abs(g1 - 1.05) < 1e-6, 'a read 5% bright gives gain 1.05 (' + g1 + ')');
  ok(JSON.parse(await ev(`JSON.stringify(scReadGain(CHG_BRIGHT, [[10, 50], [11, 50]]))`)) === null, 'too few plateau frames: no gain');
  // 2. learning: not used before 5 reads, used after, scaled curve, bounded
  const r2 = JSON.parse(await ev(`(() => { scResetGain(); const pl = CHG_BRIGHT.map((v, i) => [i + 3, v * 1.06]), out = [];
    for (let k = 0; k < 5; k++) { scLearnLock('hw', pl, false); out.push(scGain('hw').use); }
    const B = scBrightAdj(CHG_BRIGHT, 'hw'); return JSON.stringify({ out, ratio: B[10] / CHG_BRIGHT[10], other: scBrightAdj(CHG_BRIGHT, 'jr') === CHG_BRIGHT }); })()`));
  ok(JSON.stringify(r2.out) === '[false,false,false,false,true]', 'used only from the 5th agreeing read (' + JSON.stringify(r2.out) + ')');
  ok(Math.abs(r2.ratio - 1.06) < 1e-6 && r2.other, 'the hw curve scaled by 1.06, other profiles untouched');
  const r3 = JSON.parse(await ev(`(() => { scResetGain(); const pl = g => CHG_BRIGHT.map((v, i) => [i + 3, v * g]);
    [0.95, 1.08, 0.99, 1.1, 0.93, 1.06].forEach(g => scLearnLock('hw', pl(g), false)); const a = scGain('hw');
    scResetGain(); scLearnLock('hw', pl(1.05), true); return JSON.stringify({ use: a.use, sd: a.sd, moved: scGain('hw').n }); })()`));
  ok(!r3.use && r3.sd > 0.03, 'reads that disagree are not used (sd ' + r3.sd.toFixed(3) + ')');
  ok(r3.moved === 0, 'a lock on a shifted / banned / stream placement teaches nothing');
  const r4 = JSON.parse(await ev(`(() => { scResetGain(); const pl = CHG_BRIGHT.map((v, i) => [i + 3, v * 1.005]); for (let k = 0; k < 6; k++) scLearnLock('hw', pl, false); return JSON.stringify(scGain('hw')); })()`));
  ok(!r4.use, 'a gain within 2% of 1 is left alone');
  // 3. the report
  const r5 = JSON.parse(await ev(`(() => { scResetGain(); const pl = CHG_BRIGHT_NBHW.map((v, i) => [i + 3, v * 1.07]); for (let k = 0; k < 6; k++) scLearnLock('nbhw', pl, false);
    const r = scCheck(); scShow(r, true); return JSON.stringify({ worst: r.worst, ks: r.items.map(i => i.k + ':' + i.st), txt: document.getElementById('sc-out').textContent, log: SLOG.filter(e => e.ev === 'setupCheck').length }); })()`));
  ok(r5.ks.includes('capture:warn') && r5.ks.includes('bright:warn') && /7% brighter/.test(r5.txt), 'report: not watching, and 7% brighter Charge burst (' + r5.ks.join(' ') + ')');
  ok(r5.log >= 1, 'logged as setupCheck');
  // 4. the live warning: late frames for 6 s, then good ones
  const r6 = JSON.parse(await ev(`(() => { V.stream = { getVideoTracks: () => [] }; V.fstat = { gaps: [] }; const sh = [];
    for (let k = 0; k < 4; k++) { for (let i = 0; i < 40; i++) V.fstat.gaps.push(25); scPoll(); sh.push(!document.getElementById('sc-warn').hidden); }
    for (let k = 0; k < 3; k++) { for (let i = 0; i < 60; i++) V.fstat.gaps.push(16.7); SC.win = SC.win.map(w => [w[0] - 3000, w[1]]); for (let i = 0; i < 60; i++) {} scPoll(); sh.push(!document.getElementById('sc-warn').hidden); }
    V.stream = null; return JSON.stringify({ sh, log: SLOG.filter(e => e.ev === 'frameGapWarn').map(e => e.on) }); })()`));
  ok(JSON.stringify(r6.sh.slice(0, 4)) === '[false,false,true,true]', 'warning after 3 late polls (' + JSON.stringify(r6.sh) + ')');
  ok(r6.sh[r6.sh.length - 1] === false && JSON.stringify(r6.log) === '[true,false]', 'cleared when frames are back on time, both logged');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
