/* ChargeTime v315: Glitchless - General Guy's bomb on T5: the beep for the A that closes his last text box (charge_live/gl_bounce.js ggSim /
 * ggPlan, glpb_live.js gbBombPlan; README "v315").
 *  1. pure (node):
 *     a. General Guy's roll on 13 emulator runs (fixtures/glpb_gg_rolls.json: Electro Dash's A 357-422, the text read slowly, hurried, mashed
 *        every 6 frames, the closing A 782-990): GLB.ggSim gives the roll's frame (the close + 27) and value every time;
 *     b. the planner with T5's state known: quick (the best frame within 1 s of page 2's likely end) and sure (85 %);
 *  2. the page: T5 relocked and pressed -> the bomb's beep planned (gbBomb), the status line, the select kept; the General Guy row says the
 *     bulb is not used.
 * usage: node test_v315_gg_bomb.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const G = require(path.join(H, 'charge_live', 'gl_bounce.js')), C5 = { v: 75, H0: 52, P: 39, B: 4 }, PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_gg_rolls.json'))); let good = 0; const vals = [];
  for (const x of F.cases) { const r = G.ggSim({ s: x.s0, nc: x.nc }, 0, C5, x.sc, x.roll[0], 1); if (x.close + 27 === x.roll[0] && r.v[0] === x.roll[1]) good++; vals.push(x.roll[1]); }
  ok(good === F.cases.length && F.cases.length >= 13, '1a. General Guy\'s roll = the emulator\'s on ' + good + ' / ' + F.cases.length + ' runs (the closing A + 27; values ' + vals.join(',') + ': ' + vals.filter(v => v >= 60).length + ' bombs)'); }
{ const res = {}; for (const [k, o] of [['quick', { aim: 0.99, w: 30 }], ['sure', { aim: 0.85, w: 300 }]]) { let s = 7; const ps = [], ws = [];
    for (let t = 0; t < 12; t++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const P = G.ggPlan([{ s, nc: t % 24, w: 1 }], 0, 10, C5, PD, Object.assign({ seed: t + 1 }, o)); ps.push(P.p); ws.push(P.wait / 30); }
    ps.sort((a, b) => a - b); ws.sort((a, b) => a - b); res[k] = { p: ps[6], hold: ws[6] }; }
  ok(res.quick.p > 0.55 && res.sure.p >= 0.8 && res.quick.hold <= 1, '1b. T5 known: quick ' + Math.round(100 * res.quick.p) + ' % (holding ' + res.quick.hold.toFixed(1) + ' s past page 2\'s likely end), sure ' + Math.round(100 * res.sure.p) + ' % (' + res.sure.hold.toFixed(1) + ' s); blind 40 %'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const S0 = 0x0dd6a11e, NC = 7; let anchor = S0; { const MUL = 0x5D588B65; let inv = MUL; for (let i = 0; i < 5; i++) inv = Math.imul(inv, (2 - Math.imul(MUL, inv)) >>> 0) >>> 0; for (let i = 0; i < 5000; i++) anchor = Math.imul((anchor - 1) >>> 0, inv) >>> 0; }
  const E = []; { let s = S0, nc = NC; for (let f = 0; f < 600; f++) { if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f, d: true }); if (r[1] >= 70) E.push({ f: f + 24, d: false }); nc = f + (r[1] >= 70 ? 48 : 24); } s = G.rint(s, 1)[0]; } }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [], pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async ([anchor, E]) => {
    const T = window.__tot, W = window.__glpb, FR = T.v111.ev('consoleRate()'); W.click('gg:0');     // the route on General Guy T5
    const g = W.G('gg'), T0 = performance.now() - 650 * FR; g.anchors = [anchor >>> 0]; g.anchorT = T0 - 1; g.st = 'battle'; g.turn = 0; g.stretch = 0; g.lead = 0; g.ev0 = null; g.lastEvT = null; g.evN = 0;
    const X = E.filter(e => e.f < 598).map(e => ({ t: T0 + (e.f + 1 + 5.2) * FR, b: T0 + (e.f + 1) * FR, draw: e.d, shine: null, c: 0.9 })); T.v111.ev('CPH.ev.push(...' + JSON.stringify(X) + '); CPH.nEv += ' + X.length);
    W.frame(performance.now(), true); await new Promise(z => setTimeout(z, 300));
    const plan = g.plan && { need: g.plan.need, p: g.plan.p }; if (!g.plan) return { plan }; const s0 = document.getElementById('gb-ggbomb'); s0.value = 'quick'; s0.dispatchEvent(new Event('change'));
    g.plan.tPress = performance.now() - 13000; W.frame(performance.now(), true); await new Promise(z => setTimeout(z, 100));
    const log = T.v106.SLOG.filter(e => e.ev === 'gbBomb'), rows = [...document.querySelectorAll('#gl-route li')].map(e => e.textContent);
    const sel = document.getElementById('gb-ggbomb'); sel.value = 'sure'; sel.dispatchEvent(new Event('change'));
    return { plan, net: g.bomb && g.bomb.net, bomb: g.bomb && { p: g.bomb.p, hold: g.bomb.hold, beeped: g.bomb.beeped, inS: (g.bomb.tPress - performance.now()) / 1000 }, log: log.map(e => [e.mode, e.p]), status: document.getElementById('gb-status').textContent, row: rows.find(x => /General Guy/.test(x)), noNote: !rows.some(x => /throws the bomb|costs a turn/.test(x)),     /* v338: v326.2 put the route column in the runner's words (the General Guy note gone) */ kept: localStorage.getItem('tot-gb-ggbomb') };
  }, [anchor, E]);
  ok(r.plan && r.plan.need === 6 && r.bomb && typeof r.net === 'number' && r.bomb.p > 0.4 && r.bomb.inS > 5 && /General Guy's bomb: close his last box on the beep/.test(r.status) && /^General Guy "Chaaarge!"$/.test(r.row || '') && r.noNote && r.kept === 'sure',
    '2a. T5 planned (×' + (r.plan && r.plan.need) + ', ' + (r.plan ? Math.round(100 * r.plan.p) : '-') + ' %); after the press the bomb\'s beep (quick): ~' + (r.bomb ? Math.round(100 * r.bomb.p) : '-') + ' %, in ' + (r.bomb ? r.bomb.inS.toFixed(0) : '-') + ' s, hold ' + (r.bomb ? r.bomb.hold.toFixed(1) : '-') + ' s, expected ' + (r.net != null ? r.net.toFixed(1) : '-') + ' s, beeped ' + (r.bomb && r.bomb.beeped) + '; the row: ' + (r.row || '').slice(0, 90) + '…; the select kept (' + r.kept + ')');
  ok(!errs.length, '2b. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
