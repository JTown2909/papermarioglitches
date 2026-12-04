/* v234 (console 2026-12-03 19:30, Normal Boots Goombario phase 2: T3's Fire Breath KO'd Mario, the Life Shroom revived him, and T4's Super
 * Charge read did not lock live (best 1688, 1.18x) while its kept copy locks ff8f02e0 (5291, 4.1x); Goombario's confirm came 1 s into that
 * read and moved the route to T5 with no states):
 * 1. a Final Bowser read that does not lock is searched again on its pictures in the kept copy's format (the T4 read, its first search
 *    forced to miss: the compact search locks ff8f02e0);
 * 2. a confirm while the read is still searching is kept (fb2ConfirmBeforeLock); the lock, after the route left T4, applies it as T4's and
 *    T5's carry is built from it (fb2LateLock). On this run it is empty: Mario was at 10 HP after the Life Shroom, no Danger, so no T4
 *    frame could give its Close Call.
 * usage: node test_v234.js [PAGE] [LOG] (the 19:30 log; part 1 skipped without it) */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/9405ebfb-pm-rng-log-2026-12-03_19-30-28.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v234', 'page version v234+');
  const cap = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures[5] : null;
  if (!cap) console.log('skip parts 1-2: the 19:30 log is not on this machine');
  else {
    // 1
    const r1 = await p.evaluate(async c => { window.__fb2ForceMiss = true; const r = await window.__tot.chgReplay(c); window.__fb2ForceMiss = false; return { state: r.state, best: r.best, cr: r.info.compactRedo }; }, cap);
    console.log('     ' + JSON.stringify(r1));
    ok(r1.state === 'locked' && r1.best && r1.best.seed === 'ff8f02e0' && r1.cr && r1.cr.locked, '1. the forced miss is searched again on the compact pictures: ff8f02e0 locks');
    // 2
    const r2 = await p.evaluate(async c => {
      const T = window.__tot, ev = T.v111.ev, out = {};
      for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
      const L = T.RT(), i4 = L.findIndex(s => s.nbg === 4), i5 = L.findIndex(s => s.nbg === 5); out.i4 = i4; out.i5 = i5; out.carry5 = !!L[i5].nbgCarry;
      // the confirm while T4's read searches
      T.setStep(i4); ev(`CHG.trig = { t: performance.now() - 1500 }; CHG.state = 'search'; FB2.on = false; FB2.pObs = null; FB2.box = null; FB2.nbgStepT = null;`);
      ev('fb2Confirm(performance.now(), 115.71)'); out.lateC = ev('JSON.stringify(FB2.lateC)'); out.stepAfterConfirm = T.step();
      // the lock (the T4 read replayed into the tracker), the route on T5
      ev("CHG.state = 'idle'"); window.__fb2Hook = true;
      ev(`(() => { const o = fb2Lock; fb2Lock = function (res) { if (window.__fb2Hook) { FB2.lateC = { c: 115.71, step: ${i4}, trigT: CHG.trig.t }; } return o.apply(this, arguments); }; return 1; })()`);
      const n0 = ev('SLOG.length'); const r = await T.chgReplay(c, { fb2: true }); window.__fb2Hook = false;
      out.state = r.state; out.evs = ev(`JSON.stringify(SLOG.slice(${n0}).filter(e => /fb2LateLock|fb2NbgTurn|fb2NbgLast/.test(e.ev)))`); out.step = T.step(); out.t7 = ev('FB2.t7 ? FB2.t7.states.length : -1'); out.t7i = ev('JSON.stringify(FB2.t7 && { p: FB2.t7.pLucky, atk: FB2.t7.atk })'); out.hyps = ev('FB2.hyps ? FB2.hyps.length : -1');
      return out; }, cap);
    console.log('     ' + JSON.stringify(r2).slice(0, 900));
    const L2 = JSON.parse(r2.lateC || 'null'), E2 = JSON.parse(r2.evs);
    ok(r2.carry5 && L2 && L2.step === r2.i4 && r2.stepAfterConfirm === r2.i5, '2. the confirm during the search is kept as T4\'s and the route goes to T5');
    const late = E2.find(e => e.ev === 'fb2LateLock'), turn = E2.find(e => e.ev === 'fb2NbgTurn' && e.to === 5);
    ok(r2.state === 'locked' && late && late.nbg === 4 && late.carry, '2. the lock after the route left T4 applies T4\'s confirm (' + JSON.stringify(late) + ')');
    const I = JSON.parse(r2.t7i || 'null');
    // (Mario at 10 after the Life Shroom: no Danger, no Close Call on T4: its outcome is read with no goal state - the run's real one)
    ok(I && I.atk && Object.keys(I.atk).length > 0 && I.p === 0 && turn && r2.step === r2.i5, '2. T4\'s outcome comes from the late lock (' + r2.t7i + '): with Mario at 10 HP after the Life Shroom no T4 frame was a Close Call, and T5 is entered on it (' + JSON.stringify(turn) + ')');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
