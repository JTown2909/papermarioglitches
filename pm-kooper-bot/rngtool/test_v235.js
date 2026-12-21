/* v235 (console 2026-12-03 19:30, Normal Boots Goombario phase 2: T3's Fire Breath KO'd Mario, the Life Shroom put him on 10 HP, and T4's
 * Close Call could not happen - no roll out of Danger): a Close Call turn with 6+ HP read since the route came onto it plays for Bowser's
 * attack (guarded: 3 or 1 HP after, back in Danger), and T4's states carry through the hit to T5's menu.
 * 1. the HP watch: a steady 0 then 10 on T4 -> out of Danger on T4 (not on T4 entered after the read, not on T5);
 * 2. the 19:30 T4 read replayed on T4 with the 10 read: the plan beeps a frame where Bowser attacks (0.61; in Danger it was 0.25 for a
 *    Close Call that could not roll), the confirm on it carries his hit to T5's menu (Mario on 3 or 1 guarded) and T5 is entered on it.
 * usage: node test_v235.js [PAGE] [LOG] (the 19:30 log; part 2 skipped without it) */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/9405ebfb-pm-rng-log-2026-12-03_19-30-28.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v235', 'page version v235+');
  // 1
  const r1 = await p.evaluate(() => {
    const T = window.__tot, ev = T.v111.ev, out = {};
    for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
    const L = T.RT(), i3 = L.findIndex(s => s.nbg === 3), i4 = L.findIndex(s => s.nbg === 4), i5 = L.findIndex(s => s.nbg === 5);
    T.setStep(i3); T.setStep(i4);
    ev(`FB2HP5 = { v: 1, d: null, run: 0, vT: performance.now() - 60000 }; window.__fb2OnesTest = () => 'm'; CHG.trig = null;`);
    const feed = (d, n) => { ev(`window.__fb2TensVal = ${d >= 10 ? 1 : 0}; fb2OnesDigit = (() => ${d % 10});`); for (let k = 0; k < n; k++) ev('fb2T5Watch(window.__t5t = Math.max((window.__t5t || 0) + 0.2, performance.now()), true)'); };     // v338: each picture 0.2 ms or more after the last (the page wants the 10 after the KO, strictly: same-tick reads flaked)
    out.before = ev('fb2NbgHpNow(RT()[routeStep])'); feed(0, 16); out.koT = ev('FB2HP5.koT != null'); feed(10, 16);
    out.t4 = ev('fb2NbgHpNow(RT()[routeStep])'); out.txt = ev('fb2Txt().goal'); out.blind = ev('fb2Txt().blind'); out.vars = ev('JSON.stringify(NBG.vars(4))'); out.dz = ev('fb2NbgDz(RT()[routeStep])');
    out.t5 = ev(`fb2NbgHpNow(RT()[${i5}])`);
    { const w = Math.max(performance.now(), window.__t5t || 0) + 10; while (performance.now() < w); }     // v338: the step back comes after the reads (the fed clock ran ahead)
    T.setStep(i3); T.setStep(i4); out.t4again = ev('fb2NbgHpNow(RT()[routeStep])');
    window.__fb2OnesTest = false; return out; });
  console.log('     ' + JSON.stringify(r1));
  ok(r1.before == null && r1.koT && r1.t4 === 10 && r1.dz === false && /guard it/.test(r1.txt), '1. a KO then 10 read on T4: out of Danger, the goal is his attack (' + r1.txt + ')');
  ok(r1.t5 == null && r1.t4again == null, '1. only on the turn it was read on (T5: none; T4 entered again after the read: none)');
  const cap = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures[5] : null;
  if (!cap) console.log('skip part 2: the 19:30 log is not on this machine');
  else {
    const r2 = await p.evaluate(async c => {
      const T = window.__tot, ev = T.v111.ev, out = {};
      const L = T.RT(), i3 = L.findIndex(s => s.nbg === 3), i4 = L.findIndex(s => s.nbg === 4), i5 = L.findIndex(s => s.nbg === 5); out.i4 = i4; out.i5 = i5;
      T.setStep(i3); T.setStep(i4);
      ev(`FB2HP5 = { v: 10, d: 10, run: 15, t5ko: true, koT: performance.now(), vT: performance.now() + 1 };`);
      ev("CHG.state = 'idle'"); const n0 = ev('SLOG.length');
      const r = await T.chgReplay(c, { fb2: true }); await new Promise(r => setTimeout(r, 3000));
      out.state = r.state; out.plan = ev('JSON.stringify(fb2PlanP(340))');     // (as if the earliest beepable frame were 340: the live plan's window moves with the clock)
      const k = JSON.parse(out.plan || 'null') && JSON.parse(out.plan).k; out.k = k;
      if (k != null) { ev('FB2.nbgStepT = null'); ev(`fb2Confirm(performance.now(), ${k})`); }
      out.evs = ev(`JSON.stringify(SLOG.slice(${n0}).filter(e => /fb2NbgTurn|fb2NbgOutOfDanger|fb2P$/.test(e.ev)))`); out.step = T.step();
      out.t7 = ev(`JSON.stringify(FB2.t7 && { n: FB2.t7.states.length, p: FB2.t7.pLucky, atk: FB2.t7.atk, hp: FB2.t7.states.reduce((m, o) => (m[o.a.hp] = (m[o.a.hp] || 0) + o.w, m), {}), out: FB2.t7.states.every(o => o.a.out), gd: FB2.t7.states.reduce((a, o) => a + (o.a.gd ? o.w : 0), 0) / (FB2.t7.states.reduce((a, o) => a + o.w, 0) || 1) })`);
      return out; }, cap);
    console.log('     ' + JSON.stringify(r2).slice(0, 1400));
    const E = JSON.parse(r2.evs), I = JSON.parse(r2.t7 || 'null'), P = JSON.parse(r2.plan || 'null'), od = E.find(e => e.ev === 'fb2NbgOutOfDanger'), turn = E.find(e => e.ev === 'fb2NbgTurn' && e.to === 5);
    ok(r2.state === 'locked' && P && P.k != null && P.p > 0.4 && P.p > 5 * P.blind, '2. locked on T4 with Mario on 10: the plan beeps a frame where Bowser attacks (' + (P && P.p.toFixed(2)) + ', blind ' + (P && P.blind) + '; was 0.25 for a Close Call no roll could give)');
    ok(od && od.turn === 4 && od.hp === 10 && od.carry, '2. the confirm on that frame plays T4 out of Danger (' + JSON.stringify(od) + ')');
    ok(I && I.p > 0.4 && I.n > 0 && I.out, '2. T4\'s outcome: his attack ' + (I && I.p.toFixed(2)) + ', ' + (I && I.n) + ' states carried');
    const hpk = I ? Object.keys(I.hp).map(Number) : [];
    ok(I && hpk.length && hpk.every(h => h === 1 || h === 2 || h === 3 || h === 10) && (I.hp[1] || 0) + (I.hp[3] || 0) > 2 * (I.hp[10] || 0), '2. the carried states: Mario on ' + JSON.stringify(I && I.hp) + ' (guarded 3 / 1; not guarded 2 / 1 / a KO\'s 10)');
    ok(turn && turn.carry > 0 && r2.step === r2.i5, '2. T5 is entered on them (' + JSON.stringify(turn) + ')');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
