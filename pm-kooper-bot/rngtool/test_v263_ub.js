/* v263 (README v263): console 2026-12-09 Ultra Boots Final Bowser, four attempts on v262, checked against their videos.
 * 17:22 phase 1: Charge locked, Power Bounce read 525.75 on a 2-frame window ending 525.5 ("works false"); video: the A 11 video frames
 *        before the target box closes (the page's close within a video frame of the video's), 3 bounces (6, 5, 4), the 3rd A on the rhythm.
 *        The judge was right; nothing to fix.
 * 17:24 phase 2 from a save, T1 and T2 Super Charged on video and never read: the phase 1 hold (FBP1_HOLD 90 s from the Power Bounce)
 *        kept the reader disarmed. 1. A status-bar break since the hold began ends it (the logs' bar hides replayed).
 * 17:25 phase 2 from a save, T1 locked 11.5 s after its Charge (the skip window over, Bowser's Fire Breath KO): Phase 1's stream (two saves
 *        loaded since) went first as the history window (4.7 s, no lock), then the full search. 2. Two or more breaks since Phase 1's lock:
 *        the full search first (the log's T1 capture replayed both ways).
 * 3. The Normal Boots Goombario turn tracker (v261 / v262) runs only on that route: no fbnbBreak / fbnbTurn on Ultra Boots.
 * 17:26 T7 (4th attempt): read 896.18 on 895-896 (video: the close within a video frame, 4 bounces 15/14/13/12, the 4th A on the rhythm);
 *        T4's "works false" (-1.11) was no failure: the wave came and Mario blocked it (10/10 HP). 4. The log's numbers checked.
 * usage: node test_v263_ub.js [17:22 log] [17:24 log] [17:25 log] [17:29 log] [old v194 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const UP = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const L1 = process.argv[2] || UP + '1a3b1fef-pm-rng-log-2026-12-09_17-22-55.json';
const L2 = process.argv[3] || UP + '98446c8c-pm-rng-log-2026-12-09_17-24-22.json';
const L3 = process.argv[4] || UP + 'e8e784d4-pm-rng-log-2026-12-09_17-25-49.json';
const L4 = process.argv[5] || UP + '228c747b-pm-rng-log-2026-12-09_17-29-08.json';
const L0 = process.argv[6] || UP + '0746c800-pm-rng-log-2026-11-29_17-13-14.json';
const rd = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  const A = rd(L1), B = rd(L2), C = rd(L3), D = rd(L4), O = rd(L0);
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const newPage = async (s) => { const p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, s); await p.goto('file://' + PAGE); return p; };
  const S0 = (A || C || {}).settings || { prof: 'endgame', boots: 'ultra', fbnbroute: 'goomba', fbc9: 'skip' };
  const p = await newPage(S0);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v263', 'page v263+');

  // ---- 1. the phase 1 hold ends on a status-bar break (17:22 -> 17:24, one page session: the logs' clocks run on)
  const hold = async (H, pbAt, label, expect) => {
    const r = JSON.parse(await ev(`(() => { const H = ${JSON.stringify(H)}, out = [];
      FBBRK.last = null; FBBRK.at = []; fbp1Reset(); FBP1.burstT = null; FBP1.pbT = ${pbAt}; FBP1.t = ${pbAt};
      setStep(RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
      for (const off of [false, true]) { window.__fbp1NoBrk = off || undefined; FBBRK.last = null; FBBRK.at = []; const row = [];
        for (const [at, up] of H) { fbp1BarHide(at, up); row.push([at, fbp1ArmOk(CHG_PROF.fb1, at + 500)]); } out.push(row); }
      window.__fbp1NoBrk = undefined; return JSON.stringify({ now: out[0], old: out[1], brk: FBBRK.at }); })()`));
    const now = r.now.filter(x => x[1]).map(x => x[0]), old = r.old.filter(x => x[1]).map(x => x[0]);
    ok(JSON.stringify(now) === JSON.stringify(expect), '1. ' + label + ': hides armed for a Charge ' + JSON.stringify(now) + ' (breaks at ' + r.brk.map(Math.round) + ')');
    return { now, old };
  };
  if (A && B) {
    const pb = A.events.find(e => e.ev === 'fbP1PbByHide').at, H = A.events.concat(B.events).filter(e => e.ev === 'barHide' && e.at > pb).map(e => [e.at, e.upMs]);
    const r = await hold(H, pb, '17:22 Power Bounce -> 17:24 (a save loaded 59 s on: T1 / T2 Super Charges at 282665 / 303115)', [282665, 286798, 303115]);
    ok(r.old.length === 0, '1. (v262, window.__fbp1NoBrk: none armed, the hold ran to ' + (pb + 90000) + ': both Super Charges unread, as live)');
  } else console.log('(1 skipped: no 17:22 / 17:24 logs)');
  if (O) {     // 11-29 17:13 (v194): the same case, a save loaded 69 s after the Power Bounce; v194 read the T2 Super Charge (99 s) as T1's
    const pbE = O.events.find(e => e.ev === 'fbP1PbByHide' || e.ev === 'fbP1Press'), pb = pbE.at != null ? pbE.at : pbE.t;
    const H = O.events.filter(e => e.ev === 'barHide' && e.at > pb && e.at < pb + 120000).map(e => [e.at, e.upMs]);
    const brkI = H.findIndex((h, i) => i > 0 && h[0] - h[1] - H[i - 1][0] >= 20000);
    const r = await hold(H, pb, '11-29 17:13 (v194): the hides after a 44 s break', H.slice(brkI).map(h => h[0]));
    ok(brkI > 0 && r.now[0] === H[brkI][0], '1. ... the 1st hide after the break (' + (H[brkI] && Math.round(H[brkI][0] - pb)) + ' ms after the Power Bounce) armed; v262 armed from ' + (r.old[0] != null ? Math.round(r.old[0] - pb) : null));
  }
  {   // a real run: phase 1's hides after the Power Bounce (gaps of 3-6 s) keep the hold; the phase change's break (189 s) ends it
    const H = [[11000, 1700], [14800, 600], [24600, 9400], [215600, 1200]];
    await hold(H, 10000, 'a real phase change (gaps 3-6 s, then 189 s)', [215600]);
  }

  // ---- 2. Phase 1's stream with two saves loaded since: the full search first
  if (!C) console.log('(2 skipped: no 17:25 log)');
  else {
    const cap = C.chargeCaptures.find(c => c.prof === 'fb1'), stl = C.events.find(e => e.ev === 'chargeStream'), lk = C.events.find(e => e.ev === 'chargeLock');
    const brkC = C.events.filter(e => e.ev === 'fbnbBreak').length + B.events.filter(e => e.ev === 'fbnbBreak').length;
    ok(stl && stl.histOnly && !stl.locked && stl.ms > 4000 && lk.t - C.events.find(e => e.ev === 'chargeTrigger').t > 11000, '2. the log: the history window first (' + (stl && stl.ms) + ' ms, no lock), the lock ' + (lk.t - 387611) + ' ms after the Charge; ' + brkC + ' breaks since Phase 1\'s lock (17:24, 17:25)');
    const run = async (brks) => {
      const q = await newPage(S0);
      const r = await q.evaluate(async ({ cap, brks }) => { const T = window.__tot, X = window.__fb14, ev = T.v111.ev; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
        const t0 = performance.now(); const res = await T.chgReplay(cap, { fb14: true, t0: performance.now() - 3000, stream: cap.stream.seed, streamHi: cap.stream.hi, streamHow: 'p1', histSec: 182.63, brks });
        return { seed: res.best && res.best.seed, ms: Math.round(performance.now() - t0), stream: res.info && res.info.stream ? { histOnly: !!res.info.stream.histOnly, ms: res.info.stream.ms } : null }; }, { cap, brks });
      await q.close(); return r; };
    const now = await run(2), old = await run(0);
    ok(now.seed === '4897bfaf' && !now.stream, '2. replay, 2 breaks: the full search first, locks ' + now.seed + ' in ' + now.ms + ' ms (no stream window searched)');
    ok(old.seed === '4897bfaf' && old.stream && old.stream.histOnly, '2. (no breaks, the v262 order: the history window first (' + (old.stream && old.stream.ms) + ' ms), then the full search: ' + old.ms + ' ms in all)');
  }

  // ---- 3. the Normal Boots Goombario tracker only on its route
  const r3 = JSON.parse(await ev(`(() => { const out = {}; const run = (boots, route) => { $('s-boots').value = boots; $('s-fbnbroute').value = route; fbnbReset(); const n = SLOG.length;
      fbnbBar(100000, 1200); fbnbBar(160000, 1250); const L = SLOG.slice(n); return { brk: L.filter(e => e.ev === 'fbnbBreak').length, turn: L.filter(e => e.ev === 'fbnbTurn').length, gate: fbnbRouteOn() }; };
    out.ub = run('ultra', 'goomba'); out.nbcap = run('normal', 'cap'); out.nbg = run('normal', 'goomba'); $('s-boots').value = 'ultra'; return JSON.stringify(out); })()`));
  ok(r3.ub.brk === 0 && r3.ub.turn === 0 && !r3.ub.gate && r3.nbcap.brk === 0, '3. Ultra Boots (fbnbroute goomba left set) and the Normal Boots cap route: no fbnbBreak / fbnbTurn ' + JSON.stringify([r3.ub, r3.nbcap]));
  ok(r3.nbg.brk === 1 && r3.nbg.turn >= 1 && r3.nbg.gate, '3. Normal Boots Goombario: the tracker runs ' + JSON.stringify(r3.nbg));
  if (B && C) { const n = B.events.concat(C.events).filter(e => /^fbnb/.test(e.ev)).map(e => e.ev); ok(n.length && n.every(x => x === 'fbnbBreak' || x === 'fbnbTurn') && !B.events.concat(C.events).some(e => e.ev === 'fbnbNotSC' || e.ev === 'fbnbResync'), '3. the logs (v262): the Ultra Boots fbnb events were logging only (' + n.join(', ') + '): no gate refusal, no route move'); }

  // ---- 4. the 4th attempt's numbers (17:26 video)
  if (!D) console.log('(4 skipped: no 17:29 log)');
  else {
    const E = D.events, t7 = E.find(e => e.ev === 'pressShow' && /T7/.test(e.label)), pl = E.filter(e => e.ev === 'fb2PlanT7').pop(), t4 = E.find(e => e.ev === 'pressShow' && /T4/.test(e.label)), a4 = E.find(e => e.ev === 'fb14Attack' && e.turn === 4);
    ok(t7 && t7.c === 896.18 && t7.works && pl.d === 896 && pl.win === 2 && pl.pp7 > 0.99, '4. T7: plan 896 (2 frames, p7 ' + pl.p7.toFixed(2) + ', pp7 ' + pl.pp7.toFixed(3) + ' on ' + pl.states + ' states), read ' + t7.c + ' (video: the close within a video frame; 4 bounces)');
    ok(t4 && !t4.works && a4 && a4.hit === false && a4.fire === false, '4. T4: judged ' + t4.c + ' "works false" (dEdge ' + t4.dEdge + '), Bowser\'s T4: no hit, no Fire Breath (video: the wave, blocked, 10/10 HP)');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok');
  process.exit(fails ? 1 : 0);
})();
