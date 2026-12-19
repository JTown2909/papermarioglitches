/* v322 (charge_live/README.md v322): console 12-19 08:55 on v320, Any% (No ACE) Ultra Boots, won ("phase 2 was messy. the bounce wait was
 * long, and turn 2 and 3 did not work as planned. the turn 6 close call happened very fast which i like, but it caught me off gaurd").
 * fixtures/console_1219_0855_fb.json.gz (tools/fixture_1219_0855.py: the Final Bowser events, the Charges' lock seeds, the clip's A presses).
 *  1. The log: phase 2's locks are on one RNG stream (T1 -> T2 -> T4 -> T6); T2's plan 808 at 88%, its carried lock's own read held 2.0 s
 *     before the press, the press on time (the input display: T2's A sits with T1 / T4 / T6 / T7's against their plans), Bowser's Body Slam
 *     hit; T3's re-lock fitted nothing (no plan), T4's Charge matched none of the carried states. T6: the plan 0.13 s after the lock, its
 *     first beep 0.5 s after that. T7: 27 s on the target screen, the aim 1058 (67%) -> 1190 (86-94%).
 *  2. The page (TOT_OUT build): T6's trigger plays the lead-in cue and the strip banner says GET READY with the seconds; a fast plan says NOW
 *     (and cues again when the trigger's is stale); window.__fb2NoLead: none. T2 / T4: a plan waits for the carried lock's own read
 *     (FB14.freshPend, FB14_FRESH_WAIT_MS at most); window.__fb14NoFreshWait: v320's.
 *  3. (with the session log in the uploads) T6's capture replayed: the plan comes, fast, with the cue and NOW.
 * usage: node test_v322_fb_0855.js   (TOT_OUT=... for the build) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1219_0855_fb.json.gz'))).toString('utf8'));
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/e1253440-ChargeTime-v320-2026-12-19_08-55-53.json';
const E = FX.events, ev = n => E.filter(e => e.ev === n), rel = t => (t - FX.t0) / 1000;
// ---- 1. the log
{ const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0, dist = (a, b) => { let x = parseInt(a, 16) >>> 0; const y = parseInt(b, 16) >>> 0; for (let i = 0; i < 20000; i++) { if (x === y) return i; x = adv(x); } return null; };
  const sd = s => FX.captures.find(c => c.stepT === s && c.prof !== 'fbp1').seed, d12 = dist(sd('Final Bowser T1'), sd('Final Bowser T2')), d24 = dist(sd('Final Bowser T2'), sd('Final Bowser T4')), d46 = dist(sd('Final Bowser T4'), sd('Final Bowser T6'));
  ok(d12 === 1235 && d24 === 3058 && d46 === 11906, '1. phase 2\'s Charges on one RNG stream: T1 -> T2 ' + d12 + ', T2 -> T4 ' + d24 + ', T4 -> T6 ' + d46 + ' steps (the seeds were right)'); }
const p2 = ev('fb14Plan').filter(e => e.turn === 2).pop(), c2 = ev('fb14Confirm').find(e => e.turn === 2), held = ev('fb14CarryFreshHeld')[0], lk2 = ev('fb14Lock').find(e => e.turn === 2);
ok(p2.target === 808 && p2.w.start === 808 && p2.w.end === 809 && p2.p > 0.87 && c2.c === 807.39 && ev('pressShow').find(e => /T2/.test(e.label)).works === true && ev('fb14Hit').some(e => e.turn === 2 && e.revive),
  '1. T2: planned 808 (808-809, ' + Math.round(100 * p2.p) + '%), read 807.39 (works on the table), Bowser hit Mario (the Life Shroom)');
ok(lk2.how === 'carried' && held && held.at === 'joint' && held.msToPress > 1500 && held.msToPress < 2500 && rel(p2.t) - rel(lk2.t) < 1.5,
  '1. T2\'s plan ' + (rel(p2.t) - rel(lk2.t)).toFixed(1) + ' s after its carried lock; the lock\'s own read (the joint aura fit) held ' + held.msToPress + ' ms before the press');
{ const rl = ev('fb14Relock')[0], ck4 = ev('fb14Check').find(e => e.turn === 4), lk4 = ev('fb14Lock').find(e => e.turn === 4);
  ok(rl && rl.doubt > 0.99 && ev('fb14NoEdge').some(e => e.turn === 3) && ck4.matched === 0 && lk4.how === 'fresh',
    '1. after the hit: T3\'s re-lock from T2\'s Charge fits nothing (doubt ' + rl.doubt + ', no T3 plan), T4\'s Charge matched ' + ck4.matched + ' of ' + ck4.carried + ' carried (a fresh lock)'); }
{ // the A on the input display against each plan's press time (log time; the read's error moves it): one offset, T2's with them
  const r = 33.39, A = FX.video.aOn;     // ms a frame (the log's consoleRate)
  const p1 = ev('fb14Plan').filter(e => e.turn === 1).pop(), p4 = ev('fb14Plan').filter(e => e.turn === 4).pop(), p6 = ev('fb2PlanP').pop(), p7 = ev('fb2PlanT7').pop();
  const c1 = ev('fb14Confirm').find(e => e.turn === 1), c4 = ev('fb14Confirm').find(e => e.turn === 4), c6 = ev('fb2Confirm')[0], c7 = ev('pressShow').find(e => /T7/.test(e.label));
  const off = (A, P, c) => +(A - (rel(P.tPress) + (c.c - (P.target != null ? P.target : P.k != null ? P.k : P.d)) * r / 1000)).toFixed(3);
  const O = { T1: off(A.T1skip, p1, c1), T2: off(A.T2, p2, c2), T4: off(A.T4, p4, c4), T6: off(A.T6, p6, c6), T7: off(A.T7, p7, c7) }, v = Object.values(O), med = v.slice().sort((a, b) => a - b)[2];
  ok(Math.max(...v) - Math.min(...v) < 0.11 && Math.abs(O.T2 - med) < 0.05, '1. the A presses on the clip against the plans: ' + JSON.stringify(O) + ' s: T2\'s press was where the others were (within ' + Math.abs(O.T2 - med).toFixed(3) + ' s)'); }
{ const t6 = ev('chargeTrigger').filter(e => rel(e.t) > 745 && rel(e.t) < 752)[0], l6 = ev('fb2Lock')[0], pp = ev('fb2PlanP')[0], hl = ev('fb2DnHoldLast')[0];
  const first = rel(pp.tPress) - 1.0 - rel(pp.t);
  ok(hl && hl.msToPress === 1520 && rel(pp.t) - rel(l6.t) < 0.2 && first > 0.3 && first < 0.6 && rel(l6.t) - rel(t6.t) > 2 && rel(l6.t) - rel(t6.t) < 3,
    '1. T6: trigger -> lock ' + (rel(l6.t) - rel(t6.t)).toFixed(2) + ' s, the plan ' + (rel(pp.t) - rel(l6.t)).toFixed(2) + ' s after it (fb2DnHoldLast, 1520 ms to the press): the first beep ' + first.toFixed(2) + ' s after the plan'); }
{ const dg = ev('fb2Dodged')[0], P7 = ev('fb2PlanT7'), pr = ev('press').find(e => e.prof === 'fb2'), first = P7[0], last = P7[P7.length - 1], scr = FX.video.targetScreenT7;
  ok(first.d === 1058 && first.p7 < 0.7 && last.d === 1190 && last.p7 > 0.9 && rel(pr.t) - rel(dg.t) > 29 && scr[1] - scr[0] > 26 && ev('fb2NoEdge').filter(e => e.why === 'edge').length >= 10,
    '1. T7: ' + (rel(pr.t) - rel(dg.t)).toFixed(1) + ' s from the dodge to the press (' + (scr[1] - scr[0]).toFixed(0) + ' s on the target screen): "No edge" while the near frames gave 6+ to 15-50%, the first plan 1058 (' + Math.round(100 * first.p7) + '%) at ' + rel(first.t).toFixed(1) + ' s, then 1190 (' + Math.round(100 * last.p7) + '%)'); }
// ---- 2. / 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { ok(false, '2. no page build at ' + page + ' (python3 build_page.py with TOT_OUT)'); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async () => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, FX.settings); await p.goto('file://' + page); await p.waitForTimeout(600); return p; };
  const pg = await open(), ev2 = s => pg.evaluate(x => window.__tot.v111.ev(x), s);
  ok(/^v(32[2-9]|3[3-9]\d|[4-9]\d\d)(\.\d+)?$/.test(await ev2('VERSION')), '2. page v322+');
  // 2a. T6's trigger: the cue and the banner
  const a = JSON.parse(await ev2(`(() => { window.__tot.setStep(RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)); const n0 = SLOG.length; FB2LEAD.cue = null; fb2TrigHook(); makePlan();
    const L = SLOG.slice(n0).filter(e => e.ev === 'fb2LeadIn'), b0 = stripState(stripData()); const t = performance.now(); FB2LEAD.t = t - 2500; const b1 = stripState(stripData());
    window.__fb2NoLead = true; const b2 = stripState(stripData()); window.__fb2NoLead = false;
    return JSON.stringify({ cue: L.map(e => e.why), b0: b0 && b0.text, cls: b0 && b0.cls, b1: b1 && b1.text, b2: b2 && b2.text, msg: st.msg, head: $('headline').textContent }); })()`));
  ok(a.cue.join() === 'trigger' && /^GET READY on Do Nothing: beeps in about 3 s/.test(a.b0) && a.cls === 'stale' && /in a moment|about 1 s/.test(a.b1) && !/GET READY/.test(a.b2 || '') && /as soon as it locks/.test(a.msg) && /^WAIT/.test(a.head),
    '2a. T6 trigger: the lead-in cue (' + a.cue + '), the banner "' + a.b0 + '" -> "' + a.b1 + '", the headline ' + a.head + ' (' + a.msg.slice(0, 90) + '...); __fb2NoLead: "' + a.b2 + '"');
  // 2b. a fast plan: NOW in the headline, the cue again when the trigger's is stale
  const b = JSON.parse(await ev2(`(() => { const n0 = SLOG.length, now = performance.now(); FB2LEAD.cue = now - 9000;
    const P = { tMade: now, w: { start: 144, end: 145, length: 2 }, target: 144, tPress: now + 1520, tLast: now, rate: 33.4, first: 140, prof: 'fb2', fast: 520, tab: [0, 0, 0, 0, 1, 1, 0], tab4: null, chance: null, mix: { p: 0.68, pp: 0.86, win: 2, blind: 0.3, doubt: 0, groups: 25, zw: true } };
    st.msg = null; st.plan = P; render(); const head = $('headline').textContent, ban = stripState(stripData()); st.plan = null; render();
    return JSON.stringify({ head, ban: ban && ban.text }); })()`));
  ok(/^NOW: Press A on the last beep/.test(b.head) && /^Beeping/.test(b.ban || ''), '2b. a fast T6 plan: "' + b.head + '", the strip "' + b.ban + '" (the countdown, no GET READY)');
  // 2c. T2 waits for the carried lock's own read
  const c = JSON.parse(await ev2(`(async () => { const i2 = RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever'); window.__tot.setStep(i2); const n0 = SLOG.length;
    FB14.on = true; FB14.M[2] = 584; FB14.pendChg = null; FB14.hit = null; FB14.pT = {}; st.plan = null;
    FB14.freshPend = { turn: 2, t: performance.now() - 1000 }; fb14Plan(); const h1 = FB14.plan && FB14.plan.none, m1 = st.msg;
    FB14.freshPend = { turn: 2, t: performance.now() - 5000 }; fb14Plan(); const h2 = FB14.plan && FB14.plan.none;
    FB14.freshPend = { turn: 2, t: performance.now() - 1000 }; window.__fb14NoFreshWait = true; fb14Plan(); const h3 = FB14.plan && FB14.plan.none; window.__fb14NoFreshWait = false;
    FB14.freshPend = null; const r = await fb14Refine({}, null, { carryFresh: true }); const pendAfter = FB14.freshPend;
    const L = SLOG.slice(n0).map(e => e.ev).filter(x => /^fb14(HoldForFresh|FreshWaitOver|FreshPendEnd)$/.test(x));
    return JSON.stringify({ h1, m1, h2, h3, pendAfter, L }); })()`));
  ok(c.h1 === 'fresh read' && /checked against T1/.test(c.m1) && c.h2 !== 'fresh read' && c.h3 !== 'fresh read' && c.pendAfter === null && c.L.join() === 'fb14HoldForFresh,fb14FreshWaitOver,fb14FreshPendEnd',
    '2c. T2: held for the carried lock\'s own read ("' + c.h1 + '"), planned past ' + 4 + ' s (' + c.h2 + '), __fb14NoFreshWait (' + c.h3 + '); fb14Refine sets and clears it (' + c.L.join(', ') + ')');
  await pg.close();
  // 3. T6's capture replayed (the session log in the uploads)
  if (fs.existsSync(LOG)) {
    const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = Lg.chargeCaptures.find(x => x.prof === 'fb2'), t6 = E.filter(e => e.ev === 'chargeTrigger').find(e => rel(e.t) > 745), l6 = ev('fb2Lock')[0];
    const q = await open(); const r = await q.evaluate(async ({ cap, dt }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      ev('(() => { FB2LEAD.cue = null; return 1; })()'); const n0 = ev('SLOG.length');
      for (let i = 0; i < 30; i++) { ev('fb2PlanP()'); const x = JSON.parse(ev('JSON.stringify(FB2.plan && { k: FB2.plan.k, fast: FB2.plan.fast, unsure: !!FB2.plan.unsure, none: FB2.plan.none || null })')); if (x && !x.unsure && !x.none) break; await new Promise(r => setTimeout(r, 300)); }
      return JSON.parse(ev('JSON.stringify({ plan: FB2.plan && { k: FB2.plan.k, fast: FB2.plan.fast, p: FB2.plan.p }, cue: SLOG.slice(' + n0 + ').filter(e => e.ev === "fb2LeadIn").map(e => e.why + ":" + e.msToFirst), head: $("headline").textContent })')); }, { cap, dt: l6.t - t6.t });
    await q.close(); console.log('     ' + JSON.stringify(r));
    const fast = r.plan && r.plan.fast != null;
    ok(r.plan && r.plan.k != null && (fast ? r.cue.length === 1 && /^plan:/.test(r.cue[0]) && /^NOW/.test(r.head) : !r.cue.length && !/^NOW/.test(r.head)),
      '3. T6 replayed: the plan on ' + (r.plan && r.plan.k) + (fast ? ', fast (first beep ' + r.plan.fast + ' ms on): the cue (' + r.cue + ') and "' + r.head + '"' : ' (not fast here: no cue, ' + r.head + ')'));
  } else console.log('     (3. skipped: no session log)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
