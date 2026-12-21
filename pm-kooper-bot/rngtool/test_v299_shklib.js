/* v299: the Shaking text library as a ChargeTime category option (shake_map/library, inlined by build_page.py).
 * 1. Nothing of it runs, parses or decodes before the option is chosen: #shklib empty, no GIF <img>, no JSON.parse of its data;
 *    and the page's main-thread time with and without the library bundle (a SHK_LIB=0 build of the same tree, NOLIB_OUT) is the same.
 * 2. Measured with and without it (medians of RUNS loads each, alternating): load to interactive (navigation timing), the long tasks of
 *    the first 10 s, the main thread's task time at 10 s (CDP), the JS heap after a GC, and the steady-state cost of each capture frame
 *    (a synthetic capture: Chrome's fake camera, passed off as the OBS camera) while Any% (No ACE) runs.
 * 3. Choosing the library mid-capture stops the watching as All Cards does (no stall banner, no frame errors), hides every panel and the
 *    route, shows the library ("Real clips: X of 43 mandatory" and a REAL CLIP / STAND-IN badge per card, as library_data.json says; v300;
 *    v301: Koopa Koot's favours are one card with its lines in a list, the count says so); back to Any% (No ACE), the camera watches
 *    again and the panels, the route column and the route step are as before. High Caps (no bundle) has no such option.
 * usage: node test_v299_shklib.js   (TOT_OUT: the build with the library; NOLIB_OUT: a SHK_LIB=0 build of the same tree, built by the test itself when not given (v338); RUNS, default 4) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const SP = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad';
const D = process.env.TOT_OUT || path.join(SP, 'timeout_timer');
// v338: the baseline is built here, from this tree (SHK_LIB=0, into a fresh folder) unless NOLIB_OUT names one: v299-v337 compared against
// whatever build was left in scratchpad/shk_nolib (one from 12-15), so a later page's changes outside the library read as the library's cost
const DN = process.env.NOLIB_OUT || (() => { const o = fs.mkdtempSync(path.join(require('os').tmpdir(), 'shk_nolib_'));
  require('child_process').execFileSync('python3', ['build_page.py'], { cwd: __dirname, env: Object.assign({}, process.env, { SHK_LIB: '0', TOT_OUT: o }), stdio: 'ignore' });
  process.on('exit', () => { try { fs.rmSync(o, { recursive: true, force: true }); } catch (e) {} }); return o; })();
const PAGE = path.join(D, 'timeout_timer_standalone.html'), NOLIB = path.join(DN, 'timeout_timer_standalone.html'), HC = path.join(D, 'high_caps_standalone.html');
const RUNS = +(process.env.RUNS || 4);
// v300: real clips (animated WebP) replace stand-ins; the expected counts come from the data
const LIBD = JSON.parse(fs.readFileSync(path.join(__dirname, 'shake_map', 'library', 'library_data.json'), 'utf8')).entries;
const NREAL = LIBD.filter(e => e.clip === 'real').length, NREALM = LIBD.filter(e => e.clip === 'real' && e.verdict === 'mandatory').length;
const NMAND = LIBD.filter(e => e.verdict === 'mandatory').length;
// v301: lines with "group" (Koopa Koot's favours) are one card each group; the group's clip is its own
const LIBG = JSON.parse(fs.readFileSync(path.join(__dirname, 'shake_map', 'library', 'library_data.json'), 'utf8')).groups || {};
const INGRP = e => e.group && LIBG[e.group], GKEYS = Object.keys(LIBG).filter(k => LIBD.some(e => e.group === k));
const NCARD = LIBD.filter(e => !INGRP(e)).length + GKEYS.length, NLINES = LIBD.length;
const NREALC = LIBD.filter(e => !INGRP(e) && e.clip === 'real').length + GKEYS.filter(k => LIBG[k].clip === 'real').length;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const r1 = x => Math.round(x * 10) / 10;
const ARGS = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'];
// before the page: long tasks, the JSON.parse sizes, and the fake camera passed off as the OBS Virtual Camera
const INIT = () => {
  try { localStorage.clear(); localStorage.setItem('tot-camauto', '0'); } catch (e) {}
  window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  window.__jp = []; const P = JSON.parse; JSON.parse = function (s) { if (typeof s === 'string' && s.length > 100000) window.__jp.push([Math.round(performance.now()), s.length]); return P.apply(this, arguments); };
  const md = navigator.mediaDevices, gum = md.getUserMedia.bind(md), en = md.enumerateDevices.bind(md);
  md.getUserMedia = async c => { const s = await gum({ video: { width: 1280, height: 720, frameRate: 30 } }); try { Object.defineProperty(s.getVideoTracks()[0], 'label', { value: 'OBS Virtual Camera (test)' }); } catch (e) {} return s; };
  md.enumerateDevices = async () => (await en()).map(d => d.kind === 'videoinput' ? { kind: d.kind, deviceId: d.deviceId || 'fake', groupId: d.groupId, label: 'OBS Virtual Camera (test)', toJSON() { return this; } } : d);
};
async function open(br, file, vp) {
  const ctx = await br.newContext({ permissions: ['camera'], viewport: vp || { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(INIT); const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  await p.goto('file://' + file); return { ctx, p, errs, cdp, ev: s => p.evaluate(x => window.__tot.v111.ev(x), s) };
}
const metrics = async cdp => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
async function loadRun(br, file) {
  const o = await open(br, file); await o.p.waitForTimeout(10000);
  const nav = await o.p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { di: n.domInteractive, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, lt: window.__lt, jp: window.__jp,
    lib: (document.getElementById('shklib') || {}).childElementCount || 0, gifs: [...document.images].filter(i => /^data:image\/(gif|webp)/.test(i.src)).length }; });
  const m1 = await metrics(o.cdp); await o.cdp.send('HeapProfiler.enable'); await o.cdp.send('HeapProfiler.collectGarbage'); const m2 = await metrics(o.cdp);
  await o.ctx.close();
  return { di: nav.di, dcl: nav.dcl, load: nav.load, ltN: nav.lt.filter(x => x[0] < 10000).length, ltMs: nav.lt.filter(x => x[0] < 10000).reduce((a, x) => a + x[1], 0),
    ltMax: Math.max(0, ...nav.lt.filter(x => x[0] < 10000).map(x => x[1])), task: m1.TaskDuration * 1000, script: m1.ScriptDuration * 1000, layout: m1.LayoutDuration * 1000,
    heap: m2.JSHeapUsedSize / 1048576, jp: nav.jp, lib: nav.lib, gifs: nav.gifs, errs: o.errs };
}
// the steady-state capture cost: Any% (No ACE), the fake camera watched for 8 s after 3 s to settle; each onFrame call timed
async function frameRun(br, file) {
  const o = await open(br, file); await o.p.waitForTimeout(1500);
  await o.ev(`(() => { const f0 = onFrame; window.__fc = { n: 0, ms: 0, on: false }; onFrame = function () { const t = performance.now(); try { return f0.apply(this, arguments); } finally { const F = window.__fc; if (F.on) { F.n++; F.ms += performance.now() - t; } } }; return 1; })()`);
  await o.p.click('#cam-start'); await o.p.waitForTimeout(3000);
  const a = await metrics(o.cdp); await o.p.evaluate(() => { window.__fc.on = true; }); await o.p.waitForTimeout(8000);
  const F = await o.p.evaluate(() => Object.assign({}, window.__fc)), b = await metrics(o.cdp), on = await o.ev('V.camOn');
  await o.ctx.close();
  return { on, n: F.n, perFrame: F.ms / Math.max(1, F.n), taskPerS: (b.TaskDuration - a.TaskDuration) * 1000 / ((b.Timestamp - a.Timestamp) || 8), errs: o.errs };
}
(async () => {
  for (const f of [PAGE, NOLIB, HC]) if (!fs.existsSync(f)) { console.log('FAIL missing build ' + f + ' (TOT_OUT / NOLIB_OUT)'); process.exit(1); }
  const size = f => fs.statSync(f).size, art = path.join(D, 'timeout_timer.html');
  console.log('sizes: standalone ' + size(PAGE) + ' (no library ' + size(NOLIB) + ', +' + (size(PAGE) - size(NOLIB)) + '), artifact ' + size(art) + (fs.existsSync(path.join(DN, 'timeout_timer.html')) ? ' (no library ' + size(path.join(DN, 'timeout_timer.html')) + ')' : ''));
  ok(size(art) < 16e6 && size(PAGE) < 16e6, 'the artifact build and the standalone are under 16 MB (' + (size(art) / 1e6).toFixed(2) + ' / ' + (size(PAGE) / 1e6).toFixed(2) + ' MB)');
  const br = await chromium.launch({ args: ARGS });
  // ---- 1 + 2: load, long tasks, main-thread time, heap (alternating builds)
  await loadRun(br, PAGE); await loadRun(br, NOLIB);     // warm-up (a cold browser's first page is slow), not counted
  const L = { lib: [], nolib: [] };
  for (let i = 0; i < RUNS; i++) for (const [k, f] of (i % 2 ? [['nolib', NOLIB], ['lib', PAGE]] : [['lib', PAGE], ['nolib', NOLIB]])) L[k].push(await loadRun(br, f));
  const S = {}; for (const k of ['lib', 'nolib']) { const R = L[k]; S[k] = {}; for (const m of ['di', 'dcl', 'load', 'ltN', 'ltMs', 'ltMax', 'task', 'script', 'layout', 'heap']) S[k][m] = r1(med(R.map(r => r[m]))); }
  console.log('load (median of ' + RUNS + ', ms; heap MB)        with library / without');
  for (const [m, n] of [['di', 'domInteractive'], ['dcl', 'DOMContentLoaded end'], ['load', 'load end'], ['ltN', 'long tasks in 10 s (count)'], ['ltMs', 'long tasks in 10 s (total ms)'], ['ltMax', 'longest task'], ['task', 'main-thread task time at 10 s'], ['script', '  of it script'], ['layout', '  of it layout'], ['heap', 'JS heap after GC (MB)']])
    console.log('  ' + n.padEnd(34) + String(S.lib[m]).padStart(9) + ' / ' + String(S.nolib[m]).padEnd(9) + ' (' + L.lib.map(r => r1(r[m])).join(',') + ' / ' + L.nolib.map(r => r1(r[m])).join(',') + ')');
  ok(L.lib.every(r => !r.jp.length), 'no JSON.parse of 100 kB+ before the option is chosen (' + JSON.stringify(L.lib.map(r => r.jp)) + ')');
  ok(L.lib.every(r => r.lib === 0 && r.gifs === 0), '#shklib empty and no GIF / WebP clip <img> in the page before the option is chosen');
  ok(L.lib.concat(L.nolib).every(r => !r.errs.length), 'no page errors ' + JSON.stringify(L.lib.concat(L.nolib).map(r => r.errs).flat().slice(0, 3)));
  // v308: the library is +9 MB of text now (119 real clips); the browser reading it costs about 18 ms of main-thread time per MB (no script),
  // so the bound grows with the file: max(60 ms, 10%, 25 ms per MB of library text)
  const libMB = (size(PAGE) - size(NOLIB)) / 1e6;
  ok(Math.abs(S.lib.task - S.nolib.task) <= Math.max(60, 0.1 * S.nolib.task, 25 * libMB), 'main-thread task time at 10 s: within max(60 ms, 10%, 25 ms per MB of library text = ' +
    Math.round(25 * libMB) + ') (' + S.lib.task + ' / ' + S.nolib.task + ', +' + Math.round(S.lib.task - S.nolib.task) + ')');
  ok(Math.abs(S.lib.script - S.nolib.script) <= Math.max(30, 0.1 * S.nolib.script), 'script time: within max(30 ms, 10%) - nothing of the library runs (' + S.lib.script + ' / ' + S.nolib.script + ')');
  ok(S.lib.ltN <= S.nolib.ltN + 1 && S.lib.ltMax <= S.nolib.ltMax + 50, 'long tasks: no new one (' + S.lib.ltN + ' max ' + S.lib.ltMax + ' / ' + S.nolib.ltN + ' max ' + S.nolib.ltMax + ')');
  ok(S.lib.heap - S.nolib.heap < 1.5, 'JS heap after GC: under 1.5 MB more (the unparsed text is in the DOM, not the JS heap) (' + S.lib.heap + ' / ' + S.nolib.heap + ' MB)');
  ok(S.lib.di - S.nolib.di < 150, 'domInteractive: under 150 ms later (reading +' + ((size(PAGE) - size(NOLIB)) / 1e6).toFixed(1) + ' MB of file) (' + S.lib.di + ' / ' + S.nolib.di + ')');
  // ---- 2: the steady-state frame cost while a category runs
  const FR = { lib: [], nolib: [] };
  await frameRun(br, NOLIB);     // warm-up
  for (let i = 0; i < 2; i++) for (const [k, f] of (i % 2 ? [['nolib', NOLIB], ['lib', PAGE]] : [['lib', PAGE], ['nolib', NOLIB]])) FR[k].push(await frameRun(br, f));
  const fm = k => ({ perFrame: Math.round(med(FR[k].map(r => r.perFrame)) * 1000) / 1000, n: med(FR[k].map(r => r.n)), taskPerS: r1(med(FR[k].map(r => r.taskPerS))) });
  const FL = fm('lib'), FN = fm('nolib');
  console.log('capture (Any% (No ACE), fake camera, 8 s): onFrame ms per frame ' + FL.perFrame + ' / ' + FN.perFrame + ', frames ' + FL.n + ' / ' + FN.n + ', main-thread task ms per s ' + FL.taskPerS + ' / ' + FN.taskPerS +
    ' (' + JSON.stringify(FR.lib.map(r => [r1(r.perFrame * 1000) / 1000, r.n, r1(r.taskPerS)])) + ' / ' + JSON.stringify(FR.nolib.map(r => [r1(r.perFrame * 1000) / 1000, r.n, r1(r.taskPerS)])) + ')');
  ok(FR.lib.concat(FR.nolib).every(r => r.on && r.n > 100 && !r.errs.length), 'the capture ran in every run (frames ' + FR.lib.concat(FR.nolib).map(r => r.n).join(',') + ')');
  ok(Math.abs(FL.perFrame - FN.perFrame) <= Math.max(0.3, 0.25 * FN.perFrame) && Math.abs(FL.taskPerS - FN.taskPerS) <= Math.max(25, 0.25 * FN.taskPerS), 'the frame cost is the same within noise');
  // ---- 3: the option, mid-capture, and back
  { const o = await open(br, PAGE), { p, ev } = o; await p.waitForTimeout(1200);
    const opts = await p.$$eval('#s-cat option', a => a.map(x => x.value)); ok(opts[opts.length - 1] === 'shake-lib' && await p.$eval('#s-cat option:last-child', x => x.textContent) === 'Shaking text library', 'the last category option is "Shaking text library" ' + JSON.stringify(opts));
    await ev(`(() => { window.__tot.v106.setStep(3); return 1; })()`);
    await p.click('#cam-start'); await p.waitForTimeout(2500);
    const SEL = 'main > section.panel, #side, #route-list > li, header';
    const snap = () => p.evaluate(sel => JSON.stringify([...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); return (e.id || e.tagName) + ':' + (e.offsetParent ? [r.x, r.y, r.width, r.height].map(Math.round).join(',') : 'hidden'); })), SEL);
    const camState = () => ev(`JSON.stringify({ on: V.camOn, stream: !!V.stream, worker: !!V.bgWorker, start: $('cam-start').disabled, stop: $('cam-stop').disabled, banner: !$('cap-banner').hidden, ferr: V.frameErrs || 0, step: routeStep, sel: $('cam-sel').value, frames: V.fstat ? Object.values(V.fstat.n).reduce((a, x) => a + x, 0) : 0 })`).then(JSON.parse);
    const c0 = await camState(), s0 = await snap(); ok(c0.on && c0.stream && c0.step === 3, 'watching the fake camera, route step 3 ' + JSON.stringify(c0));
    await p.selectOption('#s-cat', 'shake-lib'); await p.waitForTimeout(3000);
    const c1 = await camState();
    ok(!c1.on && !c1.stream && !c1.worker && !c1.start && c1.stop && !c1.banner && !c1.ferr, 'the library mid-capture: the watching stops cleanly (no stream, no worker, Start enabled, no stall banner, no frame errors) ' + JSON.stringify(c1));
    const v1 = await p.evaluate(() => ({ cls: document.body.className, shown: [...document.querySelectorAll('main > section, #side, #cat-none')].filter(e => e.offsetParent).map(e => e.id || e.className),
      cards: document.querySelectorAll('#shklib .sl-e').length, clips: (document.querySelector('#shklib .sl-clips') || {}).textContent, stand: document.querySelectorAll('#shklib .sl-e .sl-clip:not(.real)').length,
      real: document.querySelectorAll('#shklib .sl-e .sl-clip.real').length, glines: document.querySelectorAll('#shklib .sl-group .sl-glist li').length, count: (document.querySelector('#shklib .sl-count') || {}).textContent, w: Math.round(document.getElementById('shklib').getBoundingClientRect().width), sw: document.documentElement.scrollWidth, vw: innerWidth }));
    ok(/cat-other/.test(v1.cls) && /cat-lib/.test(v1.cls) && JSON.stringify(v1.shown) === '["shklib"]', 'only #shklib shows (every panel, the "no fights" note and the route column hidden) ' + JSON.stringify(v1.shown));
    ok(v1.cards === NCARD && v1.clips === 'Real clips: ' + NREALM + ' of ' + NMAND + ' mandatory' && v1.stand === NCARD - NREALC && v1.real === NREALC,
      'the library: ' + v1.cards + ' cards (' + NCARD + ' expected), "' + v1.clips + '", ' + v1.real + ' REAL CLIP and ' + v1.stand + ' STAND-IN badges (data: ' + NREALC + ' real cards)');
    ok(v1.glines === LIBD.filter(INGRP).length && v1.count.indexOf(NLINES + ' lines (' + LIBD.filter(INGRP).length + ' of them Koopa Koot\'s favours, shown as one card)') === 0,
      'v301: ' + v1.glines + ' lines listed in the group card; the count says "' + v1.count + '"');
    ok(v1.sw <= v1.vw, 'no horizontal scroll (' + v1.sw + ' <= ' + v1.vw + ', library ' + v1.w + ' px wide)');
    await p.click('#shklib .sl-filter button[data-f="mandatory"]'); const vm = await p.$$eval('#shklib .sl-e:not(.sl-hidden)', a => a.length); ok(vm === NMAND, 'its Mandatory filter shows ' + NMAND + ' cards (' + vm + ')');
    await p.click('#shklib .sl-filter button[data-f="all"]');
    await p.selectOption('#s-cat', 'any-noace'); await p.waitForTimeout(2500);
    const c2 = await camState(), s2 = await snap();
    ok(c2.on && c2.stream && c2.start && !c2.stop && !c2.banner && !c2.ferr && c2.sel === c0.sel, 'back to Any% (No ACE): the camera watches again (same source) ' + JSON.stringify(c2));
    await p.waitForTimeout(1000); const c3 = await camState(); ok(c3.frames > c2.frames, 'frames come in again (' + c2.frames + ' -> ' + c3.frames + ')');
    ok(c2.step === 3 && s2 === s0, 'the panels, the route column and route step 3 are as before' + (s2 === s0 ? '' : ' ' + s0.slice(0, 300) + ' -> ' + s2.slice(0, 300)));
    ok(!/cat-other|cat-lib/.test(await p.evaluate(() => document.body.className)) && await p.$eval('#shklib', e => !e.offsetParent), 'the library hidden again, no category class left');
    // the library again: mounted once (no second parse), then All Cards from it: stays stopped (as All Cards does), Any% after that does not restart (unchanged)
    await p.selectOption('#s-cat', 'shake-lib'); await p.waitForTimeout(500);
    const jp = await p.evaluate(() => window.__jp.length); ok(jp === 2 && await p.$$eval('#shklib .sl-e', a => a.length) === NCARD, 'chosen again: drawn once, its two JSON blocks parsed once (' + jp + ')');
    ok(o.errs.length === 0, 'no page errors ' + JSON.stringify(o.errs.slice(0, 3)));
    await o.ctx.close(); }
  { // All Cards mid-capture: the same stop (the library matches the existing categories), and no restart on the way back (unchanged)
    const o = await open(br, PAGE), { p, ev } = o; await p.waitForTimeout(1200); await p.click('#cam-start'); await p.waitForTimeout(2000);
    await p.selectOption('#s-cat', 'all-cards'); await p.waitForTimeout(2000);
    const a = JSON.parse(await ev(`JSON.stringify({ on: V.camOn, stream: !!V.stream, banner: !$('cap-banner').hidden, lib: document.getElementById('shklib').childElementCount, shown: !!document.getElementById('shklib').offsetParent })`));
    await p.selectOption('#s-cat', 'any-noace'); await p.waitForTimeout(1500); const b = JSON.parse(await ev(`JSON.stringify({ on: V.camOn, stream: !!V.stream })`));
    ok(!a.on && !a.stream && !a.banner && a.lib === 0 && !a.shown && !b.on && !b.stream && !o.errs.length, 'All Cards mid-capture: stops the same way, the library stays unmounted and hidden, and Any% after it does not restart the camera (as before) ' + JSON.stringify([a, b]));
    await o.ctx.close(); }
  { // remembered: a reload with the library chosen shows it, and the camera does not start by itself
    const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + PAGE); await p.evaluate(() => { localStorage.setItem('chargetime-category', 'shake-lib'); }); await p.reload(); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ v: document.getElementById('s-cat').value, n: document.querySelectorAll('#shklib .sl-e').length, on: window.__tot.V.camOn }));
    ok(r.v === 'shake-lib' && r.n === NCARD && !r.on && !errs.length, 'a reload with the library remembered: shown, the camera off ' + JSON.stringify(r) + JSON.stringify(errs.slice(0, 2)));
    await p.evaluate(() => { localStorage.removeItem('chargetime-category'); }); await ctx.close(); }
  { // phone width: no horizontal scroll in the library
    const ctx = await br.newContext({ viewport: { width: 390, height: 800 } }), p = await ctx.newPage(); await p.goto('file://' + PAGE); await p.selectOption('#s-cat', 'shake-lib'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const L = document.getElementById('shklib'); return { lw: Math.round(L.getBoundingClientRect().right), cw: Math.max(...[...L.querySelectorAll('.sl-e')].map(e => Math.round(e.getBoundingClientRect().right))), vw: innerWidth }; });
    console.log('     390 px wide: library right edge ' + r.lw + ', widest card ' + r.cw + ' (the page itself is wider: ChargeTime has a min width)');
    await p.evaluate(() => { localStorage.removeItem('chargetime-category'); }); await ctx.close(); }
  { // High Caps (the same template, no bundle): no such option, no errors
    const ctx = await br.newContext(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('chargetime-category', 'shake-lib'); } catch (e) {} }); await p.goto('file://' + HC); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ opt: !!document.querySelector('#s-cat option[value="shake-lib"]'), v: document.getElementById('s-cat').value, cls: document.body.className, lib: typeof ShakeLib }));
    ok(!r.opt && r.v !== 'shake-lib' && !/cat-lib/.test(r.cls) && r.lib === 'undefined' && !errs.length, 'High Caps: no library option (even with it remembered), no errors ' + JSON.stringify(r) + JSON.stringify(errs.slice(0, 2)));
    await ctx.close(); }
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
