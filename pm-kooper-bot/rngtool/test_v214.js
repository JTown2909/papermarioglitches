/* v214 (the runner: "yes add press A to final bowser too"): Press A on the Normal Boots Goombario Final Bowser Charge turns (T2 / T3).
 * fixtures/nbg_turns.json: the emulator T2 turns with Goombario's box closed with A (P) and left to run out, the true state at frame 61.
 *  A. fb2BoxLucky (his Charge once, then a frame at a time) = the model's own turn for every box A frame, and the emulator's outcome at
 *     the real (G, P) / run-out.
 *  B. the flow on the page with Press A: the lock plans nothing before his confirm (confirm whenever); the bar hiding opens his box
 *     (no route move) and plans the box A on G + 73 .. G + 132 at a frame the model has Bowser miss; the bar coming back reads the A
 *     (NB_BACK_H) and moves the route to T3 with the box A in the states.
 *  C. Wait it out (the setting) keeps v208's flow: the bar hiding is the confirm and moves the route.
 *  D. a box plan on 60 hypotheses is fast enough to beep.
 * usage: PAGE=... node test_v214.js */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), N = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_turns.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const runs = X.runs.filter(r => r.move === 'charge').map(r => {
  const s = r.s.map(h => parseInt(h, 16) >>> 0);
  for (let p2 = 0; p2 < 220; p2++) for (let p1 = 0; p1 < 130; p1++) {
    const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: X.vars, ph: [p1, p2], trace: true });
    let k = 0; while (k < s.length && o.trace[k] === s[k]) k++;
    if (k === s.length) return Object.assign({}, r, { ph: [p1, p2], s61: s[61 - 13], nc61: o.coins.map(c => c[0]).find(f => f >= 61), lucky: o.lucky });
  }
  return null;
}).filter(Boolean);
(async () => {
  ok(runs.length >= 4 && runs.some(r => r.P != null) && runs.some(r => r.P == null), 'the fixture\'s Charge turns: ' + runs.length + ' (' + runs.filter(r => r.P != null).length + ' closed with A)');
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE); await p.waitForTimeout(300);
  const res = await p.evaluate(async ({ runs, vars }) => {
    const T = window.__tot, ev = T.v111.ev; window.__nbgVars = vars;
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba'], ['s-nbcc', 'cancel']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    const step = t => T.RT().findIndex(s => s.nbg === t), out = { A: [], B: null, C: null, D: null };
    // A
    for (const r of runs) { window.__r = r; T.setStep(step(2));
      out.A.push(ev(`(() => { const r = window.__r, z = fb2Nbg(), h = { s: r.s61, nc: r.nc61, ph: r.ph, w: 1, f0: 61 }, F = [[true, true, 1]]; FB2.boxC = null;
        const P0 = r.G + 60, P1 = r.G + 140, L = fb2BoxLucky(h, r.G, P0, P1, F, z)[0]; let same = 0, n = 0;
        for (let P = P0; P <= P1; P++) { const m = NBG.turn({ s: r.s61, nc: r.nc61, inst: [] }, 61, { move: 'charge', G: r.G, P: fb2BoxIn(r.G, P), vars: window.__nbgVars, ph: r.ph }); n++; if ((m.lucky && fb2NbgGoal(z, m.atk) ? 1 : 0) === L[P - P0]) same++; }
        const at = r.P != null ? L[r.P - P0] : L[r.G + 133 - P0];
        return { file: r.file, P: r.P, same, n, at, emu: r.hpEnd > 0 }; })()`)); }
    // B: the flow
    const r = runs.find(x => x.P != null) || runs[0]; window.__r = r; T.setStep(step(2));
    ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1, f0: 61 }]; FB2.on = true; FB2.plan = null; FB2.box = null; FB2.boxC = null; FB2.pObs = null; FB2.nbgStepT = null; CHG.trig = { t: performance.now() - (window.__r.G - 60) * fb2Rate() }; window.__noKeyLater = true;`);
    const B = {}; B.pre = ev('fb2PlanP()'); B.msg = T.st.msg;
    const tHide = ev(`CHG.trig.t + (window.__r.G + FB2_NBG_HIDE - 16) * fb2Rate()`), n0 = T.SLOG.length;
    ev(`fb2NbgHide(${tHide}, 3000)`); for (let i = 0; i < 200 && ev('FB2.box && FB2.box.prep'); i++) await new Promise(r => setTimeout(r, 20)); B.stepAfterHide = T.step() === step(2); B.box = ev('FB2.box && { combos: FB2.box.combos.length, gch: !!FB2.box.gch }'); B.plan = ev('FB2.plan && { k: FB2.plan.k, pp: FB2.plan.pp, p: FB2.plan.p, win: FB2.plan.win, lever: FB2.plan.lever, none: FB2.plan.none, ms: FB2.plan.ms, kFirst: FB2.plan.kFirst }');
    if (B.plan && B.plan.k != null) { const m = NBG.turn({ s: r.s61, nc: r.nc61, inst: [] }, 61, { move: 'charge', G: r.G, P: B.plan.k >= r.G + 73 && B.plan.k <= r.G + 132 ? B.plan.k : null, vars, ph: r.ph }); B.model = m.lucky; }
    const kA = B.plan && B.plan.k != null ? B.plan.k : r.G + 100;
    ev(`fb2BoxTick(CHG.trig.t + (${kA} + NB_BACK_H - 16) * fb2Rate(), true)`); ev(`fb2BoxTick(CHG.trig.t + (${kA} + NB_BACK_H - 16 + 4) * fb2Rate(), true)`);
    B.to = T.RT()[T.step()].nbg; B.boxA = T.SLOG.slice(n0).filter(e => e.ev === 'fb2BoxA').map(e => ({ A: e.A, K: e.K, how: e.how, err: e.err }));
    { const e = T.SLOG.slice(n0).find(x => x.ev === 'fb2P'); B.t7 = e ? { pLucky: e.pLucky } : null; } out.B = B;
    // C: wait it out
    { const e = document.getElementById('s-nbcc'); e.value = 'wait'; e.dispatchEvent(new Event('change')); }
    T.setStep(step(2)); ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1, f0: 61 }]; FB2.on = true; FB2.plan = null; FB2.box = null; FB2.pObs = null; FB2.nbgStepT = null; CHG.trig = { t: performance.now() - (window.__r.G - 60) * fb2Rate() };`);
    ev(`fb2NbgHide(CHG.trig.t + (window.__r.G + FB2_NBG_HIDE - 16) * fb2Rate(), 3000)`); out.C = { to: T.RT()[T.step()].nbg, box: ev('!!FB2.box') };
    // D: 60 hypotheses
    { const e = document.getElementById('s-nbcc'); e.value = 'cancel'; e.dispatchEvent(new Event('change')); }
    T.setStep(step(2)); ev(`FB2.hyps = Array.from({ length: 60 }, (_, i) => ({ s: (window.__r.s61 + i * 2654435761) >>> 0, nc: window.__r.nc61 + (i % 24), ph: [(window.__r.ph[0] + i) % 130, (window.__r.ph[1] + 3 * i) % 220], w: 1 / 60, f0: 61 })); FB2.on = true; FB2.plan = null; FB2.box = null; FB2.boxC = null; FB2.pObs = null; FB2.nbgStepT = null; CHG.trig = { t: performance.now() - (window.__r.G - 60) * fb2Rate() };`);
    // the longest main-thread hold while his box's runs are made (between pictures), the time to the plan, a replan
    let t = performance.now(), hold = 0; ev(`fb2NbgHide(CHG.trig.t + (window.__r.G + FB2_NBG_HIDE - 16) * fb2Rate(), 3000)`); hold = performance.now() - t;
    while (ev('FB2.box && FB2.box.prep') && performance.now() - t < 20000) { const a = performance.now(); await new Promise(r => setTimeout(r, 0)); const g = performance.now() - a; if (g > hold) hold = g; }
    const toPlan = Math.round(performance.now() - t); t = performance.now(); ev('fb2PlanP()'); out.D = { hold: Math.round(hold), toPlan, replan: Math.round(performance.now() - t), states: ev('FB2.plan && FB2.plan.states'), k: ev('FB2.plan && (FB2.plan.k != null ? FB2.plan.k : FB2.plan.none)') };
    return out;
  }, { runs, vars: X.vars }).catch(e => ({ err: String(e) }));
  if (res.err) { console.log(res.err); process.exit(1); }
  for (const a of res.A) ok(a.same === a.n && a.at === (a.emu ? 1 : 0), 'A. ' + a.file + (a.P != null ? ' (box A on G + ' + (a.P - runs.find(x => x.file === a.file).G) + ')' : ' (box ran out)') + ': the frame-at-a-time box run = the model on ' + a.same + ' / ' + a.n + ' box A frames; at the real one the page has Bowser ' + (a.at ? 'miss' : 'hit') + ', the emulator ' + (a.emu ? 'missed' : 'hit'));
  const B = res.B; console.log('B.', JSON.stringify(B));
  ok(B.pre && B.pre.box === 'wait' && /Confirm Goombario's Charge whenever/.test(B.msg || ''), 'B. Press A: the lock plans nothing before his confirm ("' + (B.msg || '').slice(0, 60) + '")');
  ok(B.stepAfterHide && B.box && B.box.combos >= 2 && B.box.gch, 'B. the bar hiding opens his box (the route stays on T2; ' + (B.box && B.box.combos) + ' confirm frames held; his rays\' read started)');
  ok(B.plan && B.plan.lever === 'boxA' && B.plan.k != null && B.model === true, 'B. the box A plan: +' + (B.plan && B.plan.k) + ' (G + ' + (B.plan && B.plan.k - runs.find(x => x.P != null).G) + ', perfect press ' + (B.plan && B.plan.pp) + ', window ' + (B.plan && B.plan.win) + '); the model: Bowser ' + (B.model ? 'misses' : 'hits') + ' there');
  ok(B.to === 3 && B.boxA.length === 1 && B.boxA[0].how === 'bar' && Math.abs(B.boxA[0].err) <= 0.5 && B.t7 && B.t7.pLucky > 0.5, 'B. the bar back reads the box A (' + JSON.stringify(B.boxA) + ') and moves the route to T3, the turn\'s states from that A (dodge share ' + JSON.stringify(B.t7) + ')');
  ok(res.C.to === 3 && !res.C.box, 'C. Wait it out: the bar hiding is the confirm (route on T' + res.C.to + ', no box)');
  ok(res.D.hold < 80 && res.D.toPlan < 2500 && res.D.replan < 400 && res.D.k != null, 'D. 60 made-up hypotheses (40 planned on): the page held at most ' + res.D.hold + ' ms at a time while his box\'s runs were made, the plan after ' + res.D.toPlan + ' ms (' + res.D.k + '), a replan ' + res.D.replan + ' ms');
  // E. v221 (console 18:29: 1182 seeds at the lock, the box A's states 75302, the page held 6.5 s): the box A on a 1182-seed lock
  const E = await p.evaluate(async () => { const T = window.__tot, ev = T.v111.ev, step = t => T.RT().findIndex(s => s.nbg === t); T.setStep(step(2)); const r = window.__r;
    ev(`FB2.hyps = Array.from({ length: 1182 }, (_, i) => ({ s: (window.__r.s61 + i * 2654435761) >>> 0, nc: window.__r.nc61 + (i % 24), ph: [(window.__r.ph[0] + i) % 130, (window.__r.ph[1] + 3 * i) % 220], w: 1 / 1182, f0: 61 })); FB2.on = true; FB2.plan = null; FB2.box = null; FB2.boxC = null; FB2.pObs = null; FB2.nbgStepT = null; CHG.trig = { t: performance.now() - (window.__r.G - 60) * fb2Rate() };`);
    ev(`fb2NbgHide(CHG.trig.t + (window.__r.G + FB2_NBG_HIDE - 16) * fb2Rate(), 3000)`); for (let i = 0; i < 300 && ev('FB2.box && FB2.box.prep'); i++) await new Promise(z => setTimeout(z, 20));
    const kA = window.__r.G + 100, t0 = performance.now(); ev(`fb2BoxTick(CHG.trig.t + (${kA} + NB_BACK_H - 16) * fb2Rate(), true)`); ev(`fb2BoxTick(CHG.trig.t + (${kA} + NB_BACK_H - 16 + 4) * fb2Rate(), true)`);
    return { ms: Math.round(performance.now() - t0), to: T.RT()[T.step()].nbg }; });
  console.log('E.', JSON.stringify(E));
  ok(E.to === 3 && E.ms < 800, 'E. v221: the box A on a 1182-seed lock builds the turn\'s states in ' + E.ms + ' ms (v214: 6.5 s on console)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
