/* v224: the runner's v223 Normal Boots Goombario phase 2, T7 / T8 beeped (fb2_route/nbg_route_log.py: the route played in the emulator,
 * T2-T6 for real, then T7 / T8 turns logged; fixtures/nbg_t7.json via fb2_route/nbg_turn_check.js --fixture).
 *  A. the turn model (charge_live/nbg_model.js) is the game's on every logged turn: every frame's seed from 13 to Bowser's choice (and
 *     the Close Call roll), his choice the game's. Popup turns (Goombario KO'd by the wave: Mario's "+3" popup A, K 77..136, Bowser's AI on
 *     K + 40, run-out on 177) and Do Nothing turns (no wave yet: Goombario up, the AI on G + 13).
 *  B. the page's own frames and AI (fb2Idle + fb2AInbgK, the step's goal) give the game's choice at the real popup A.
 *  C. the page's popup plan on the one true state (fb2PlanK) aims at a frame where the model has no Star Shield.
 *  D. the popup close read (fb2SeenK) moves the route T7 -> T8 -> T9 and keeps the attack shares for T8's flags (FB2.nbgLast).
 *  E. Settings "Bowser's wave": shown on the Normal Boots Goombario route only; T5 / T6 make T7 / T8 popup turns, "not yet" Do Nothing.
 *  F. the step's goal words and blind odds (T7: no Star Shield ~26 %).
 * usage: PAGE=... node test_v224.js */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), N = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_t7.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const same = (m, g) => m === g || (g === 'other' && (m === 'fire' || m === 'lightning'));
