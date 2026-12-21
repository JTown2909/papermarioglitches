/* v261 (README v261): Normal Boots Goombario Final Bowser, phase 1 and phase 2 T1 followed with no click.
 * The runner (console 12-09 14:52): "we might have to track every turn in phase 1 and phase 2 for normal boots since it doesnt work unless
 * i click it". The log: the route on the holding step (14) through phase 1 and phase 2 T1, then userStep 14 -> 15 at t 655607, 2 s before
 * T2's Super Charge menu closed (657557); the holding step would only have moved with T2's own read (~1.5 s after that menu).
 * The replay feeds the log's bar hides (and phase 1 T1's Charge read, fbnbPhase1Charge) through the page's hooks in their order
 * (fbnbBar, fbp1BarHide, fb2NbgHide) with the userStep stripped, and checks:
 *  1. phase 1's turns: T1 at its Charge menu, T2 at the hide after Bowser's T1 turn, T3 at the Star Beam menu (the 14:52 video);
 *  2. the phase change seen at the 41 s break, phase 2 T1 then;
 *  3. the route on phase 2 T2 by itself at Goombario's T1 Charge hide (646990), before the runner's click (655607);
 *  4. that hide is not taken as T2's; T2's Super Charge menu (657557) is read as Mario's T2 menu (fb2NbgMenuHide), as after the click;
 *  5. a click still moves the route (userStep) and the auto move does not fire off the holding step;
 *  6. the other Normal Boots Goombario logs with phase 1 T1's read (12-04 17:18, 12-05 17:56, 12-06 14:20, 12-07 16:01; skipped when
 *     missing): the same move on the 2nd hide after the phase change, the next hide read as T2's menu.
 * usage: node test_v261_nbg.js [14:52 log] [more logs...]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const UP = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const LOG = process.argv[2] || UP + '263154fd-pm-rng-log-2026-12-09_14-57-09.json';
const MORE = process.argv.length > 3 ? process.argv.slice(3) : ['728c49f0-pm-rng-log-2026-12-04_17-18-59.json', '82374895-pm-rng-log-2026-12-05_17-56-32.json',
  '7d87c676-pm-rng-log-2026-12-06_14-20-46.json', 'e044c643-pm-rng-log-2026-12-07_16-01-58.json'].map(f => UP + f);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
/* the replay script: hides and phase 1 reads from the log, in order, from the holding step; returns the page's log lines */
const replay = (E, from) => `(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(jh);
  if (typeof fbnbReset === 'function') fbnbReset(); Object.assign(FBNB, { last: null, hides: 0, gapAt: null, p1At: null, t1At: null, turn: 0, p2At: null, moveT: null }); CHG.trig = null; CHG.state = 'armed';
  const E = ${JSON.stringify(E)}, n0 = SLOG.length, steps = []; let lastTrig = null;
  for (const e of E) { if (e.t < ${from}) { if (e.ev === 'barHide') FBNB.last = e.at; continue; }
    if (e.ev === 'barHide') { const was = routeStep; fbnbBar(e.at, e.upMs); fbp1BarHide(e.at, e.upMs); fb2NbgHide(e.at, e.upMs); if (routeStep !== was) steps.push([e.at, was, routeStep]); }
    else if (e.ev === 'chargeTrigger') lastTrig = e.t;     // v262: the read's own burst time (the Super Charge counts only right after a hide)
    else if (e.ev === 'fbnbPhase1Charge' && RT()[routeStep] && RT()[routeStep].fbnbP1) { CHG.trig = lastTrig != null ? { t: lastTrig } : null; fbnbHold(e.ncc); CHG.trig = null; } }
  return JSON.stringify({ jh, j2, step: routeStep, steps, msg: st.msg, log: SLOG.slice(n0).filter(x => /^fbnb|^fb2Nbg|^step$/.test(x.ev)) }); })()`;
