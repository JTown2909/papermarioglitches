/* High Caps modes (high_caps/hc_route.js, hc_max.js, charge_live/high_caps.js; high_caps/README.md "Route test and Max modes").
 * 1. routePick: the soonest frame at Best chance with the spread; with none, the least wait + (1 - P) x extra turn.
 * 2. Route test on synthetic locks: Blooper (blmodel) and Lakilester (laki_model): the planned frame gives the need on the true state
 *    and no earlier frame in reach reaches Best chance.
 * 3. lakiRouteDP: the last bounce turn needs exactly the kill; turn 1's need is a mid cap; P(win) and the time behave.
 * 4. The page: the mode switch (Route default), the rows each mode shows, phase 2's need (6+ with no HP; the kill with HP 80 /
 *    first hit 15 = 7), Lakilester / Blooper plans stand down in Max mode, Max mode's ceiling line.
 * usage: node test_high_caps_modes.js [HC=page] */
const fs = require('fs'), path = require('path');
const H = path.join(__dirname, 'high_caps');
const L = require(path.join(H, 'laki_model.js')), BL = require(path.join(__dirname, 'powerbounce', 'blmodel.js'));
const MAXC = require(path.join(H, 'hc_max.js')), RT = require(path.join(H, 'hc_route.js')), LR = require(path.join(H, 'laki_route.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PD = [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]], RATE = 33.427;
// ---- 1
{ const mk = a => Int8Array.from(a);
  const r1 = RT.routePick([mk([5, 5, 5, 5, 9, 9, 9, 9, 9, 5, 5, 5])], [1], 6, 6, PD, 8, 0.5, 15, RATE);
  ok(r1.mode === 'soon' && r1.k === 2, '1. soonest frame at Best chance: k ' + r1.k + ' (' + r1.mode + ', p ' + r1.p.toFixed(2) + ')');
  const r2 = RT.routePick([mk([5, 5, 5, 9, 5, 5, 5, 5, 5, 5, 5, 5])], [1], 3, 6, PD, 8, 0.6, 15, RATE);
  ok(r2.mode === 'tradeoff' && r2.k === 1, '1. none at Best chance: the least wait + miss cost: k ' + r2.k + ' (' + r2.mode + ', p ' + r2.p.toFixed(2) + ')'); }
// ---- 2
{ const ctxB = { dmg0: 1, hp: 30, dm: false }; let good = 0, n = 0;
  for (let i = 0; i < 6; i++) { const seed = (0x2468ace1 + i * 0x9e3779b9) >>> 0, o = { s: seed, nc: 7 + i, f0: 0, w: 1 }, K = 14;
    const kL = 900, sc = MAXC.scanner('blooper', o, 0, ctxB), row = new Int8Array(kL + 5); for (let k = 0; k < kL + 5; k++) row[k] = sc.next();
    const pk = RT.routePick([row], [1], kL, kL, PD, K, 0.5, 15, RATE); n++;
    const d = pk.k + 2, truth = BL.blBounces(seed, d, { coinNext: o.nc, dmg0: 1, kmax: 28 }), pTrue = PD.reduce((a, [e, q]) => a + (BL.blBounces(seed, d + e, { coinNext: o.nc, dmg0: 1, kmax: 28 }) >= K ? q : 0), 0), earlier = (() => { for (let k = 0; k < pk.k; k++) { let p = 0; for (const [e, q] of PD) if (row[k + 2 + e] >= K) p += q; if (p >= 0.5) return k; } return -1; })();
    if (pk.mode === 'soon' && truth === row[d] && pTrue >= 0.5 && earlier < 0) good++; }
  ok(good === n, '2. Blooper Route test 14+: ' + good + '/' + n + ' plans are the soonest frame where the true state (blBounces) gives 14+ at Best chance 0.5 with the spread');
  const ctxL = { dmg0: 1, hp: Infinity, LAKI: L }; good = 0; n = 0;
  for (let i = 0; i < 6; i++) { const o = { s: (0x13579bdf + i * 0x7f4a7c15) >>> 0, nf: 5 + i, nc: 3 + 2 * i, f0: 0, w: 1 }, K = 7;
    const kL = 900, sc = MAXC.scanner('laki', o, 0, ctxL), row = new Int8Array(kL + 5); for (let k = 0; k < kL + 5; k++) row[k] = sc.next();
    const pk = RT.routePick([row], [1], kL, kL, PD, K, 0.5, 15, RATE); n++;
    const d = pk.k + 2, pTrue = PD.reduce((a, [e, q]) => a + (L.bounces({ s: o.s, nf: o.nf, nc: o.nc }, 0, d + e, 1, Infinity) >= K ? q : 0), 0);
    if (pk.mode === 'soon' && pTrue >= 0.5) good++; }
  ok(good === n, '2. Lakilester Route test 7+: ' + good + '/' + n + ' plans are frames where the true state (laki_model) gives 7+ at Best chance 0.5 with the spread'); }
// ---- 3
{ const rt = LR.lakiParseRoute(LR.DEFAULT), a = RT.lakiRouteDP(rt, 1, 50, 0.5, 15), b = RT.lakiRouteDP(rt, 5, 12, 0.5, 15), c = RT.lakiRouteDP(rt, 5, 12, 0.5, 60);
  ok(a.K >= 5 && a.K <= 10 && a.pWin > 0 && a.pWin < 1 && a.exp > 45, '3. Lakilester route turn 1 at 50 HP: needs ' + a.K + ', P(down by turn 5) ' + a.pWin + ', expected ' + a.exp + ' s, plan ' + JSON.stringify(a.plan));
  ok(b.K === 7 && b.pWin > 0.4, '3. last bounce turn at 12 HP (Squirt 5 after): needs exactly 7: ' + JSON.stringify(b));
  ok(c.exp > b.exp, '3. a dearer extra turn makes the expected time longer: ' + b.exp + ' -> ' + c.exp + ' s'); }
// ---- 4
(async () => {
  const DIR = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', HC = process.env.HC || path.join(DIR, 'high_caps_standalone.html');
  if (!fs.existsSync(HC)) { console.log('(4 skipped: no page at ' + HC + ')'); return done(); }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await p.goto('file://' + HC); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const g = id => document.getElementById(id), set = (id, v) => { g(id).value = v; g(id).dispatchEvent(new Event('change')); }, H = window.__hc;
    const vis = cls => [...document.querySelectorAll(cls)].every(e => !e.hidden && e.offsetParent !== null);
    set('hc-boss', 'fb2'); H.hcShow();
    const o = { mode0: H.hcMode(), routeRows: vis('.hc-only-route'), maxRowsHidden: [...document.querySelectorAll('.hc-only-max')].every(e => e.hidden), desc: g('hc-mode-desc').textContent.slice(0, 40), target: g('hc-target').value };
    set('hc-hp', '0'); o.need0 = H.hcGoal(); set('hc-hp', '80'); set('hc-dmg0', '15'); o.need80 = H.hcGoal(); o.fb2s = g('hc-status').textContent.slice(0, 90);
    set('hc-mode', 'max'); H.hcShow(); o.mode1 = H.hcMode(); o.maxRows = vis('.hc-only-max'); o.routeHidden = [...document.querySelectorAll('.hc-only-route')].every(e => e.hidden); o.desc1 = g('hc-mode-desc').textContent.slice(0, 30);
    set('hc-boss', 'blooper'); window.hcxSetLock('blooper', { t0: performance.now() - 5000, rate: 33.427, cands: [{ w: 1, s: 0x2468ace1, nc: 7, f0: 0 }] });
    const pl = window.hcxPlan('test'); o.maxPlan = pl === null && /Max mode/.test(g('hc-status').textContent);
    set('hc-mode', 'route'); set('hc-hp', '30'); set('hc-dmg0', '1'); set('hc-target', '14'); const pr = window.hcxPlan('test'); o.routePlan = pr && { g: pr.g, how: pr.how, goal: pr.goal, wait: +pr.wait.toFixed(2) }; o.routeText = /Needs 14 bounces this turn/.test(g('hc-status').textContent);
    set('hc-mode', 'max'); window.hcxSetLock('blooper', null); return o; });
  await p.waitForTimeout(1500);
  const mx = await p.evaluate(() => { window.hcxSetLock('blooper', { t0: performance.now() - 5000, rate: 33.427, cands: [{ w: 1, s: 0x2468ace1, nc: 7, f0: 0 }] }); return new Promise(res => setTimeout(() => res(document.getElementById('hc-max-out').textContent.slice(0, 600)), 3000)); });
  console.log('   page: ' + JSON.stringify(r)); console.log('   max: ' + mx);
  ok(r.mode0 === 'route' && r.routeRows && r.maxRowsHidden && /Route test/.test(r.desc) && r.target === 'route', '4. Route test is the default; its rows show, Max\'s are hidden');
  ok(r.need0 === 6 && r.need80 === 7 && /needs 7/.test(r.fb2s), '4. phase 2 need: 6+ with no HP, the kill (7) at 80 HP / first hit 15');
  ok(r.mode1 === 'max' && r.maxRows && r.routeHidden && /Max mode/.test(r.desc1), '4. the Max switch shows Max\'s rows and hides Route test\'s');
  ok(r.maxPlan, '4. Blooper: Plan stands down in Max mode (the Max panel plans)');
  ok(r.routePlan && r.routePlan.g === 14 && r.routePlan.goal === 'route' && r.routeText, '4. Blooper Route test in the page: needs 14 ' + JSON.stringify(r.routePlan));
  ok(/kill at 30|dies at bounce 30/.test(mx) && /Target \d+ bounces in/.test(mx), '4. Max mode shows the kill ceiling and the target (the highest cap in the horizon)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); }
