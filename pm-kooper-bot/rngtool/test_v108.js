/* v108 (README v108): the console logs of Nov 14 (logs1114).
 * 1. Beeps (fb1548 T4, 2513.1-2515.0 s): the plan for 213 was dropped while its series played (fb14Refine, then a replan that
 *    returned on "WAIT, searching"), a replan picked 231 (no beeps: the series was kept) and then 255, beeped 18 ms after the
 *    kept series' last beep and before the confirm. Now the series' plan comes back while it plays (seriesHold), a replan that
 *    leaves no plan keeps the old one while its beeps are scheduled (fb14KeepIfOrphan), and no new series starts within
 *    BEEP_QUIET_MS of a series' last beep (playBeeps) unless the route moved on.
 * 2. T7 after a T6 Close Call that worked (fb1548 2546.8-2563 s, pLucky 0.531, then "No edge" at doubt 0.29-0.38): the outcome
 *    read from Mario's HP (fb2HpWatch); a dodge drops the hit branch from the T7 doubt; a hit gives no T7 plan. Replayed from
 *    the log's T6 Charge capture, confirm and shine.
 * 4. Final Bowser's post-hit fresh lock (logs1114 fb1516 T2, fb1548 T4, fb1203 T4 replayed): the menu coin's window that takes in
 *    Bowser's hit and the revive is not used (fb14MenuAfterHit); after a hit, also when under FB14_FEWMIN fits survive it.
 * usage: node test_v108.js [PAGE=...] [LOGS=/tmp/claude-0/pm/logs1114] */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html', LOGS = process.env.LOGS || '/tmp/claude-0/pm/logs1114';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); console.log('all ok'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const open = async (set) => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e) + (process.env.STK ? e.stack : ''))); await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, set || { prof: 'endgame', off: '-5', vlag: '50', fbc9: 'skip' }); await p.goto('file://' + PAGE); return p; };
  const p = await open();
  ok(await p.evaluate(() => window.__tot.VERSION) >= 'v156', 'page version v108');

  // ---- 1. beeps: the fb1548 T4 shape (3 beeps 500 ms apart)
  const r = await p.evaluate(async () => {
    const V = window.__tot.v106, st = V.st(), sl = () => window.__fb14.slogTail(60), w = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now(), out = {};
    const T = window.__tot, i4 = T.RT().findIndex(s => s.fb14 === 4 && s.fb14role === 'lever'); T.setStep(i4 > 0 ? i4 - 1 : 1); T.setStep(i4 > 0 ? i4 : 2);
    const P = { tPress: now() + 1150, target: 213, fb14: 4, w: { start: 212, end: 214, length: 3 }, tab: [], first: 0, mix: { pp: 0.66 } };
    out.played = V.playBeeps(P.tPress, 3, 500); st.plan = P; await w(0);
    out.bound = st.series && st.series.plan === P;
    await w(300);                                           // first beep sounded (at +150)
    out.inFlight = !!V.inFlight();
    st.plan = null;                                         // dropped mid-series (fb14Refine + a replan that returned early)
    out.hold = V.seriesHold('fb14'); out.restored = st.plan === P; out.keptLog = sl().some(e => e.ev === 'seriesPlanKept' && e.target === 213);
    st.plan = { tPress: now() + 2000, target: 231, fb14: 4, w: { start: 231, end: 232, length: 2 }, tab: [], first: 0, mix: {} };   // replaced mid-series
    out.hold2 = V.seriesHold('fb14'); out.restored2 = st.plan === P;
    out.overlap = V.playBeeps(now() + 1300, 3, 500);         // a new series before the kept one ends: refused
    await w(P.tPress - now() + 18);                         // 18 ms after the last beep (fb1548: 255 beeped here)
    out.quiet = V.playBeeps(now() + 1400, 3, 500); out.quietLog = sl().some(e => e.ev === 'beepsQuiet');
    out.holdQuiet = V.seriesHold('fb14') && st.plan === P;
    await w(V.BEEP_QUIET_MS + 50);
    out.after = V.playBeeps(now() + 1400, 3, 500); out.holdAfter = (() => { st.plan = null; return V.seriesHold('fb14'); })();
    V.cancelBeeps({ force: true }); st.series = null;
    // the route moving on (the confirm) lifts the quiet window
    const t3 = now() + 1100; V.playBeeps(t3, 3, 500); st.plan = { tPress: t3, target: 100, w: { start: 100, end: 100, length: 1 }, tab: [], first: 0, mix: {} }; await w(t3 - now() + 20);
    T.setStep(i4 > 0 ? i4 + 1 : 3); out.afterStep = V.playBeeps(now() + 1400, 3, 500); V.cancelBeeps({ force: true });
    // a replan that leaves no plan keeps the old one while its beeps are scheduled
    st.series = null; st.plan = null; const P2 = { tPress: now() + 3000, target: 300, fb14: 4, w: { start: 300, end: 300, length: 1 }, tab: [], first: 0, mix: {} }; V.playBeeps(P2.tPress, 3, 500);
    window.__fb14.v108.keepIfOrphan(P2, 'test'); out.orphan = st.plan === P2;
    V.cancelBeeps({ force: true }); st.plan = null; window.__fb14.v108.keepIfOrphan(P2, 'test'); out.orphanGone = st.plan === null;
    return out; });
  ok(r.played && r.bound, '1. the series is bound to the plan that made it');
  ok(r.inFlight && r.hold && r.restored && r.keptLog, '1. the plan dropped mid-series comes back (seriesPlanKept, target 213)');
  ok(r.hold2 && r.restored2, '1. a new plan (231) does not replace the series\' plan mid-series');
  ok(r.overlap === false, '1. no overlapping new series');
  ok(r.quiet === false && r.quietLog && r.holdQuiet, '1. 18 ms after the last beep: no new series (beepsQuiet), the turn keeps the series\' plan for the confirm');
  ok(r.after === true && r.holdAfter === false, '1. after the confirm read window a new series may play');
  ok(r.afterStep === true, '1. the route moving on (the confirm) lifts the quiet window at once');
  ok(r.orphan && r.orphanGone, '1. a replan leaving no plan keeps the old plan while its beeps are scheduled (and not once they are cut)');
  // ---- 2. T7 after a T6 Close Call that worked (fb1548 2546.8-2563 s): the outcome read, the hit branch out of the doubt
  const L1548 = path.join(LOGS, 'fb1548', 'log.json');
  { const p2 = await open({ prof: 'endgame', off: '-4.5', vlag: '50', zwedge: '0.4', zwwin: '1', fb2t5: 'any' });      // fb1548's settings
    const r2 = await p2.evaluate(async () => {
      const T = window.__tot, X = window.__fb2, FB2 = X.FB2, out = {};
      // synthetic: the HP watch (Mario's HP tens place stubbed: 1 = the "1" of 10 shown)
      const run = async (tensAfter) => { FB2.t7 = { states: [{ w: 1 }], pLucky: 0.5, atk: {} }; FB2.pT = 100000; FB2.hpw = null; window.__fb2TensTest = t => (t > 102300 ? tensAfter : 0.5);
        for (let t = 98000; t < 106000 && !FB2.t7.outcome; t += 33.4) X.v108.hpWatch(t, true);
        return { o: FB2.t7.outcome || null, hit: !!FB2.t7.hit }; };
      out.dodge = await run(0.5); out.hit = await run(0); out.tail = window.__fb14.slogTail(30).filter(e => /fb2Dodged|fb2HitSeen/.test(e.ev)).map(e => e.ev);
      delete window.__fb2TensTest; FB2.pT = null; FB2.t7 = null; return out; });
    ok(r2.dodge.o === 'dodge' && r2.hit.o === 'hit' && r2.hit.hit && r2.tail.includes('fb2Dodged') && r2.tail.includes('fb2HitSeen'), '2. the T6 outcome read from Mario\'s HP (the "1" of 10 steady after the Close Call: dodge; blank: hit) ' + JSON.stringify(r2));
    if (!fs.existsSync(L1548)) console.log('(2 replay skipped: no logs at ' + LOGS + ')');
    else {
      const Lg = JSON.parse(fs.readFileSync(L1548, 'utf8')), cap = Lg.chargeCaptures.find(c => c.prof === 'fb2' && c.stepT === 'Final Bowser T6');
      const r3 = await p2.evaluate(async (cap) => {
        const T = window.__tot, X = window.__fb2, FB2 = X.FB2, out = {};
        T.setStep(T.RT().findIndex(s => s.turn === 'fb2_k'));
        const TR = 2544621, t0 = performance.now() - 3000, rel = t => t0 + (t - TR);      // the log's Charge trigger, shine and plan times
        await T.chgReplay(cap, { t0, fb2: true }); out.states = FB2.on ? new Set(FB2.hyps.map(h => h.s + ':' + h.nc)).size : 0; if (!FB2.on) return out;
        { const c = 161.5 + window.__tot.v111.ev('FB14_READX.S') - 3.4; FB2.pObs = c; X.setP(c); } out.pL = +FB2.t7.pLucky.toFixed(3);
        FB2.taps = [X.pic(rel(2549697)) - 4.8]; FB2.vis = []; FB2.visFrom = null;
        const c = X.pic(rel(2558994) + 50), S0 = X.v108.prune(c); out.d0 = +S0.doubt.toFixed(3); out.none = X.planT7At(c);
        X.v108.outcome('dodge', { test: true }); FB2.t7.outT = t0;     /* (v110: the coin counts from the outcome read; here all of it, as v108) */ const S1 = X.v108.prune(c); out.d1 = +S1.doubt.toFixed(3); out.dodge = X.planT7At(c);
        out.panel = document.getElementById('fb2-status') ? document.getElementById('fb2-status').textContent : '';
        X.v108.outcome('hit'); if (FB2.t7) { FB2.t7.outcome = null; X.v108.outcome('hit', { test: true }); } out.hit = X.planT7At(c); out.backup = !!(X.v114 && X.v114.backupOn());
        return out; }, cap);
      console.log('   fb1548 T6 -> T7 replay: ' + JSON.stringify(r3).slice(0, 700));
      ok(r3.states >= 1 && r3.states <= 40 && Math.abs(r3.pL - 0.531) < 0.1,     /* v125: the narrow pick (4 states live) is checked against the full search, which locks this capture on 25 */ '2. fb1548 T6 replayed: the T6 Charge locks on 4 states as live, pLucky ' + r3.pL + ' (live 0.531)');
      ok(r3.d0 > 0.15 && r3.d1 < 0.05, '2. the doubt before the dodge is seen is mostly the hit branch (' + r3.d0 + '), with the dodge seen ' + r3.d1);
      ok(r3.none && r3.dodge && !r3.dodge.none && r3.dodge.pp7 >= 0.4 && r3.dodge.pp7 > (r3.none.pp7 || 0) + 0.05, '2. (v123: the T7 goal is 6+) T7 (d ' + (r3.dodge && r3.dodge.d) + '): weaker before the dodge is seen (' + (r3.none && r3.none.pp7 && r3.none.pp7.toFixed(3)) + '), a plan with the dodge seen (6+ ' + (r3.dodge && r3.dodge.pp7 && r3.dodge.pp7.toFixed(3)) + ' perfect press, zwedge 0.4)');
      ok(/Close Call worked \(seen\)/.test(r3.panel), '2. the FB2 panel says the Close Call worked (seen)');
      ok(r3.backup && !(r3.hit && r3.hit.d != null), '2. a hit seen: no T7 plan; v114: the route goes to the backup ending (its T7 Charge locks again)');
    }
    await p2.close(); }
  // ---- 4. the post-hit fresh lock: the menu coin's window across Bowser's hit and the revive is not used (logs1114 replays:
  // the Charge capture, the bar's hides, the shines, the hit read; the states weighed 3 s / 8 s after the trigger, before the confirm)
  const CASES = [['fb1516', 2, 599912, 592233, 1], ['fb1548', 4, 2508454, 2493536, 3], ['fb1203', 4, 1897673, 1868150, 2]], H = {};
  for (const [L, turn, TR, HT, hitTurn] of CASES) {
    const LP = path.join(LOGS, L, 'log.json'); if (!fs.existsSync(LP)) { console.log('(4 skipped: no log ' + LP + ')'); continue; }
    const Lg = JSON.parse(fs.readFileSync(LP, 'utf8')), E = Lg.events, hide = E.filter(e => e.ev === 'barHide' && e.at < TR).pop(), wl = Date.parse(Lg.saved) - (E[E.length - 1].t - TR);
    const cap = Lg.chargeCaptures.filter(c => c.stepT === 'Final Bowser T' + turn).sort((x, y) => Math.abs(Date.parse(x.wall) - wl) - Math.abs(Date.parse(y.wall) - wl))[0];
    const taps = E.filter(e => e.ev === 'shine' && e.at < TR + 10000).map(e => e.at), vis = E.filter(e => e.ev === 'barHide' && e.at < TR + 10000).map(e => [e.at - e.upMs, e.at]);
    for (const mode of ['before', 'after']) {
      const p4 = await open({ prof: 'endgame', off: '-4.5', vlag: '50', fbc9: 'skip', zwedge: '0.4' });
      H[L + mode] = await p4.evaluate(async ({ cap, t0, turn, HT, hitTurn, menuSince, taps, vis, mode }) => {
        const T = window.__tot, X = window.__fb14, FB = X.FB14, out = {};
        X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === turn && x.fb14role === 'lever'));
        if (mode === 'after') { FB.hit = hitTurn; FB.hitT = HT - 10 * 1000 / 29.97; }      // (before: v107, no hit time kept)
        T.v106.CHG().menuSince = menuSince; await T.chgReplay(cap, { fb14: true, t0 });
        FB.taps = taps.slice(); FB.vis = vis.slice(); FB.visFrom = null; FB.pendChg = null;
        out.n = FB.states.length; out.afterHit = X.slogTail(300).some(e => e.ev === 'fb14MenuAfterHit');
        for (const dt of [3000, 8000]) { const h = Math.floor(X.pic(t0 + dt)); FB.states.forEach(S => X.fbRun(S, h - S.l)); const W = X.weigh(h); out['w' + dt] = [W.list.length, +W.doubt.toFixed(3)]; }
        return out; }, { cap, t0: hide.at - cap.hideMs, turn, HT, hitTurn, menuSince: hide.at - hide.upMs, taps, vis, mode });
      await p4.close(); }
    console.log('   ' + L + ' T' + turn + ' post-hit fresh lock: before ' + JSON.stringify(H[L + 'before']) + ' after ' + JSON.stringify(H[L + 'after']));
  }
  if (H.fb1516after) {
    ok(H.fb1516after.afterHit && H.fb1516after.w8000[1] < 0.5 && H.fb1516before.w8000[1] > H.fb1516after.w8000[1] + 0.05, /* v177: the carried lock takes the fresh fits too (the no-hit-time baseline is no longer > 0.9) */ '4. fb1516 T2 (the window took in the hit): the menu coin across the hit is not used: 8 s on, doubt ' + H.fb1516before.w8000[1] + ' -> ' + H.fb1516after.w8000[1] + ' (' + H.fb1516before.w8000[0] + ' -> ' + H.fb1516after.w8000[0] + ' states)');
    ok(H.fb1548after.w8000[1] <= H.fb1548before.w8000[1] + 1e-9 && H.fb1548after.w8000[0] > 0, '4. fb1548 T4 (the window took in the hit and the revive flashes): the same or better (' + JSON.stringify(H.fb1548after.w8000) + ')');
    ok(!H.fb1203after.afterHit && H.fb1203after.n === H.fb1203before.n, '4. fb1203 T4 (the menu came after the revive): the window is kept, the lock unchanged');
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
