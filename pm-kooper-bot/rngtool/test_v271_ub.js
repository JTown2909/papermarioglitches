/* v271 (README v271; logging only): the Final Bowser T1-T4 state records (fb14_dump.js) on the 12-12 16:35 T4 capture replayed as a lock.
 * 1. The lock's record: every state's lineage id is fb14LineId of its tuple; the record holds the ids and shares; the lineage the seed watch
 *    follows (phases 34 / 114, coin 1715, f 1670 at M 1609) is in it.
 * 2. A plan stop after new coin evidence: its record lists the lineages the coin took out, with the reason "coin".
 * 3. Cost: the copy at the event is a few ms on ~12000 states; the encoding waits while a plan's press is near and runs after it.
 * 4. No behaviour change: the weigh's factors multiply back to each state's weight; window.__fb14Dump = false records nothing.
 * usage: node test_v271_ub.js [16:35 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/6f9a79a4-ChargeTime-v270-2026-12-12_16-35-20.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE) || !fs.existsSync(LOG)) { console.log('(skipped: no page or log)'); process.exit(77); }
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T4');
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
  await p.addInitScript(s => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); }, Lg.settings); await p.goto('file://' + PAGE);
  const r = await p.evaluate(async ({ cap }) => { const T = window.__tot, X = window.__fb14, ev = T.v111.ev, D = X.dump; X.reset();
    T.setStep(T.RT().findIndex(x => x.fb14 === 4));
    const T0 = performance.now() - 5000;
    ev(`(() => { const M = 1609, trigT = ${T0} - (${cap.trig.n} - 3) * FRAME; FB14.on = true; FB14.rate = chgRate(); FB14.t0 = trigT - (M + 16) * fbRate(); FB14.turn = 4; FB14.states = []; FB14.freshT = null; return 1; })()`);
    await T.chgReplay(cap, { fb14: true, t0: T0 });
    D.run(); const out = {}, recs = () => SLOGget().filter(e => e.ev === 'fb14Dump'); function SLOGget() { return JSON.parse(ev('JSON.stringify(SLOG.filter(e => e.ev === "fb14Dump" || e.ev === "fb14DumpError"))')); }
    const L = X.FB14.states; out.n = L.length;
    out.idsOk = L.filter(S => S.id === D.lineId(S)).length;
    const tr = L.find(S => S.ph[0] === 34 && S.ph[1] === 114 && S.nc === 1715 && S.f === 1670 && S.l === 0); out.trueId = tr ? tr.id : null;
    const lockRec = recs().find(e => e.tag === 'fb14Lock'); out.lock = lockRec && { nIds: lockRec.nIds, n: lockRec.n, cut: lockRec.cut, len: (lockRec.ids || '').length + (lockRec.q || '').length, nMore: lockRec.nMore };
    if (lockRec) { const d = D.decode(lockRec); out.decN = d.ids.length; out.sorted = d.ids.every((x, i) => !i || x > d.ids[i - 1]); out.shareSum = [...d.share.values()].reduce((a, x) => a + x, 0);
      out.trueIn = out.trueId != null && d.share.has(out.trueId); out.trueShare = out.trueIn ? d.share.get(out.trueId) : null; }
    // 4. the factors multiply back to the weight (the weigh as before)
    const h = 1740; X.weigh(h); out.factor = L.slice(0, 400).every(S => Math.abs(Math.exp(S.pc) * Math.pow(0.01, S.pm) * S.pv * S.pb - S.lw) <= 1e-9 * Math.max(1e-300, S.lw) + 1e-300);
    // 2. new coin evidence (a shine), weighed, then a stop
    ev('slog("fb14Plan", { turn: 4, target: 1855 })'); D.run();
    const before = X.FB14.taps.length; X.FB14.taps.push(X.pressT(1715) + 4.8 * fbRateG()); X.FB14.vis.push([X.pressT(1600), X.pressT(1745)]); function fbRateG() { return +ev('fbRate()'); }
    const pc0 = L.map(S => S.pc); const wg = X.weigh(h); out.kept = [L.length, wg.kept]; const t0 = performance.now(); ev('slog("beepsStopped", { from: 1855, why: "fb14", p: 0, doubt: 0 })'); out.hookMs = performance.now() - t0; D.run();
    const stop = recs().filter(e => e.tag === 'beepsStopped').pop(); out.stop = stop && { rmN: stop.rmN, rmWhy: stop.rmWhy, since: stop.since };
    if (stop) { const d = D.decode(stop); out.rmCoin = d.rm.filter(x => x[1] === 'coin').length; }

    X.FB14.taps.length = before; X.FB14.vis.pop();
    // 3. the encoding waits while a press is near
    const nB = recs().length; ev('st.plan = { tPress: performance.now() + 800, target: 1855, tab: new Array(40).fill(0), first: 1840, rate: 33.43, w: { start: 1855, end: 1855, length: 1 }, mix: {}, fb14: 4 }'); ev('slog("fb14Replan", { from: 1855, p: 0.1 })');
    await new Promise(r => setTimeout(r, 400)); out.heldNear = recs().length === nB; ev('st.plan = null'); await new Promise(r => setTimeout(r, 400)); out.afterPress = recs().length === nB + 1;
    window.__fb14Dump = false; ev('slog("fb14Replan", { from: 1855, p: 0.2 })'); D.run(); out.off = recs().length === nB + 1; window.__fb14Dump = undefined;
    out.errors = SLOGget().filter(e => e.ev === 'fb14DumpError').length; out.bytes = JSON.stringify(recs()).length;
    return out; }, { cap });
  console.log(JSON.stringify(r));
  ok(r.n > 5000 && r.idsOk === r.n, '1. ' + r.n + ' states after the T4 lock, each id fb14LineId of its tuple');
  ok(r.lock && r.decN === Math.min(r.lock.nIds, 3000) && r.sorted && r.shareSum > 0.5 && r.shareSum < 1.2, '1. the lock\'s record: ' + JSON.stringify(r.lock) + ', decoded ' + r.decN + ' ids, shares sum ' + (r.shareSum && r.shareSum.toFixed(3)));
  ok(r.trueId != null && r.trueIn, '1. the watch\'s lineage (34 / 114, coin 1715) id ' + r.trueId + ' in the lock\'s record, share ' + r.trueShare);
  ok(r.factor, '4. the weigh\'s factors (coin, miss / hit, attack, bolt) multiply back to each state\'s weight');
  ok(r.stop && r.stop.rmN > 0 && r.rmCoin > 0 && r.stop.since && r.stop.since.startsWith('fb14Plan'), '2. the stop\'s record after a new shine: ' + JSON.stringify(r.stop) + ' (' + r.rmCoin + ' by the coin)');
  ok(r.hookMs < 25, '3. the copy at the event: ' + r.hookMs.toFixed(1) + ' ms on ' + r.n + ' states');
  ok(r.heldNear && r.afterPress, '3. the encoding waits while a press is within 1.5 s, and runs after it');
  ok(r.off && r.errors === 0, '4. window.__fb14Dump = false: no record; no encoding errors');
  ok(r.bytes < 200000, '   records so far: ' + r.bytes + ' bytes');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
