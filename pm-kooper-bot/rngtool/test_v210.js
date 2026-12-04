/* v210 (the runner: "for normal boots route on hallway, i think turn 3 and turn 4 should be tracked since they both have charges that
 * could be read on those turns"):
 * 1. Normal Boots Hallway: T3 (Maple Syrup; Charge) and T4 (Super Charge; Charge) are route steps of their own, between T2's Time Out
 *    and T5's Power Bounce, each waiting on its turn's Goombario Charge confirm (HW_SEQ_NB: jr 5, jr 7).
 * 2. T4's step reads the Super Charge (the Hallway's reader, nbhw); T3 and T5 read none (T5 keeps its shine-lock fallback).
 * 3. The confirms move the route: Time Out -> T3, T3's Goombario Charge -> T4, T4's Goombario Charge -> T5.
 * 4. No page errors.
 * usage (from rngtool/, after python3 build_page.py): node test_v210.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); await p.evaluate(() => localStorage.clear()); await p.reload();
  const r = await p.evaluate(() => {
    const T = window.__tot, sel = document.getElementById('s-boots'); sel.value = 'normal'; sel.dispatchEvent(new Event('change'));
    const L = T.RT(), hw = L.map((s, i) => ({ i, s })).filter(x => x.s.seq === 'nbhw'), S = hw.map(x => ({ i: x.i, t: x.s.t.replace(/^.*?(T\d).*$/, '$1'), jr: x.s.jr, chg: x.s.chg || null, prof: x.s.prof || null }));
    const at = t => S.find(x => x.t === t), prof = i => { T.setStep(i); return (T.chgProfNow() || {}).id || null; };
    const profs = { T3: prof(at('T3').i), T4: prof(at('T4').i), T5: prof(at('T5').i) };
    const seq = T.HW_SEQ_NB, idx = (id, t) => seq.findIndex(q => q.id === id && q.t === t);
    // the route step for each next confirm k (jrStepFor: the first step of the sequence whose confirm is k or later)
    T.setStep(at('T2').i); T.JRT.on = true; T.JRT.seq = 'nbhw';
    const go = { afterTimeOut: T.jrStepFor(idx('to_nb', 'T2') + 1), afterT2gch: T.jrStepFor(idx('nb_gch', 'T2') + 1), afterT3gch: T.jrStepFor(idx('nb_gch', 'T3') + 1), afterT4gch: T.jrStepFor(idx('nb_gch', 'T4') + 1) };
    T.JRT.on = false;
    return { S, profs, go, want: { T3: idx('nb_gch', 'T3'), T4: idx('nb_gch', 'T4') }, T4charge: seq[idx('nb_gch', 'T3')].rearm === true && seq[idx('hw_charge', 'T4')].charge === true };
  });
  console.log(JSON.stringify(r));
  const at = t => r.S.find(x => x.t === t);
  ok(r.S.map(x => x.t).join(' ') === 'T1 T2 T2 T3 T4 T5', '1. Normal Boots Hallway steps (v232: Goombario\'s T2 Charge a T2 step of its own): ' + r.S.map(x => x.t).join(' '));
  ok(at('T3').jr === r.want.T3 && at('T4').jr === r.want.T4, '1. T3 waits on its Goombario Charge (jr ' + at('T3').jr + '), T4 on its own (jr ' + at('T4').jr + ')');
  ok(r.profs.T4 === 'nbhw' && r.T4charge, '2. T4 reads the Super Charge with the Hallway reader (' + r.profs.T4 + '), rearmed by T3\'s Goombario Charge');
  ok(!r.profs.T3 && !r.profs.T5 && !at('T5').chg, '2. T3 and T5 read no Super Charge (T5 keeps its shine lock)');
  ok(r.go.afterTimeOut === at('T3').i - 1 && r.go.afterT2gch === at('T3').i && r.go.afterT3gch === at('T4').i && r.go.afterT4gch === at('T5').i, '3. the confirms move the route: Time Out -> T2 Goombario Charge (v232) -> T3, T3 Charge -> T4, T4 Charge -> T5');
  ok(!errs.length, '4. no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
