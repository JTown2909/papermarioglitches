/* ChargeTime v313: Glitchless - Lava Piranha's Bow route (charge_live/gl_bounce.js lpCarry / carryWeigh, glpb_live.js; README "v313").
 *  1. pure (node):
 *     a. the Bow route's chains on the emulator (fixtures/glpb_chains.json, cfg lpb1-3: T1 A + 47, first hit 6; T2 A + 48 after Outta
 *        Sight, the kill at the HP left; T3 phase 2 A + 48, first hit 8 with Ice Power): GLB.bounces = the emulator's hits;
 *     b. the phase 1 kill carried to T3's menu (fixtures/glpb_lp_carry.json: 5 emulator runs, the kill on the chain's last hit and before it):
 *        GLB.lpCarry gives the menu's frame and seed exactly;
 *     c. the odds with T3's state known: the share of A frames giving 7+ / 6+, the best press with the default spread;
 *  2. the page (Bow selected): T2's coin starts (a state's own, the anchor 0-20000 draws back) -> the T2 plan; the press passed -> the
 *     carried T3 candidates (gbCarry); T3's own starts -> the carried relock puts the true state on top -> the T3 x7 plan and its beeps.
 * usage: node test_v313_glitchless_bow.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const G = require(path.join(H, 'charge_live', 'gl_bounce.js')), hex = s => (s >>> 0).toString(16).padStart(8, '0');
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_chains.json'))), cs = F.cases.filter(c => /^lpb/.test(c.cfg)); let good = 0;
  for (const c of cs) { const h = G.bounces({ s: parseInt(c.seed, 16), nc: c.nc }, c.d, F.cfg[c.cfg]); if (h === c.hits) good++; }
  const by = {}; cs.forEach(c => { by[c.cfg] = (by[c.cfg] || 0) + 1; }); const d3 = cs.filter(c => c.cfg === 'lpb3').map(c => c.dmg[0]);
  ok(cs.length >= 45 && good === cs.length && d3.every(x => x === 8) && F.cfg.lpb1.H0 === 47 && F.cfg.lpb2.H0 === 48 && F.cfg.lpb3.H0 === 48,
    '1a. the Bow route on the emulator: ' + good + ' / ' + cs.length + ' chains (' + Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ') + '); T1 A + 47, T2 / T3 A + 48; phase 2\'s first hit 8 every time'); }
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_lp_carry.json'))); let good = 0; const fr = [];
  for (const c of F.cases) { const r = G.lpCarry({ s: parseInt(c.s0, 16), nc: c.nc }, c.A, c.c); if (r && r.f === c.menu && hex(r.s) === c.s_menu && r.kill) good++; fr.push(c.menu - c.A); }
  ok(good === F.cases.length && F.cases.length >= 5, '1b. the phase 1 kill carried to T3\'s menu: ' + good + ' / ' + F.cases.length + ' emulator runs exact (the menu ' + [...new Set(fr)].join(' / ') + ' frames after the target A)'); }
{ const c = { v: 70, H0: 48, P: 39, B: 8, hp: 40 }, PD = [[-1, 0.25], [0, 0.5], [1, 0.25]]; let s = 99, n = 0, f7 = 0, f6 = 0; const best = [], e70 = [];
  for (let t = 0; t < 24; t++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const o = { s, nc: t % 24, w: 1 }, T = G.table([o], 0, 60, 900, c), C = G.chances([o], T, 7, PD);
    for (let i = 1; i <= 900; i++) { n++; if (T[0][i] >= 7) f7++; if (T[0][i] >= 6) f6++; } best.push(Math.max(...C.p)); const i7 = [...C.p].findIndex(p => p >= 0.7); e70.push(i7 < 0 ? 99 : i7 / 30); }
  e70.sort((a, b) => a - b);
  ok(Math.abs(f7 / n - 0.10) < 0.03 && Math.abs(f6 / n - 0.31) < 0.05 && e70[12] < 5, '1c. T3 with the state known: ' + Math.round(100 * f7 / n) + ' % of A frames give 7+, ' + Math.round(100 * f6 / n) + ' % 6+; the default press spread reaches 70 % at a median ' + e70[12].toFixed(1) + ' s, its best in 30 s ' + Math.round(100 * best.sort((a, b) => a - b)[12]) + ' %'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  // the truth: T2's target-screen state (seed, coin tick) on the stream, its coin's starts; the anchor 7000 draws back
  const S0 = 0x5a17c0de, NC = 9, c2 = { v: 70, H0: 48, P: 39, B: 6, hp: 20 }; let anchor = S0; { const MUL = 0x5D588B65; let inv = MUL; for (let i = 0; i < 5; i++) inv = Math.imul(inv, (2 - Math.imul(MUL, inv)) >>> 0) >>> 0; for (let i = 0; i < 7000; i++) anchor = Math.imul((anchor - 1) >>> 0, inv) >>> 0; }
  const starts = (o, n) => { const E = []; let s = o.s >>> 0, nc = o.nc; for (let f = 0; f < n; f++) { if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f, d: true }); if (r[1] >= 70) E.push({ f: f + 24, d: false }); nc = f + (r[1] >= 70 ? 48 : 24); } s = G.rint(s, 1)[0]; } return E.filter(e => e.f < n).sort((a, b) => a.f - b.f); };
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [], pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-gb-lp', 'bow'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async ([S0, NC, anchor, E2]) => {
    const T = window.__tot, W = window.__glpb, FR = T.v111.ev('consoleRate()'); W.click('lp:1');     // the route on Lava Piranha T2 (Mario first: the 1st stretch bounces)
    const g = W.G('lp'), now = performance.now(), T0 = now - 650 * FR; g.anchors = [anchor >>> 0]; g.anchorT = T0 - 1; g.st = 'battle'; g.turn = 1; g.stretch = 0; g.ev0 = null; g.lastEvT = null; g.evN = 0;
    const push = (E, t0) => { const X = E.map(e => ({ t: t0 + (e.f + 1 + 5.2) * FR, b: t0 + (e.f + 1) * FR, draw: e.d, shine: null, c: 0.9 })); T.v111.ev('CPH.ev.push(...' + JSON.stringify(X) + '); CPH.nEv += ' + X.length); };
    push(E2, T0); W.frame(performance.now(), true); await new Promise(z => setTimeout(z, 300));
    const P2 = g.plan && { A: g.plan.A, p: g.plan.p, need: g.plan.need, g0: g.L.g0 }, T0b = g.T0;
    if (!g.plan) return { P2, text: document.getElementById('gb-plan').textContent, st: g.st, turn: g.turn, stretch: g.stretch, anchors: g.anchors, log: T.v106.SLOG.filter(e => /^gb/.test(e.ev)).map(e => JSON.stringify(e).slice(0, 200)) };
    g.plan.tPress = performance.now() - 13000; W.frame(performance.now(), true);     // the press passed (+12 s): the carry
    const carried = g.carry ? g.carry.cands.length : 0, turn = g.turn;
    return { P2, T0b, carried, turn, need3: W.turns('lp')[2].need, B3: W.turns('lp')[2].c.B, FR, cands: g.carry ? g.carry.cands.slice(0, 2000).map(c => [c.s, c.nc, c.w, c.at]) : [] };
  }, [S0, NC, anchor, starts({ s: S0, nc: NC }, 600)]);
  if (!r.P2) console.log(JSON.stringify(r).slice(0, 1500));
  ok(r.P2 && r.P2.need === 5 && r.carried > 0 && r.turn === 2 && r.need3 === 7 && r.B3 === 8, '2a. Bow: T2 relocked and planned (×' + (r.P2 && r.P2.need) + ', ' + (r.P2 ? Math.round(100 * r.P2.p) : '-') + ' %, A ' + (r.P2 && r.P2.A) + '); after its press ' + r.carried + ' carried T3 candidates; T3 ×' + r.need3 + ' at a first hit ' + r.B3);
  if (r.P2 && r.carried) {
    // the truth pressed on the plan's frame: the true state at T2's frame 0 is S0 at the stretch's frame (g0 - first draw's own frame)
    const first = starts({ s: S0, nc: NC }, 600).find(e => e.d).f, off = -first - 5, tr = G.lpCarry({ s: S0, nc: NC }, r.P2.A - off, c2);     // the page's frames run from its first start's flash (page = true - first - 5.2, the relock's integer fit: - 5)
    const at = tr.f + off, cand = r.cands.find(c => c[0] === tr.s && c[3] === at);
    if (process.env.DBG) console.log('truth at', at, hex(tr.s), 'A', r.P2.A, 'g0', r.P2.g0, 'first', first, 'cand ats', [...new Set(r.cands.map(c => c[3]))].slice(0, 9), 'same seed', r.cands.filter(c => c[0] === tr.s).map(c => c[3]));
    const r2 = await pg.evaluate(async ([E3, at]) => {
      const T = window.__tot, W = window.__glpb, FR = T.v111.ev('consoleRate()'), g = W.G('lp'), T0 = g.carry.T0;
      const X = E3.map(e => ({ t: T0 + (e.f + at + 5.2) * FR, b: T0 + (e.f + at) * FR, draw: e.d, shine: null, c: 0.9 }));     // T3's menu starts (on T2's clock + the gap)
      g.evN = 0; T.v111.ev('CPH.ev.push(...' + JSON.stringify(X) + '); CPH.nEv += ' + X.length); W.frame(performance.now(), true); await new Promise(z => setTimeout(z, 300));
      const log = T.v106.SLOG.filter(e => /^gb(Relock|Carry|Plan)/.test(e.ev)).map(e => [e.ev, e.carried, e.top, e.need, e.p]);
      return { kind: g.L && g.L.kind, top: g.S && g.S[0] && [g.S[0].s, g.S[0].w], plan: g.plan && { need: g.plan.need, p: g.plan.p }, text: document.getElementById('gb-plan').textContent, log };
    }, [starts({ s: tr.s, nc: tr.nc }, 240), at]);
    const q = G.idle({ s: tr.s, nc: tr.nc }, 0);
    ok(!!cand && r2.kind === 'carry' && r2.plan && r2.plan.need === 7 && /T3 Bounce ×7 needed/.test(r2.text), '2b. the true T3 state among the carried (' + (cand ? 'yes' : 'no') + '); 8 s of T3\'s starts -> the carried relock (' + r2.kind + '), top ' + (r2.top ? Math.round(100 * r2.top[1]) + ' %' : '-') + ' -> ' + r2.text);
  }
  ok(!errs.length, '2c. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
