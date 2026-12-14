/* v297 / High Caps v34 (the runner, after v294: "it's probably better to have it communicate that somewhere else, the layout before was
 * better"): the same toggles, and the idle layout is v293's again - each main panel's height within 10 px of a v293 build (V293_OUT, a
 * build of 9be1318; default the scratchpad's out_v293). The warnings sit in #banners, the strip's state line overlays the strip, the
 * Press check is one line (Details opens over the page), the headline / detail / shaking-line rows / turn line are one line (two for the
 * detail and the strip note) with their tooltips.
 * ChargeTime v294 / High Caps v33 (the runner: "this red line is moving the page around. nothing should move the page."): a line that
 * comes and goes or changes length keeps a fixed, reserved box (or sits in the fixed #banners stack), so nothing else moves.
 * At 1280x720 and 1440x900, each warning / status line is toggled and the panels, the legend, the strip note, the Press check and every
 * route row must keep their bounding boxes to the pixel:
 *  ChargeTime: the strip's state line (empty, short, the Duplighosts "No Charge lock - play it blind" line, a very long one), the
 *  legend's top-band key, the shaking-line rows (red / orange / green), the Press check (a table, a long one), the Final Bowser
 *  turn line above the route (Normal Boots Goombario route: none, a turn, a re-sync)
 *  High Caps: the boots warning (Switch / Keep: a banner in #banners, not in the status), Keep, and a lock (the first hit's plan line)
 * usage: node test_v294_layout.js (TOT_OUT: the build folder; SHOT=1 saves screenshots there) */