const evOf = L => L.events.filter(e => (e.ev === 'barHide' || e.ev === 'fbnbPhase1Charge' || e.ev === 'chargeTrigger') && typeof e.t === 'number');
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  if (!fs.existsSync(LOG)) { console.log('(skipped: no log at ' + LOG + ')'); process.exit(77); }     // v338: a skip (exit 77), not a pass: the input is not on this machine
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8'));
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, Object.assign({}, Lg.settings, { boots: 'normal', fbnbroute: 'goomba', prof: 'endgame' }));
  await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v261', 'page v261+');
  ok(Lg.settings.fbnbroute === 'goomba' && Lg.settings.boots === 'normal', 'the log is a Normal Boots Goombario run');
  const click = Lg.events.find(e => e.ev === 'userStep' && e.from === 14 && e.to === 15);
  ok(!!click, 'the log: the runner\'s click 14 -> 15 at ' + (click && click.t) + ' (stripped from the replay)');
  // the log was erased at 551085: the arena's break (fbnbBreak at 544807, gap 33650) is replayed from its last hide before it
  const brk0 = Lg.events.find(e => e.ev === 'fbnbBreak'), E = evOf(Lg).filter(e => e.t < 672000);
  E.unshift({ t: 0, ev: 'barHide', at: brk0.at - brk0.gapMs, upMs: 1000 });
  const r = JSON.parse(await ev(replay(E, 1)));
  const T = r.log.filter(x => x.ev === 'fbnbTurn').map(x => [x.phase, x.turn, x.at]);
  ok(JSON.stringify(T.filter(x => x[0] === 1).map(x => x[1])) === '[1,2,3]', '1. phase 1 turns ' + JSON.stringify(T.filter(x => x[0] === 1)));
  const tt = Object.fromEntries(T.filter(x => x[0] === 1).map(x => [x[1], x[2]]));
  ok(tt[1] === 554524 && tt[2] === 564524 && tt[3] === 580340, '1. T1 at the Charge menu (video 2.0 s), T2 at the Jump menu (12.0 s), T3 at the Star Beam menu (27.8 s)');
  const p2 = T.find(x => x[0] === 2);
  ok(p2 && p2[2] === 621240, '2. phase 2 T1 from the break before the Peach Beam menu (621240): ' + JSON.stringify(p2));
  const mv = r.log.find(x => x.ev === 'fbnbPhase2Move');
  // v262: with no Super Charge read in this replay, Goombario's T2 hide (661779) then moves the route to T3 (fbnbTurnNoRead): only the moves before it count here
  ok(mv && mv.moved && mv.at === 646990 && r.steps.filter(x => x[0] < 661000).length === 1 && r.steps[0][0] === 646990 && r.steps[0][2] === r.j2, '3. the route on phase 2 T2 (step ' + r.j2 + ') by itself at Goombario\'s T1 Charge hide 646990, ' + ((click.t - 646990) / 1000).toFixed(1) + ' s before the click: ' + JSON.stringify(r.steps));
  const mh = r.log.filter(x => x.ev === 'fb2NbgMenuHide'), nh = r.log.filter(x => x.ev === 'fb2NbgHide');
  ok(mh.length === 1 && mh[0].at === 657557 && mh[0].step === r.j2 && !nh.length, '4. T2\'s Super Charge menu (657557) read as Mario\'s T2 menu, the move\'s own hide not: ' + JSON.stringify(mh));
  ok(Lg.events.some(e => e.ev === 'fb2NbgMenuHide' && e.at === 657557), '4. (the same hide the log read as T2\'s menu after the click)');
  ok(/T2/.test(r.msg || ''), '3. the page says so: ' + r.msg);     // (v262: the last message is T2's no-read move to T3)
  // 5. the click override; no auto move off the holding step
  const r5 = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(jh);
    if (typeof fbnbReset === 'function') fbnbReset(); Object.assign(FBNB, { last: 1000, hides: 0, gapAt: null, p1At: null, t1At: 900, turn: 3, p2At: null, moveT: null, ph: 1 }); userStep(j2); const a = routeStep === j2;
    fbnbBar(30000, 1000); fbnbBar(32000, 1000); const b = routeStep === j2; setStep(j2 + 1); const n0 = SLOG.length; fbnbBar(60000, 1000); const c0 = routeStep === jh; fbnbBar(62000, 1000); fbnbBar(64000, 1000);
    const c = c0 && routeStep === j2 && SLOG.slice(n0).some(x => x.ev === 'fbnbResync'); userStep(jh); const d = routeStep === jh; return JSON.stringify({ a, b, c, d }); })()`));
  // v262: a break on a phase 2 step is a save loaded: the route back to T1 (fbnbResync), then the move to T2 on its 2nd hide again
  ok(r5.a && r5.b && r5.c && r5.d, '5. a click moves the route either way; the auto move once per break; a break on T3 re-syncs to T1, T2 on the 2nd hide ' + JSON.stringify(r5));
  // 6. the other logs
  for (const f of MORE) {
    if (!fs.existsSync(f)) { console.log('(skipped: ' + f + ')'); continue; }
    const L2 = JSON.parse(fs.readFileSync(f, 'utf8')), nm = f.split('/').pop().slice(0, 40);
    const t1 = L2.events.find(e => e.ev === 'fbnbPhase1Charge' && e.hides === 1); if (!t1) { console.log('(no phase 1 T1 read in ' + nm + ')'); continue; }
    const E2 = evOf(L2), from = (() => { const h = E2.filter(e => e.ev === 'barHide' && e.t < t1.t); return h.length >= 2 ? h[h.length - 2].t : t1.t - 20000; })();
    const done = L2.events.find(e => e.ev === 'fb2StepByConfirm' && e.t > t1.t), r6 = JSON.parse(await ev(replay(E2.filter(e => e.t < (done ? done.t : Infinity)), from)));
    const brk = r6.log.find(x => x.ev === 'fbnbTurn' && x.phase === 2), hides = E2.filter(e => e.ev === 'barHide' && brk && e.at - e.upMs >= brk.at).map(e => e.at);
    const m6 = r6.log.find(x => x.ev === 'fbnbPhase2Move'), mh6 = r6.log.find(x => x.ev === 'fb2NbgMenuHide');
    const p1 = r6.log.filter(x => x.ev === 'fbnbTurn' && x.phase === 1).map(x => x.turn);
    ok(JSON.stringify(p1) === '[1,2,3]' && brk && m6 && m6.moved && m6.at === hides[1] && mh6 && mh6.at === hides[2],
      '6. ' + nm + ': phase 1 turns ' + JSON.stringify(p1) + ', phase 2 at ' + (brk && brk.at) + ', moved at its 2nd hide ' + (m6 && m6.at) + ', T2 menu ' + (mh6 && mh6.at) + ' (hides ' + JSON.stringify(hides.slice(0, 3)) + ')');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
