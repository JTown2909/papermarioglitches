// High Caps: the plan on the timeline strip (12-08 console: "nothing visible on the timeline, only beeps"). In the built page:
// a synthetic Blooper and Lakilester lock, Plan & beep -> the strip's data is High Caps' plan (cells, aim) and the overlay draws the
// aimed frame; Max mode aiming at a far cap -> the gold "window in N s" arrow. Usage: node test_high_caps_strip.js [page]
const fs = require('fs'), path = require('path');
const DIR = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', HC = process.argv[2] || path.join(DIR, 'high_caps_standalone.html');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(HC)) { console.log('skipped: no page at ' + HC); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 900, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await p.goto('file://' + HC); await p.waitForTimeout(1500);
  const setup = (boss, lock) => p.evaluate(([boss, lock]) => { const g = id => document.getElementById(id), set = (id, v) => { g(id).value = v; g(id).dispatchEvent(new Event('change')); };
    set('hc-mode', 'route'); set('hc-boss', boss); set('hc-target', 'auto'); window.__hcPage.onTarget = () => false;
    lock.t0 = performance.now() - 3000; window.hcxSetLock(boss, lock); window.HCXL.plan = null; return true; }, [boss, lock]);
  const plan = () => p.evaluate(async () => { const r = window.hcxPlan('test'); await new Promise(z => setTimeout(z, 400));
    const d = window.hcxStripData(); return { d: r && r.d, g: r && r.g, src: d && d.src, target: d && d.target, cells: d && d.tab.length, aimGood: d && d.tab[d.target - d.first],
      geomTarget: window.__tot.V.stripGeom && window.__tot.V.stripGeom.target, view: window.HCXS.view }; });
  // Blooper
  await setup('blooper', { rate: 33.43, cands: [{ w: 1, s: 0x13579bdf, nc: 7, f0: 0 }] });
  const bl = await plan();
  ok(bl.d != null && bl.src === 'hc' && bl.target === bl.d && bl.geomTarget === bl.d && bl.view && bl.view.frame === bl.d && (bl.view.aimX != null || bl.view.ahead), '1. Blooper plan on the strip: ' + JSON.stringify(bl));
  // as the aim comes into the strip's range: the marker on its cell (no arrow)
  { let v = null; for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); v = await p.evaluate(() => window.HCXS.view); if (v && v.aimX != null) break; }
    ok(!!v && v.aimX != null && v.frame === bl.d && !v.ahead, '1b. Blooper aim drawn on its cell once in range: ' + JSON.stringify(v)); }
  // Lakilester
  await setup('laki', { rate: 33.43, cands: [{ w: 1, s: 0x51ed270b, nf: 5, nc: 13, f0: 0 }] });
  const lk = await plan();
  ok(lk.d != null && lk.src === 'hc' && lk.target === lk.d && lk.geomTarget === lk.d && lk.view && lk.view.frame === lk.d, '2. Lakilester plan on the strip: ' + JSON.stringify(lk));
  // Max mode, Blooper, aiming at a far cap (19+: tens of seconds) -> the arrow past the right edge
  await setup('blooper', { rate: 33.43, cands: [{ w: 1, s: 0x13579bdf, nc: 7, f0: 0 }] });
  await p.evaluate(() => { const g = document.getElementById('hc-mode'); g.value = 'max'; g.dispatchEvent(new Event('change')); window.hcCapPick = 19; });
  let mx = null; for (let i = 0; i < 60; i++) { await p.waitForTimeout(500); mx = await p.evaluate(() => ({ t: window.HCMAX.target && { d: window.HCMAX.target.d, K: window.HCMAX.target.K, eta: +window.HCMAX.target.eta.toFixed(1) }, view: window.HCXS.view })); if (mx.t && mx.view) break; }
  ok(!!mx && mx.t && mx.view && mx.view.frame === mx.t.d && (mx.t.eta > 3 ? !!mx.view.ahead && /window in/.test(mx.view.ahead.label) : true), '3. Max mode aim on the strip (arrow when far): ' + JSON.stringify(mx));
  ok(errs.length === 0, '4. no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok');
})();