// A
const runs = [];
for (const r of X.runs) {
  const s = r.s.map(h => parseInt(h, 16) >>> 0);
  const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: r.vars, ph: r.ph, trace: true });
  let k = 0; while (k < o.trace.length && k < s.length && o.trace[k] === s[k]) k++;
  const full = k === o.trace.length && k === s.length;
  ok(full && same(o.atk, r.atk), 'A. ' + r.file + ' (' + r.move + (r.move === 'popup' ? ' A on +' + r.P : ' on +' + r.G) + '): every seed to his choice (' + k + ' / ' + s.length + '), ' + o.atk + ' / game ' + r.atk);
  // the true state at frame 61 (the T6 reader's lock point) for the page checks
  const o61 = N.turn({ s: s[0], nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: r.vars, ph: r.ph, stopAt: 61 });
  if (o61 && o61.S) runs.push(Object.assign({}, r, { s61: o61.S.s, nc61: o61.S.nc }));
}
const pops = runs.filter(r => r.move === 'popup'), dns = runs.filter(r => r.move === 'donothing');
ok(pops.length >= 10 && new Set(pops.map(r => r.atk)).size >= 3, 'A. popup turns: ' + pops.length + ' (' + [...new Set(pops.map(r => r.atk))].join(', ') + '), inside and outside the window');
ok(dns.length >= 3, 'A. Do Nothing turns (no wave yet, Goombario up): ' + dns.length);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); await p.waitForTimeout(500);
  const res = await p.evaluate(({ pops }) => {
    const T = window.__tot, ev = T.v111.ev, set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
    const rowShown = () => !document.getElementById('nbgwave-row').hidden;
    const E = { ultra: rowShown() };
    set('s-boots', 'normal'); E.nbCap = rowShown(); set('s-fbnbroute', 'goomba'); E.nbg = rowShown();
    const step = t => T.RT().findIndex(s => s.nbg === t);
    E.steps = [7, 8, 9].map(t => { const z = T.RT()[step(t)]; return z ? { t, goal: z.nbgGoal || null, popup: !!z.nbgPopup, turn: z.turn } : null; });
    set('s-nbgwave', '6'); T.setStep(step(7)); E.popup6 = ev('fb2NbgPopup(fb2Nbg())'); E.txt7 = ev('fb2Txt()');
    set('s-nbgwave', '0'); E.popup0 = ev('fb2NbgPopup(fb2Nbg())');
    set('s-nbgwave', '5'); E.popup5 = ev('fb2NbgPopup(fb2Nbg())'); T.setStep(step(8)); E.txt8w5 = ev('fb2Txt()');
    set('s-nbgwave', '6'); E.txt8w6 = ev('fb2Txt()');
    // B / C on T7 with the wave on T6
    T.setStep(step(7)); const out = [];
    for (const r of pops) {
      window.__r = r; window.__nbgVars = r.vars;
      const K = r.P >= 77 && r.P < 137 ? r.P : 137;
      const a = ev(`(() => { const r = window.__r, z = fb2Nbg(), S = { s: r.s61, nc: r.nc61 }; fb2Idle(S, 61, ${K} + 40, r.ph); return fb2AInbgK(S, ${K} + 40, r.ph, true, true, z); })()`);
      ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.plan = null; CHG.trig = { t: performance.now() };`);
      const pl = ev('fb2PlanK(80)');
      out.push({ file: r.file, P: r.P, atk: a.atk, lucky: a.lucky, plan: pl && { k: pl.k, pp: pl.pp, p: pl.p, none: pl.none } });
    }
    // D: the popup close moves the route on
    const r = pops.find(x => x.atk !== 'starrod') || pops[0]; window.__r = r; window.__nbgVars = r.vars;
    T.setStep(step(7)); ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.kSeen = null; FB2.plan = null; CHG.trig = { t: performance.now() - 5000 };`);
    const n0 = T.SLOG.length; ev(`fb2SeenK(${r.P}, 'popup')`);
    const D = { to: T.step(), want: step(8), last: ev('FB2.nbgLast'), ev: T.SLOG.slice(n0).map(e => e.ev) };
    ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.kSeen = null; CHG.trig = { t: performance.now() - 5000 };`);
    ev(`fb2SeenK(null, 'not seen')`); D.to9 = T.step(); D.want9 = step(8) + 1;
    return { E, out, D };
  }, { pops });
  const E = res.E;
  ok(!E.ultra && !E.nbCap && E.nbg, 'E. the wave setting shows on the Normal Boots Goombario route only (Ultra Boots ' + E.ultra + ', NB cap ' + E.nbCap + ', NB Goombario ' + E.nbg + ')');
  ok(E.steps[0] && E.steps[0].goal === 'noshield' && E.steps[0].popup && E.steps[1] && E.steps[1].goal === 'noshieldwave' && E.steps[1].popup && E.steps[0].turn === 'fb2_k', 'E. T7 / T8 are beeped steps (goals ' + (E.steps[0] || {}).goal + ' / ' + (E.steps[1] || {}).goal + ', popup lever when the wave is behind)');
  ok(E.popup6 && E.popup5 && !E.popup0, 'E. the wave on T6 / T5: the popup lever (' + E.popup6 + ' / ' + E.popup5 + '); not yet: Goombario\'s Do Nothing (' + E.popup0 + ')');
  ok(E.txt7 && /no Star Shield/.test(E.txt7.goal) && E.txt7.b > 0.2 && E.txt7.b < 0.32, 'F. T7: "' + (E.txt7 || {}).blind + '"');
  ok(E.txt8w6 && /no wave/.test(E.txt8w6.goal) && E.txt8w6.b > 0.2 && E.txt8w5.b < E.txt8w6.b, 'F. T8: wave on T6 "' + (E.txt8w6 || {}).blind + '", on T5 "' + (E.txt8w5 || {}).blind + '" (a wave possible again)');
  for (const o of res.out) {
    const r = pops.find(x => x.file === o.file);
    ok(same(o.atk, r.atk), 'B. ' + o.file + ': the page\'s AI at the popup A on +' + o.P + ' gives ' + o.atk + ' (game ' + r.atk + ')');
  }
  for (const o of res.out) {
    const r = pops.find(x => x.file === o.file), k = o.plan && o.plan.k;
    const m = k != null ? N.turn({ s: r.s61, nc: r.nc61, inst: [] }, 61, { move: 'popup', P: k, vars: r.vars, ph: r.ph }).atk : null;
    ok(k != null ? (o.plan.pp >= 0.5 && m !== 'starrod' && m !== 'recover') : /no popup frame/.test(o.plan && o.plan.none || ''), 'C. ' + o.file + ': ' + (k != null ? 'plan on +' + k + ' (perfect press ' + o.plan.pp.toFixed(2) + '), the model there: ' + m : 'no plan: ' + (o.plan && o.plan.none)));
  }
  ok(res.D.to === res.D.want && res.D.last && res.D.last.t === 7 && res.D.ev.includes('fb2NbgPopupK'), 'D. the T7 popup close moves the route to T8 (' + res.D.to + ' / ' + res.D.want + '), T8\'s flags kept ' + JSON.stringify(res.D.last));
  ok(res.D.to9 === res.D.want9, 'D. T8\'s popup (not seen: run out) moves the route to T9 (' + res.D.to9 + ' / ' + res.D.want9 + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