const { chromium } = require('playwright'), path = require('path');
const D = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const D293 = process.env.V293_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/out_v293', fs = require('fs');
const PANELS = sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height));
async function idleHeights(br, dir, file, W, H, sel) { const p = await br.newPage({ viewport: { width: W, height: H } });
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + path.join(dir, file)); await p.waitForTimeout(800);
  const h = await p.evaluate(`(${PANELS})(${JSON.stringify(sel)})`); await p.close(); return h; }
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const RECTS = sel => document.querySelectorAll(sel).length ? [...document.querySelectorAll(sel)].map((e, i) => { const r = e.getBoundingClientRect(); return [(e.id || e.tagName) + i, [r.x, r.y, r.width, r.height].map(Math.round).join(',')]; }) : [];
const moved = (a, b) => a.filter(([k, v], i) => !b[i] || b[i][0] !== k || b[i][1] !== v).map(([k, v], i) => k + ' ' + v + ' -> ' + (b[a.findIndex(x => x[0] === k)] || [])[1]);
(async () => {
  const br = await chromium.launch();
  for (const [W, H] of [[1280, 720], [1440, 900]]) {
    // v297: the idle layout is v293's (no reserved room)
    for (const [file, sel] of [['timeout_timer_standalone.html', 'main > section.panel, #side'], ['high_caps_standalone.html', 'main > section.panel, #hc-fight, #hc-caps']]) {
      if (!fs.existsSync(path.join(D293, file))) { ok(false, W + 'x' + H + ' ' + file + ': no v293 build in ' + D293 + ' (V293_OUT: a build of 9be1318)'); continue; }
      const a = await idleHeights(br, D293, file, W, H, sel), b = await idleHeights(br, D, file, W, H, sel), d = b.map((x, i) => x - a[i]);
      ok(a.length === b.length && d.every(x => Math.abs(x) <= 10), W + 'x' + H + ' ' + file + ': idle panel heights within 10 px of v293 (v293 ' + a.join(',') + ' / now ' + b.join(',') + ')'); }
    // ChargeTime
    { const p = await br.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + path.join(D, 'timeout_timer_standalone.html')); await p.waitForTimeout(600);
      const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
      const SEL = 'main > section.panel, #side, #strip, .legend, #stripnote, #press-row, #status-btns, #phase, #detail, #route-list > li';
      const rects = () => p.evaluate(`(${RECTS})(${JSON.stringify(SEL)})`);
      await ev(`(() => { window.__ss0 = stripState; return 1; })()`); const r0 = await rects();
      const T = [['stale', 'Seed lost – showing old prediction. Press normally.'], ['stale', 'No Charge lock – play it blind: Do Nothing whenever you like (3+ copies about 47%, all 4 about 13%). Example frames.'], ['plan', 'Beeping: 3 beeps, press on the last · ' + 'a long plan line '.repeat(20)], ['live', 'Locked – live frames; the beeps start on the target screen'], ['wait', '']];
      for (const [c, t] of T) { await ev(`(() => { stripState = d => ({ cls: ${JSON.stringify(c)}, text: ${JSON.stringify(t)}, overlay: 'No lock – play it blind' }); drawStrip(); return 1; })()`);
        const m = moved(r0, await rects()), el = JSON.parse(await ev(`(() => { const e = document.getElementById('strip-state'), b = document.getElementById('strip-banner'), r = e.getBoundingClientRect(), s = document.getElementById('strip').getBoundingClientRect();
          return JSON.stringify([e.title, getComputedStyle(e).visibility, b.hidden ? null : b.textContent, getComputedStyle(b.parentNode).position, r.bottom <= s.bottom + 0.5 && r.top >= s.top, Math.round(r.height)]); })()`));
        ok(!m.length, W + 'x' + H + ' ChargeTime: the strip state line (' + c + ') "' + t.slice(0, 40) + '" moves nothing ' + m.slice(0, 3).join(' | '));
        if (c === 'stale') ok(el[2] === t && el[3] === 'fixed' && el[1] === 'hidden', '   a warning: a banner in the fixed stack ' + JSON.stringify(el.slice(1, 4)));
        else if (t) ok(el[0] === t && el[1] === 'visible' && el[4] && el[5] <= 20 && el[2] === null, '   one line over the strip\'s bottom edge, its full text in the tooltip, no banner ' + JSON.stringify(el.slice(1)));
        else ok(el[1] === 'hidden' && el[2] === null, '   empty: not shown, no banner'); }
      await ev(`(() => { stripState = window.__ss0; drawStrip(); return 1; })()`);
      for (const [h, t] of [[false, 'top band: 6+ bounces'], [true, 'top band: all 4 copy'], [false, 'top band: all 4 copy']]) {
        await ev(`(() => { $('legend4').hidden = ${h}; $('legend4-text').textContent = '${t}'; return 1; })()`); const m = moved(r0, await rects());
        ok(!m.length, W + 'x' + H + ' ChargeTime: the legend\'s top band ' + (h ? 'hidden' : t) + ' moves nothing ' + m.slice(0, 3).join(' | ')); }
      for (const [c, t] of [['bad', 'not read (no text box seen in time, the capture was late): Charge read instead'], ['read', 'searching the seed…'], ['ok', 'read ✓ (2 seeds, 14 states): logged only']]) {
        await ev(`(() => { for (const f of ['dup', 'jr', 'fb1']) window.__shk.mark(f, '${c}', ${JSON.stringify(t)}); return 1; })()`); const m = moved(r0, await rects());
        ok(!m.length, W + 'x' + H + ' ChargeTime: the shaking-line rows ' + c + ' move nothing ' + m.slice(0, 3).join(' | ')); }
      const tt = await ev(`document.querySelector('#route-list .shkrow[data-shk="dup"]').title`); ok(/not read|searching|read ✓/.test(tt), '   a row\'s tooltip carries its line: ' + tt.split('\n')[0]);
      const sh = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('#route-list .shkrow')].map(e => [Math.round(e.getBoundingClientRect().height), e.scrollWidth > e.clientWidth, getComputedStyle(e).textOverflow]))`));
      ok(sh.length && sh.every(x => x[0] <= 20 && x[2] === 'ellipsis'), '   the shaking-line rows are one line with an ellipsis ' + JSON.stringify(sh));
      await ev(`(() => { st.lastPress = { err: 1.2, frame: 40, target: 39, w: { start: 38, end: 40 }, inWin: true, works: true, likely: false }; showPresses(); return 1; })()`);
      ok(!moved(r0, await rects()).length, W + 'x' + H + ' ChargeTime: a Press check table moves nothing');
      await ev(`(() => { presses.push(1.2, -0.4, 0.8); st.lastPress = { err: -2.4, frame: 40, target: 39, w: { start: 38, end: 40 }, inWin: false, works: false, likely: true }; showPresses(); return 1; })()`);
      ok(!moved(r0, await rects()).length, W + 'x' + H + ' ChargeTime: a long Press check moves nothing');
      const pc = JSON.parse(await ev(`(() => { const m = $('press-msg'), r = $('press-row').getBoundingClientRect(); return JSON.stringify([Math.round(r.height), m.title.length, /Last press · 2.4 frames early/.test(m.textContent), $('press-more').hidden]); })()`));
      ok(pc[0] <= 34 && pc[1] > 100 && pc[2] && !pc[3], '   the Press check is one line (' + pc[0] + ' px), the whole check in its tooltip, Details shown ' + JSON.stringify(pc));
      await p.click('#press-more'); await p.waitForTimeout(100);
      const po = JSON.parse(await ev(`JSON.stringify([!$('press-pop').hidden, getComputedStyle($('press-pop')).position, /Average of 3/.test($('press-pop').textContent)])`));
      ok(po[0] && po[1] === 'absolute' && po[2] && !moved(r0, await rects()).length, '   Details opens the whole check over the page and moves nothing ' + JSON.stringify(po));
      if (process.env.SHOT) await p.screenshot({ path: path.join(D, 'v297_ct_pop_' + W + '.png') });
      await p.keyboard.press('Escape'); ok(await ev(`$('press-pop').hidden`), '   Escape closes it');
      // the status: the headline and the detail, short / long / WAIT / HOLD (HOLD drawn over the phase chips)
      const rS = await rects();
      for (const [h, d] of [['Locked', 'short'], ['A very long headline that says a lot more than fits on one line of the status panel at all', 'a long detail '.repeat(40)], ['WAIT: reading the seed, no beeps yet', 'WAIT on the Strategies screen'], ['HOLD THE +3 POPUP — WAIT FOR THE BEEP', 'do NOT press A until the beep'], ['Tap Shine', '']]) {
        await ev(`(() => { setText(${JSON.stringify(h)}, ${JSON.stringify(d)}); return 1; })()`); const m = moved(rS, await rects()), hl = JSON.parse(await ev(`JSON.stringify([$('headline').title, $('detail').title.length])`));
        ok(!m.length && hl[0] === h, W + 'x' + H + ' ChargeTime: the status "' + h.slice(0, 30) + '" moves nothing, its tooltip has it ' + m.slice(0, 3).join(' | ')); }
      if (process.env.SHOT) await p.screenshot({ path: path.join(D, 'v294_ct_' + W + '.png') });
      ok(!errs.length, W + 'x' + H + ' ChargeTime: no page errors ' + errs.join(' | ')); await p.close(); }
    // ChargeTime, the Normal Boots Goombario route: the Final Bowser turn line above the route
    { const p = await br.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ boots: 'normal', fbnbroute: 'goomba', prof: 'endgame' })); } catch (e) {} });
      await p.goto('file://' + path.join(D, 'timeout_timer_standalone.html')); await p.waitForTimeout(600);
      const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s), rects = () => p.evaluate(`(${RECTS})('#side, #fbnb-turn, #route-list > li')`);
      const a = JSON.parse(await ev(`(() => { const e = $('fbnb-turn'); return JSON.stringify([fbnbRouteOn(), e.hidden, getComputedStyle(e).visibility, e.getBoundingClientRect().height, routeStep, e.textContent.slice(0, 60)]); })()`));
      ok(a[0] && a[1] && a[3] <= 24, W + 'x' + H + ' ChargeTime NB Goombario (v297): before Final Bowser no turn line and no room kept (it sits beside the route\'s title) ' + JSON.stringify(a));
      await ev(`(() => { const jh = RT().findIndex(s => s.fbnbP1); setStep(jh); fbnbReset(); Object.assign(FBNB, { ph: 1, turn: 2, gapAt: 1, last: 1 }); fbnbShow(); applyProfile(); window.__fbnbNow0 = fbnbNow; return 1; })()`);
      const r1 = await rects();
      await ev(`(() => { fbnbNow = () => null; fbnbShow(); return 1; })()`); const r2 = await rects(), v2 = await ev(`getComputedStyle($('fbnb-turn')).visibility`);
      await ev(`(() => { fbnbNow = window.__fbnbNow0; FBNB.tent = true; FBNB.resync = { t: performance.now(), why: 'the hides came where phase 2 T4 would be, not phase 1 T3, and a long reason to wrap' }; fbnbShow(); return 1; })()`); const r3 = await rects();
      const tx = await ev(`$('fbnb-turn').title`);
      ok(v2 === 'hidden' && !moved(r1, r2).length && !moved(r1, r3).length && /Re-synced/.test(tx), W + 'x' + H + ' ChargeTime NB Goombario: the turn line shown, blank, then re-synced moves no route row ' + moved(r1, r2).concat(moved(r1, r3)).slice(0, 3).join(' | '));
      ok(!errs.length, W + 'x' + H + ' ChargeTime NB Goombario: no page errors ' + errs.join(' | ')); await p.close(); }
    // High Caps
    { const p = await br.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + path.join(D, 'high_caps_standalone.html')); await p.waitForTimeout(600);
      const SEL = 'main > section.panel, #hc-side, #hc-fight, #hc-max-out, #hc-caps, #hc-status, #strip, .legend, #stripnote, #press-row';
      const rects = () => p.evaluate(`(${RECTS})(${JSON.stringify(SEL)})`);
      await p.evaluate(async () => { const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
        set('hc-boss', 'blooper'); await wait(300); set('hc-boots', 'normal'); await wait(200); window.__blPlan.newFight('test'); await wait(300); window.__blPlan.marioBounce(9, 'hide', { ms: 9634 }); window.__hc.hcShow(); await wait(300); });
      const r0 = await rects(), SEL2 = '#hc-side, #hc-fight, #hc-max-out, #hc-caps, #strip, .legend, #stripnote, #press-row', rL = await p.evaluate(`(${RECTS})(${JSON.stringify(SEL2)})`);
      await p.evaluate(async () => { window.__blPlan.BP.bootsWarn = Object.assign({ ms: 9634 }, window.__blPlan.bootsCheck(9634, 33.43, 'normal', null)); window.__hc.hcShow(); await new Promise(z => setTimeout(z, 300)); });
      const w = await p.evaluate(() => { const e = document.getElementById('hc-boots-warn'); return e ? [e.parentNode.id, getComputedStyle(e.parentNode).position, e.textContent, !!e.querySelector('[data-hc-boots-switch]'), !!document.querySelector('#hc-status #hc-boots-warn')] : null; });
      ok(w && w[0] === 'banners' && w[1] === 'fixed' && /looked like Ultra Boots/.test(w[2]) && w[3] && !w[4], W + 'x' + H + ' High Caps: the boots warning is a banner in the fixed stack, not in the status ' + JSON.stringify(w && w.slice(0, 3)));
      if (process.env.SHOT) await p.screenshot({ path: path.join(D, 'v294_hc_warn_' + W + '.png') });
      const m1 = moved(r0, await rects()); ok(!m1.length, W + 'x' + H + ' High Caps: the boots warning moves nothing ' + m1.slice(0, 3).join(' | '));
      await p.evaluate(async () => { document.querySelector('[data-hc-boots-keep]').click(); await new Promise(z => setTimeout(z, 300)); });
      const m2 = moved(r0, await rects()), gone = await p.evaluate(() => !document.getElementById('hc-boots-warn'));
      ok(gone && !m2.length, W + 'x' + H + ' High Caps: Keep removes the banner and moves nothing ' + m2.slice(0, 3).join(' | '));
      await p.evaluate(async () => { window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x82a40b2c, nc: 5, f0: 0 }] }); await new Promise(z => setTimeout(z, 1200)); });
      const m3 = moved(rL, await p.evaluate(`(${RECTS})(${JSON.stringify(SEL2)})`)), pl = await p.evaluate(() => { const e = document.getElementById('hc-count-dmg'); return [e.hidden, e.title.slice(0, 40)]; });
      ok(!pl[0] && /Plan assumes/.test(pl[1]) && !m3.length, W + 'x' + H + ' High Caps: a lock (the first hit\'s plan line shows) moves nothing in the Fight card or the Caps ' + m3.slice(0, 3).join(' | '));
      ok(!errs.length, W + 'x' + H + ' High Caps: no page errors ' + errs.join(' | ')); await p.close(); }
  }
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
