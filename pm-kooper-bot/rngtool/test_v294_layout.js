/* ChargeTime v294 / High Caps v33 (the runner: "this red line is moving the page around. nothing should move the page."): a line that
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
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const RECTS = sel => document.querySelectorAll(sel).length ? [...document.querySelectorAll(sel)].map((e, i) => { const r = e.getBoundingClientRect(); return [(e.id || e.tagName) + i, [r.x, r.y, r.width, r.height].map(Math.round).join(',')]; }) : [];
const moved = (a, b) => a.filter(([k, v], i) => !b[i] || b[i][0] !== k || b[i][1] !== v).map(([k, v], i) => k + ' ' + v + ' -> ' + (b[a.findIndex(x => x[0] === k)] || [])[1]);
(async () => {
  const br = await chromium.launch();
  for (const [W, H] of [[1280, 720], [1440, 900]]) {
    // ChargeTime
    { const p = await br.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + path.join(D, 'timeout_timer_standalone.html')); await p.waitForTimeout(600);
      const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
      const SEL = 'main > section.panel, #side, .legend, #stripnote, #press-row, #route-list > li';
      const rects = () => p.evaluate(`(${RECTS})(${JSON.stringify(SEL)})`);
      await ev(`(() => { window.__ss0 = stripState; return 1; })()`); const r0 = await rects();
      const T = ['Seed lost – showing old prediction. Press normally.', 'No Charge lock – play it blind: Do Nothing whenever you like (3+ copies about 47%, all 4 about 13%). Example frames.', 'Beeping: 3 beeps, press on the last · ' + 'a long plan line '.repeat(20), ''];
      for (const t of T) { await ev(`(() => { stripState = d => ({ cls: ${JSON.stringify(t)} ? 'stale' : 'wait', text: ${JSON.stringify(t)}, overlay: 'No lock – play it blind' }); drawStrip(); return 1; })()`);
        const m = moved(r0, await rects()), el = await ev(`(() => { const e = document.getElementById('strip-state'); return JSON.stringify([e.title, getComputedStyle(e).visibility]); })()`);
        ok(!m.length, W + 'x' + H + ' ChargeTime: the strip state line "' + t.slice(0, 40) + '" moves nothing ' + m.slice(0, 3).join(' | '));
        if (t) ok(JSON.parse(el)[0] === t && JSON.parse(el)[1] === 'visible', '   its full text in the tooltip'); else ok(JSON.parse(el)[1] === 'hidden', '   empty: kept, not shown'); }
      await ev(`(() => { stripState = window.__ss0; drawStrip(); return 1; })()`);
      for (const [h, t] of [[false, 'top band: 6+ bounces'], [true, 'top band: all 4 copy'], [false, 'top band: all 4 copy']]) {
        await ev(`(() => { $('legend4').hidden = ${h}; $('legend4-text').textContent = '${t}'; return 1; })()`); const m = moved(r0, await rects());
        ok(!m.length, W + 'x' + H + ' ChargeTime: the legend\'s top band ' + (h ? 'hidden' : t) + ' moves nothing ' + m.slice(0, 3).join(' | ')); }
      for (const [c, t] of [['bad', 'not read (no text box seen in time, the capture was late): Charge read instead'], ['read', 'searching the seed…'], ['ok', 'read ✓ (2 seeds, 14 states): logged only']]) {
        await ev(`(() => { for (const f of ['dup', 'jr', 'fb1']) window.__shk.mark(f, '${c}', ${JSON.stringify(t)}); return 1; })()`); const m = moved(r0, await rects());
        ok(!m.length, W + 'x' + H + ' ChargeTime: the shaking-line rows ' + c + ' move nothing ' + m.slice(0, 3).join(' | ')); }
      const tt = await ev(`document.querySelector('#route-list .shkrow[data-shk="dup"]').title`); ok(/not read|searching|read ✓/.test(tt), '   a row\'s tooltip carries its line: ' + tt.split('\n')[0]);
      await ev(`(() => { st.lastPress = { err: 1.2, frame: 40, target: 39, w: { start: 38, end: 40 }, inWin: true, works: true, likely: false }; showPresses(); return 1; })()`);
      ok(!moved(r0, await rects()).length, W + 'x' + H + ' ChargeTime: a Press check table moves nothing');
      await ev(`(() => { presses.push(1.2, -0.4, 0.8); st.lastPress = { err: -2.4, frame: 40, target: 39, w: { start: 38, end: 40 }, inWin: false, works: false, likely: true }; showPresses(); return 1; })()`);
      ok(!moved(r0, await rects()).length, W + 'x' + H + ' ChargeTime: a long Press check moves nothing');
      if (process.env.SHOT) await p.screenshot({ path: path.join(D, 'v294_ct_' + W + '.png') });
      ok(!errs.length, W + 'x' + H + ' ChargeTime: no page errors ' + errs.join(' | ')); await p.close(); }
    // ChargeTime, the Normal Boots Goombario route: the Final Bowser turn line above the route
    { const p = await br.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ boots: 'normal', fbnbroute: 'goomba', prof: 'endgame' })); } catch (e) {} });
      await p.goto('file://' + path.join(D, 'timeout_timer_standalone.html')); await p.waitForTimeout(600);
      const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s), rects = () => p.evaluate(`(${RECTS})('#side, #fbnb-turn, #route-list > li')`);
      const a = JSON.parse(await ev(`(() => { const e = $('fbnb-turn'); return JSON.stringify([fbnbRouteOn(), e.hidden, getComputedStyle(e).visibility, e.getBoundingClientRect().height, routeStep, e.textContent.slice(0, 60)]); })()`));
      ok(a[0] && !a[1] && a[2] === 'hidden' && a[3] > 40, W + 'x' + H + ' ChargeTime NB Goombario: the turn line\'s room is kept before Final Bowser ' + JSON.stringify(a));
      await ev(`(() => { const jh = RT().findIndex(s => s.fbnbP1); setStep(jh); fbnbReset(); Object.assign(FBNB, { ph: 1, turn: 2, gapAt: 1, last: 1 }); fbnbShow(); applyProfile(); window.__fbnbNow0 = fbnbNow; return 1; })()`);
      const r1 = await rects();
      await ev(`(() => { fbnbNow = () => null; fbnbShow(); return 1; })()`); const r2 = await rects(), v2 = await ev(`getComputedStyle($('fbnb-turn')).visibility`);
      await ev(`(() => { fbnbNow = window.__fbnbNow0; FBNB.tent = true; FBNB.resync = { t: performance.now(), why: 'the hides came where phase 2 T4 would be, not phase 1 T3, and a long reason to wrap' }; fbnbShow(); return 1; })()`); const r3 = await rects();
      const tx = await ev(`$('fbnb-turn').textContent`);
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
