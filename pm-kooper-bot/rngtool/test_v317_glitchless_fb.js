/* ChargeTime v317: Glitchless - the runner's risky Final Bowser (charge_live/gl_bounce.js: the lightning in every model, ccRoll's turn
 * draws and the carry to the next menu; glpb_live.js: phase 1 from Hallway Bowser's lock + the fade-in, phase 2 from Any%'s Charge reader;
 * charge_live.js: the reader asks the Glitchless route; README "v317").
 *  1. pure (node):
 *     a. every Close Call logged on the emulator with the lightning (fixtures/glpb_fb_cc.json: phase 1 T1, phase 2 T2; Parakarry's Shell
 *        Shot released, his reticle on the target A + 19, 8 sparks on the release + 9, the AI on the release + 61 / 62): GLB.ccRoll's value
 *        and attack;
 *     b. the bolts on the battle's own clock (phase 1's load, emulator: tools/glpb/p1_load.py) = (70, 10) at the load;
 *     c. the kill: phase 1 ×5 + ×5 + two Shell Shots leave 51; phase 2's T1 / T2 Shell Shots 43; T3's first hit 9 (emulator: 9, 8, 7 at 1 HP
 *        with the Charge) - ×6 (39) + the Shell Shot (4) = 43;
 *  2. the page (the build): the route's rows; Any%'s reader's lock (fixtures/glpb_fb2_read.json: the pairs it kept reading an emulator
 *     render of phase 2's T2 Charge through the capture simulation) handed to the route: the true state and phases among its states; the
 *     T2 plan the same as the module's in node.
 * usage: node test_v317_glitchless_fb.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const G = require(path.join(H, 'charge_live', 'gl_bounce.js'));
// ---- 1a
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_fb_cc.json'))); let good = 0; const by = {};
  for (const c of F.cases) {
    const spec = c.phase === 2 ? { AI: 62, starrod: true, srChance: 0, T: { slam: 52, claw: 62, fire: 55 }, clawOk: c.clawOk, slamOk: c.slamOk } : { AI: 61, T: { slam: 52, claw: 62, fire: 55 } };
    spec.ev = [[c.tA + 19 - c.K, 58, 1], [9, 359, 8]];
    const r = G.ccRoll({ s: parseInt(c.s, 16) >>> 0, nc: c.nc, ph: c.ph }, -1e9, null, c.K, spec);
    if (r && r.v === c.roll && r.atk === c.atk && r.v != null) good++; else console.log('  ', c, r);
    const k = 'phase ' + c.phase + ' ' + c.atk; by[k] = (by[k] || 0) + 1; }
  ok(F.cases.length >= 12 && good === F.cases.length, '1a. the Close Calls with the lightning: ' + good + ' / ' + F.cases.length + ' emulator rolls exact (' + Object.entries(by).map(([k, v]) => k + ' ' + v).join(', ') + ')'); }
// ---- 1b
{ const load = 211, bolts = [219, 219, 224, 254, 259, 279, 289, 349, 354, 379, 384, 389], o = { ph: [70, 10] }, L = [];
  for (let f = 0; f < 390 - load + 1; f++) for (let i = G.nbolts(o, f); i > 0; i--) L.push(f + load);
  ok(L.length === bolts.length && L.every((f, i) => f === bolts[i]), '1b. phase 1\'s bolts from the battle\'s load: phases (70, 10) give ' + L.join(' ') + ' (emulator the same)'); }
// ---- 1c
{ const p1 = 99 - 2 * G.dmgOf(5, 6) - 8, t3 = p1 - 8, need = (() => { let n = 1; while (G.dmgOf(n, 9) + 4 < t3) n++; return n; })();
  const tab = [[5, 5], [5, 4], [4, 4], [6, 5], [4, 3]].map(([a, b]) => { const h = 99 - G.dmgOf(a, 6) - G.dmgOf(b, 6) - 16; let n = 1; while (G.dmgOf(n, 9) + 4 < h && n < 20) n++; return '×' + a + '+×' + b + ' → ' + (n < 20 ? '×' + n : 'no kill'); });
  ok(p1 === 51 && t3 === 43 && need === 6 && G.dmgOf(6, 9) === 39, '1c. phase 2 at 51, T3 at 43: Bounce ×' + need + ' (39) + the Shell Shot; by phase 1\'s counts: ' + tab.join(', ')); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const RD = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_fb2_read.json')));
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [], pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-gb-route', 'risky'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(RD => {
    const W = window.__glpb, ev = window.__tot.v111.ev, el = document.getElementById('gl-route'); W.show();
    const heads = [...el.querySelectorAll('.glhead b')].map(b => b.textContent);
    W.click('fb2:line'); const prof = ev("typeof gbChgProf === 'function' && gbChgProf() ? gbChgProf().id : null");
    window.__tlLeadOff = true;     // v325: the node twin (2c) has no new-plan lead: the page's v324 reach
    ev('psPD = () => [[-1, 0.25], [0, 0.5], [1, 0.25]]; earliestPress = now => now + 1800; playBeeps = () => true; cancelBeeps = () => {}; 0');
    const g = W.G('fb2'); g.c0 = performance.now() - 60 * 33.367; g.rate = 33.367;
    ev('window.__rd = ' + JSON.stringify(RD)); const locked = ev('gbChgLock({ fb2: { hyps: { pairs: window.__rd.pairs } } })');
    const want = parseInt(RD.truth.s61, 16) >>> 0, Hall = g.Hall || [], hit = Hall.filter(h => (h.s >>> 0) === want && h.nc === RD.truth.nc61 - 61);
    const phOk = hit.some(h => h.ph[0] === (RD.truth.ph[0] + 61) % 130 && h.ph[1] === (RD.truth.ph[1] + 61) % 220);
    return { heads, prof, locked, n: Hall.length, kept: (g.H || []).length, stateKept: hit.length > 0, phOk, plan: g.plan && { A: g.plan.A, p: g.plan.p }, H: (g.H || []).map(h => ({ s: h.s, nc: h.nc, ph: h.ph, w: h.w })), c0: g.c0,
      text: document.getElementById('gb-plan').textContent, status: document.getElementById('gb-status').textContent };
  }, RD);
  const order = ['Hallway Bowser', 'Final Bowser, phase 1', 'Final Bowser, phase 2'].map(n => r.heads.findIndex(h => h.startsWith(n)));
  ok(order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1])) && r.prof === 'fb2' && /Phase 2 HP 51/.test(r.status) && /×6/.test(r.status),
    '2a. the route: Hallway Bowser → Final Bowser phase 1 → phase 2; on phase 2 the reader reads with profile ' + r.prof + '; "' + r.status.split('\n').pop().slice(0, 120) + '"');
  ok(r.locked && r.stateKept && r.phOk && r.n >= 100, '2b. Any%\'s reader\'s lock on the render handed to the route: ' + r.n + ' states (' + RD.pairs.length + ' pairs x their phases), the true state at the confirm + 61 and its phases among them; the plan: release on frame ' + (r.plan && r.plan.A) + ', ' + (r.plan ? Math.round(100 * r.plan.p) : '-') + ' %');
  // 2c. the same plan in node (the module in a vm, the same states and clock)
  { const vm = require('vm'), ctx = { GLB: G, console, Math, JSON, Object, Array, Map, Set, Uint8Array, Float32Array, Float64Array, performance: { now: () => 0 }, psPD: () => [[-1, 0.25], [0, 0.5], [1, 0.25]], FRAME: 33.367 };
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(H, 'charge_live', 'glpb_live.js'), 'utf8'), ctx);
    ctx.__H = r.H; const A = vm.runInContext(`(() => { const g = GB.fb2 = gbNew('fb2'); g.c0 = -60 * 33.367; g.rate = 33.367; g.H = __H; g.Hall = __H; g.turn = 0; g.lockT = 0; gbFb2Plan(g, 0); return g.plan && g.plan.A; })()`, ctx);
    const Ab = vm.runInContext(`(() => { const g = GB.fb2; return g.plan && g.plan.p; })()`, ctx);
    ok(A != null && r.plan && A === r.plan.A && Math.abs(Ab - r.plan.p) < 1e-9, '2c. the module in node plans the T2 release on the same states and clock: frame ' + A + ', ' + Math.round(100 * Ab) + ' % (the page: ' + (r.plan && r.plan.A) + ')'); }
  ok(!errs.length, '2d. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
