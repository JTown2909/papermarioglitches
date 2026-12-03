/* v208: the Normal Boots Goombario Final Bowser route's Close Call turns on the page (fb2_live.js nbg; charge_live/nbg_model.js).
 * From the emulator turns of fixtures/nbg_turns.json (the true seed at the rays' end, frame 61, as the T6 reader's lock gives it):
 *  A. the page's own frame model and Bowser's turn (fb2Idle + fb2AInbg, the route's turn and lever) give the emulator's outcome at
 *     Goombario's real confirm (Bowser misses / hits), Do Nothing and his Charge alike;
 *  B. the page's plan on that one true state (fb2PlanP) aims at a frame where the model has Bowser miss (a perfect press 75 %+: the
 *     plan weighs console lag 0 / 1 as 75 / 25, so a 1-frame window is 75 %);
 *  D. a Goombario Charge plan is fast enough to beep (v208's first build took ~2 s); E. NBG.turnMulti = NBG.turn per vars.
 *  F. T5: T4's dodge states carried through the Jelly read (fb2NbgJelly) give the emulator's wave outcome and a plan on a dodged wave.
 *  C. the confirm (Do Nothing off the Strategies box; his Charge off the status bar hiding, fb2NbgHide) moves the route to the next turn,
 *     and keeps the dodge states' attack for the next turn's flags (FB2.nbgLast).
 * usage: PAGE=... node test_v208.js */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), N = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_turns.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// the true state at frame 61 of each run (its bolt phases fitted as test_nbg_model.js does)
