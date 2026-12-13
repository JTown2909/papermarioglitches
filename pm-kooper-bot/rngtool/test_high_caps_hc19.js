/* High Caps v19: the countdown drawn when the beeps are heard (14:26 console video: the dots lit 101-110 ms and PRESS A ~110 ms
 * before the beeps). 1. the audio lag from the beeps' audio clock; 2. the heard schedule; 3. the built page with a 100 ms output lag.
 * usage: node test_high_caps_hc19.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const C = require(path.join(H, 'high_caps/hc_count.js'));
// ---- 1. the lag
ok(C.audioLagFrom({ state: 'running', cur: 10.2, now: 9000, off: 1.2, ts: { contextTime: 10.1, performanceTime: 9010 } }) === 110, '1. output timestamp: context 10.1 s heard at page 9010 ms, beeps scheduled at context = page / 1000 + 1.2: heard 110 ms after their page time');
ok(C.audioLagFrom({ state: 'running', out: 0.085, base: 0.01, ts: { contextTime: 0, performanceTime: 0 } }) === 95, '1. no timestamp yet: outputLatency + baseLatency (95 ms)');
ok(C.audioLagFrom({ state: 'suspended', out: 0.1 }) === null && C.audioLagFrom(null) === null, '1. no running audio: no lag (the beeps do not play either)');
ok(C.audioLagFrom({ state: 'running', out: 2 }) === 400, '1. clamped to 400 ms');
// ---- 2. the heard schedule: the 14:26 series (tPress 301909 ms, 3 beeps, 500 ms) with the video's lag
{ const S = { tPress: 301909, n: 3, g: 500, lag: 108 }, h = C.heardState(S, 301000), s0 = C.countState(S, 301000);
  ok(JSON.stringify(h.beats) === JSON.stringify([301017, 301517, 302017]) && JSON.stringify(s0.beats) === JSON.stringify([300909, 301409, 301909]), '2. the dots and PRESS A move by the lag; the beeps\' own schedule is unchanged');
  // the video (offset page = video + 293.084 s from the countdown's own PRESS A frame): beeps heard 7.936 / 8.434 / ~8.93 s, v18 dots 7.833 / 8.333 / 8.825
  const vid = [7.936, 8.434, 8.93].map(v => v * 1000 + 293084), v18 = s0.beats.map((b, i) => b - vid[i]), v19 = h.beats.map((b, i) => b - vid[i]);
  ok(v18.every(d => d < -90) && v19.every(d => Math.abs(d) <= 15), '2. against the beeps heard on the video: v18 ' + v18.map(Math.round).join(' / ') + ' ms, v19 ' + v19.map(Math.round).join(' / ') + ' ms'); }
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const P = window.__hcPage, real = typeof P.audioClock === 'function' ? P.audioClock() : 'missing';
    P.audioClock = () => ({ state: 'running', out: 0.1, base: 0, ts: null });     // a 100 ms output lag
    try { localStorage.setItem('hc-countoff', '0'); } catch (e) {}     // (v21's countdown offset off: the browser's lag alone)
    await new Promise(r => setTimeout(r, 700));
    const t = performance.now() + 2000; P.playBeeps(t); await new Promise(r => setTimeout(r, 300));
    const S = window.__hcBeepSeries, big = +document.getElementById('hc-count-big').textContent, want = (t + 100 - performance.now()) / 1000;
    const ev = window.__tot.v106.SLOG.filter(e => e.ev === 'hcCount').pop();
    return { real: real === null || typeof real === 'object', lag: S && S.lag, big, want, ev, ver: document.getElementById('ver').textContent }; });
  ok(r.real, '3. __hcPage.audioClock reads the engine\'s audio context (null until the beeps\' audio starts)');
  ok(r.lag === 100 && Math.abs(r.big - r.want) < 0.15 && r.ev && r.ev.lag === 100, '3. a series is drawn 100 ms later than scheduled with a 100 ms output lag (' + r.big + ' s shown, ' + r.want.toFixed(2) + ' s to the heard press; hcCount lag ' + (r.ev && r.ev.lag) + ')');
  ok(/^v(19|[2-9][0-9])(\.\d+)?$/.test(r.ver), '3. header ' + r.ver);
  ok(!errs.length, '3. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