const runs = X.runs.filter(r => r.P == null).map(r => {
  const s = r.s.map(h => parseInt(h, 16) >>> 0);
  for (let p2 = 0; p2 < 220; p2++) for (let p1 = 0; p1 < 130; p1++) {
    const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, vars: X.vars, ph: [p1, p2], trace: true });
    let k = 0; while (k < s.length && o.trace[k] === s[k]) k++;
    if (k === s.length) return Object.assign({}, r, { ph: [p1, p2], s61: s[61 - 13], nc61: o.coins.map(c => c[0]).find(f => f >= 61), lucky: o.lucky });
  }
  return null;
}).filter(Boolean);
(async () => {
  ok(runs.length === 12, 'the 12 emulator turns with the box left to run out (Headbonk included), their bolt phases fitted');
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); await p.waitForTimeout(500);
  const res = await p.evaluate(({ runs, vars }) => {
    const T = window.__tot, ev = T.v111.ev; window.__nbgVars = vars;
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba'], ['s-nbcc', 'wait']]) {     // (v214: Wait it out is this test's flow; Press A: test_v214)
      const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    const step = t => T.RT().findIndex(s => s.nbg === t && !s.nbgGoal), out = [];     // (v225: the v223 route's T5 / T6 are goal turns, test_v225b)
    for (const r of runs) { if (step(r.move === 'charge' ? 2 : r.move === 'headbonk' ? 4 : 6) < 0) continue;     // v223: the runner's new phase 2 has no T5-T8 steps (Do Nothing turns not on the route now)
      T.setStep(step(r.move === 'charge' ? 2 : r.move === 'headbonk' ? 4 : 6)); window.__r = r;
      const a = ev(`(() => { const r = window.__r, z = fb2Nbg(), S = { s: r.s61, nc: r.nc61 }; fb2Idle(S, 61, r.G, r.ph); return fb2AInbg(S, r.G, r.ph, true, true, z); })()`);
      ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.plan = null; CHG.trig = { t: performance.now() }; window.__noKeyLater = true;`);
      const pl = ev(`fb2PlanP(window.__r.G - 40)`);
      out.push({ file: r.file, move: r.move, G: r.G, emu: r.hpEnd > 0, page: a.lucky, atk: a.atk, cc: a.cc, plan: pl && { k: pl.k, pp: pl.pp, p: pl.p, none: pl.none, win: pl.win } });
    }
    // C: Do Nothing on T6 -> T7; Goombario's Charge on T2 -> T3 (the bar hide)
    const C = {};
    for (const [t, move] of [[2, 'charge']]) {     // (v223: no T6 Do Nothing step)
      const r = runs.find(x => x.move === move && x.lucky) || runs.find(x => x.move === move); window.__r = r;
      T.setStep(step(t)); ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.pObs = null; CHG.trig = { t: performance.now() - 5000 };`);
      const n0 = T.SLOG.length, tObs = ev(`CHG.trig.t + (window.__r.G - 16) * fb2Rate()`);
      if (move === 'charge') { ev(`fb2Confirm(${tObs})`); const still = T.step(); ev(`fb2NbgHide(${tObs} + (FB2_NBG_HIDE) * fb2Rate(), 2000)`); C[t] = { still: still === step(t), to: T.step(), want: step(t) + 1, last: ev('FB2.nbgLast'), ev: T.SLOG.slice(n0).map(e => e.ev) }; }
      else { ev(`fb2Confirm(${tObs}, window.__r.G)`); C[t] = { to: T.step(), want: step(t) + 1, last: ev('FB2.nbgLast'), ev: T.SLOG.slice(n0).map(e => e.ev) }; }
    }
    // D: a Goombario Charge plan on 900 hypotheses (an e2e lock's size) and its replan a moment later: their times
    T.setStep(step(2)); const r0 = runs.find(x => x.move === 'charge'); window.__r = r0;
    ev(`FB2.hyps = Array.from({ length: 900 }, (_, i) => ({ s: (window.__r.s61 + i * 2654435761) >>> 0, nc: window.__r.nc61 + (i % 24), ph: [(window.__r.ph[0] + i) % 130, (window.__r.ph[1] + 3 * i) % 220], w: 1 / 900 })); FB2.on = true; FB2.plan = null; FB2.nbgC = null; CHG.trig = { t: performance.now() };`);
    const D = {}; let t = performance.now(); ev(`fb2PlanP(window.__r.G - 40)`); D.first = Math.round(performance.now() - t);
    t = performance.now(); ev(`fb2PlanP(window.__r.G - 30)`); D.replan = Math.round(performance.now() - t);
    return { out, C, D };
  }, { runs, vars: X.vars });
  for (const o of res.out) ok(o.page === o.emu, 'A. ' + o.file + ' (' + o.move + ' on +' + o.G + '): the page has Bowser ' + (o.page ? 'miss' : 'hit') + ' (' + o.atk + ', roll ' + o.cc + '), the emulator ' + (o.emu ? 'missed' : 'hit'));
  for (const o of res.out) {
    const r = runs.find(x => x.file === o.file), k = o.plan && o.plan.k;
    const m = k != null ? (() => { const S = { s: r.s61, nc: r.nc61, inst: [] }; const t = N.turn(S, 61, { move: r.move, G: k, vars: X.vars, ph: r.ph }); return t.lucky; })() : null;
    ok(k != null && o.plan.pp >= 0.75 && m === true, 'B. ' + o.file + ': plan on +' + k + ' (perfect press ' + (o.plan ? o.plan.pp : '-') + ', window ' + (o.plan ? o.plan.win : '-') + '), the model: Bowser ' + (m ? 'misses' : 'hits') + ' there');
  }
  for (const [t, c] of Object.entries(res.C)) ok(c.to === c.want && c.last && c.last.t === +t && (t !== '2' || c.still), 'C. T' + t + ': the confirm' + (t === '2' ? ' (read off the bar hiding; the Strategies close ignored)' : '') + ' moves the route to the next turn, its attack kept for the flags ' + JSON.stringify(c.last) + ' ' + c.ev.filter(e => /^fb2/.test(e)).join(','));
  ok(res.D.first < 900 && res.D.replan < 250, 'D. a Goombario Charge plan on 900 hypotheses: ' + res.D.first + ' ms, its replan ' + res.D.replan + ' ms (v208 first build: ~2 s each)');
  // E: one run of his Charge for every flag (NBG.turnMulti) = a run per flag
  { const r = runs.find(x => x.move === 'charge'), vs = [X.vars, Object.assign({}, X.vars, { sinceSlam: 5 }), Object.assign({}, X.vars, { sinceClaw: 0 })];
    const S = { s: r.s61, nc: r.nc61, inst: [] }, m = N.turnMulti(S, 61, { move: 'charge', G: r.G, ph: r.ph }, vs), one = vs.map(v => N.turn(S, 61, { move: 'charge', G: r.G, ph: r.ph, vars: v }));
    ok(m.every((x, i) => x.cc === one[i].cc && x.atk === one[i].atk && x.ccAt === one[i].ccAt && x.S.s === one[i].S.s), 'E. turnMulti = turn for each of 3 vars (' + m.map(x => x.atk + ' ' + x.cc).join(', ') + ')'); }
  // F: T5 from carried states (fixtures/nbg_t5.json, 8 emulator turns with the wave likely): the true state 50 frames before the Jelly as
  // T4's one dodge state, the Jelly read (fb2NbgJelly), then the page's own Do Nothing outcome on the real G and its plan
  { const T5 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_t5.json'), 'utf8'));
    const fit = r => { const s = r.s.map(h => parseInt(h, 16) >>> 0); for (let p2 = 0; p2 < 220; p2++) for (let p1 = 0; p1 < 130; p1++) {
      const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, r.J0, { move: 'donothing', G: r.G, J: 0, vars: T5.vars, ph: [p1, p2], trace: true });
      let k = 0; while (k < o.trace.length && k < s.length && o.trace[k] === s[k]) k++; if (k === o.trace.length) return { ph: [p1, p2], o, s }; } return null; };
    const F5 = T5.runs.map(r => Object.assign({ r }, fit(r)));
    const p5 = await b.newPage(); p5.on('pageerror', e => errs.push(String(e))); await p5.goto('file://' + PAGE); await p5.waitForTimeout(500);
    const res5 = await p5.evaluate(({ F5, vars }) => { const T = window.__tot, ev = T.v111.ev; window.__nbgVars = vars;
      for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba'], ['s-nbcc', 'wait']]) {     // (v214: Wait it out is this test's flow; Press A: test_v214)
      const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
      const i5 = T.RT().findIndex(s => s.nbg === 5 && !s.nbgGoal), out = [];     // (v225: the v223 route's T5 is Repel Gel, test_v225b)
      if (i5 < 0) return out;     // v223: the runner's new phase 2 has no T5 Jelly step (its model stays; test_nbg_model)
      for (const x of F5) { T.setStep(i5); window.__x = x;
        ev(`CHG.trig = { t: performance.now() }; FB2.t7 = { states: [{ a: { S: { s: window.__x.s[0], nc: window.__x.r.nc, coins: [] }, T: window.__x.r.J0 - 1 }, h: { ph: window.__x.ph }, l: 0, w: 1 }] }; FB2.nbgJ = null; window.__noKeyLater = true;`);
        ev(`fb2NbgJelly(0)`); const on = ev('FB2.on && FB2.hyps.length');
        const a = ev(`(() => { const h = FB2.hyps[0], S = { s: h.s, nc: h.nc }; fb2Idle(S, h.f0, window.__x.r.G, h.ph); return fb2AInbg(S, window.__x.r.G, h.ph, true, true, fb2Nbg()); })()`);
        const pl = ev(`fb2PlanP(window.__x.r.G - 40)`);
        out.push({ file: x.r.file, on, atk: a.atk, cc: a.cc, lucky: a.lucky, k: pl && pl.k, pp: pl && pl.pp, none: pl && pl.none }); }
      return out; }, { F5, vars: T5.vars });
    for (const o of res5) { const x = F5.find(y => y.r.file === o.file), emu = x.r.shock === 0 && x.r.hpEnd > 0;
      const m = o.k != null ? N.turn({ s: x.s[0], nc: x.r.nc, inst: [] }, x.r.J0, { move: 'donothing', G: o.k, J: 0, vars: T5.vars, ph: x.ph }) : null;
      ok(o.on === 1 && o.lucky === emu && (o.k == null || (m.atk === 'wave' && m.lucky)), 'F. T5 ' + o.file + ': carried through the Jelly, at the real Do Nothing ' + o.atk + ' roll ' + o.cc + ' (page ' + (o.lucky ? 'dodged' : 'no') + ', emulator ' + (emu ? 'dodged' : 'no') + '); plan ' + (o.k != null ? '+' + o.k + ' (' + o.pp + '): the model has the wave dodged there' : 'none (' + o.none + ')')); }
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
